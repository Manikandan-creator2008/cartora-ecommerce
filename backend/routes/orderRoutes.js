import crypto from 'crypto';
import express from 'express';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import {
  CUSTOMER_CANCELLABLE_STATUSES,
  Order,
  PAYMENT_METHODS,
} from '../models/Order.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { orderActionLimiter } from '../middleware/rateLimits.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { cleanString, isValidObjectId, parsePositiveInt, roundMoney } from '../utils/validators.js';

const router = express.Router();

router.use(requireAuth, requireRole('Customer'));

function generateOrderNumber() {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `CRT-${stamp}-${rand}`;
}

function generateDemoRef(prefix = 'DEMO') {
  return `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

// Atomic stock deduction across items with rollback if any line fails.
export async function deductStockAtomically(items) {
  const deducted = [];
  for (const item of items) {
    const updated = await Product.findOneAndUpdate(
      { _id: item.product, isActive: true, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
      { new: true }
    );
    if (!updated) {
      // Roll back earlier deductions safely.
      for (const prev of deducted) {
        await Product.updateOne({ _id: prev.product }, { $inc: { stock: prev.quantity } });
      }
      return { ok: false, failedItem: item };
    }
    deducted.push(item);
  }
  return { ok: true };
}

export async function restoreStockOnce(orderId) {
  const claimed = await Order.findOneAndUpdate(
    { _id: orderId, stockDeducted: true, stockRestored: false },
    { $set: { stockRestored: true } },
    { new: true }
  );
  if (!claimed) return false;
  for (const item of claimed.items) {
    if (item.product) {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
    }
  }
  return true;
}

router.get('/', async (req, res, next) => {
  try {
    const page = parsePositiveInt(req.query.page, 1, 1, 1000);
    const limit = parsePositiveInt(req.query.limit, 12, 1, 50);
    const total = await Order.countDocuments({ user: req.user._id });
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit);

    return sendSuccess(res, {
      message: 'Orders retrieved.',
      data: { orders: orders.map((o) => o.toPublicObject()) },
      pagination: { page: safePage, limit, total, totalPages },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid order identifier.', code: 'INVALID_ID' });
    }
    const order = await Order.findOne({ _id: id, user: req.user._id });
    if (!order) {
      return sendError(res, { statusCode: 404, message: 'Order not found.', code: 'NOT_FOUND' });
    }
    return sendSuccess(res, { message: 'Order retrieved.', data: { order: order.toPublicObject() } });
  } catch (err) {
    return next(err);
  }
});

const UPI_ID_REGEX = /^[a-zA-Z0-9.\-_]{2,40}@[a-zA-Z]{2,30}$/;
const FORBIDDEN_CARD_FIELDS = ['cardNumber', 'cvv', 'cvc', 'pin', 'upiPin', 'otp', 'password', 'expiry'];

function hasForbiddenPaymentField(body) {
  if (!body || typeof body !== 'object') return false;
  return FORBIDDEN_CARD_FIELDS.some((field) => {
    const val = body[field];
    return val !== undefined && val !== null && String(val).trim() !== '';
  });
}

function buildDemoPaymentNote(method, outcome, extra = {}) {
  if (method === 'Simulated UPI') {
    const handle = extra.demoUpiId ? ` (${extra.demoUpiId})` : '';
    return outcome === 'fail'
      ? `Simulated UPI payment declined${handle}. No real transaction occurred.`
      : `Simulated UPI payment confirmed${handle}. Demo only — no real transaction.`;
  }
  const cardLabel = extra.demoCardLabel ? ` (${extra.demoCardLabel})` : '';
  return outcome === 'fail'
    ? `Simulated card payment declined${cardLabel}. No real transaction occurred.`
    : `Simulated card payment confirmed${cardLabel}. Demo only — no real transaction.`;
}

router.post('/', orderActionLimiter, async (req, res, next) => {
  try {
    const idempotencyKey = cleanString(req.headers['idempotency-key'] || req.body?.idempotencyKey, 80) || undefined;
    if (idempotencyKey) {
      const existingOrder = await Order.findOne({ idempotencyKey, user: req.user._id });
      if (existingOrder) {
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Existing order returned for duplicate request.',
          data: { order: existingOrder.toPublicObject(), deduplicated: true },
        });
      }
    }

    const { addressId, paymentMethod, simulatedOutcome, buyNowItem } = req.body || {};
    if (hasForbiddenPaymentField(req.body)) {
      return sendError(res, {
        statusCode: 400,
        message: 'Do not submit card numbers, CVV, PIN, OTP, or banking passwords to the demo payment flow.',
        code: 'SENSITIVE_PAYMENT_FIELD',
      });
    }
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return sendError(res, { statusCode: 400, message: 'Select a valid demo payment method.', code: 'INVALID_PAYMENT_METHOD' });
    }

    const address = isValidObjectId(addressId) ? req.user.addresses.id(addressId) : null;
    if (!address) {
      return sendError(res, { statusCode: 400, message: 'Select a valid delivery address.', code: 'INVALID_ADDRESS' });
    }

    const isBuyNow = Boolean(buyNowItem && typeof buyNowItem === 'object');
    let cart = null;
    let sourceItems = [];

    if (isBuyNow) {
      const productId = cleanString(buyNowItem.productId, 64);
      const quantity = Number(buyNowItem.quantity);
      if (!isValidObjectId(productId)) {
        return sendError(res, { statusCode: 400, message: 'Invalid product selected for Buy Now.', code: 'INVALID_ID' });
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        return sendError(res, { statusCode: 400, message: 'Quantity must be a whole number between 1 and 99.', code: 'INVALID_QUANTITY' });
      }
      sourceItems = [{ product: productId, quantity }];
    } else {
      cart = await Cart.findOne({ user: req.user._id });
      if (!cart || cart.items.length === 0) {
        return sendError(res, { statusCode: 400, message: 'Your cart is empty.', code: 'EMPTY_CART' });
      }
      sourceItems = cart.items;
    }

    const products = await Product.find({
      _id: { $in: sourceItems.map((i) => i.product) },
    }).populate('category', 'name isActive');
    const productMap = new Map(products.map((p) => [p._id.toString(), p]));

    const snapshotItems = [];
    let subtotal = 0;

    for (const item of sourceItems) {
      const product = productMap.get(item.product.toString());
      if (!product || !product.isActive || !product.category || product.category.isActive === false) {
        return sendError(res, {
          statusCode: 409,
          message: `${product?.name || 'Selected item'} is no longer available. Please review your order.`,
          code: 'PRODUCT_UNAVAILABLE',
        });
      }
      if (product.stock < item.quantity || product.stock === 0) {
        return sendError(res, {
          statusCode: 409,
          message: `${product.name} only has ${product.stock} available. Please update quantity.`,
          code: 'INSUFFICIENT_STOCK',
        });
      }

      const lineTotal = roundMoney(product.price * item.quantity);
      subtotal = roundMoney(subtotal + lineTotal);
      snapshotItems.push({
        product: product._id,
        name: product.name,
        brand: product.brand || '',
        unit: product.unit || '1 unit',
        imageUrl: product.images?.[0]?.url || '',
        imagePublicId: product.images?.[0]?.publicId || '',
        illustrationKey: product.illustrationKey || '',
        unitPrice: product.price,
        quantity: item.quantity,
        lineTotal,
      });
    }

    const addressSnapshot = {
      recipientName: address.recipientName,
      mobile: address.mobile,
      line1: address.line1,
      line2: address.line2 || '',
      city: address.city,
      state: address.state,
      pinCode: address.pinCode,
      label: address.label || 'Home',
    };

    const isCod = paymentMethod === 'COD';
    const isPrepaidPending = !isCod && (!simulatedOutcome || simulatedOutcome === 'pending');
    const isPrepaidFailure = !isCod && simulatedOutcome === 'fail';
    const shouldDeductNow = isCod || (!isPrepaidPending && !isPrepaidFailure);

    let stockDeducted = false;
    if (shouldDeductNow) {
      const deduction = await deductStockAtomically(snapshotItems);
      if (!deduction.ok) {
        return sendError(res, {
          statusCode: 409,
          message: `${deduction.failedItem.name} just went out of stock or has insufficient quantity.`,
          code: 'INSUFFICIENT_STOCK',
        });
      }
      stockDeducted = true;
    }

    const now = new Date();
    const orderStatus = isCod || isPrepaidPending || isPrepaidFailure ? 'Pending' : 'Confirmed';
    const paymentStatus = isCod || isPrepaidPending ? 'Pending' : isPrepaidFailure ? 'Failed' : 'Paid';
    const refPrefix = paymentMethod === 'Simulated UPI' ? 'UPI-DEMO' : 'CARD-DEMO';

    let order;
    try {
      order = await Order.create({
        orderNumber: generateOrderNumber(),
        user: req.user._id,
        items: snapshotItems,
        deliveryAddress: addressSnapshot,
        subtotal,
        payableTotal: subtotal,
        status: orderStatus,
        statusHistory: [
          {
            status: orderStatus,
            note: isCod
              ? 'Order placed with Cash on Delivery (Pay on Delivery).'
              : isPrepaidPending
                ? `Order created — awaiting ${paymentMethod === 'Simulated UPI' ? 'UPI' : 'Card'} demo payment.`
                : isPrepaidFailure
                  ? 'Simulated payment failed. Order retained for retry.'
                  : 'Simulated payment succeeded. Order confirmed.',
            at: now,
          },
        ],
        payment: {
          method: paymentMethod,
          status: paymentStatus,
          referenceId: isCod || isPrepaidPending ? '' : generateDemoRef(refPrefix),
          attempts: isPrepaidPending ? 0 : 1,
          lastFailureReason: isPrepaidFailure ? 'Simulated payment declined by demo flow.' : '',
          paidAt: paymentStatus === 'Paid' ? now : null,
          refundedAt: null,
        },
        idempotencyKey,
        stockDeducted,
        stockRestored: false,
      });
    } catch (createErr) {
      // Restore stock if order creation unexpectedly fails after deduction.
      if (stockDeducted) {
        for (const item of snapshotItems) {
          await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
        }
      }
      throw createErr;
    }

    // Clear cart only for confirmed/COD normal cart checkout (never for Buy Now or pending prepaid orders).
    if (!isBuyNow && cart && !isPrepaidPending && !isPrepaidFailure) {
      cart.items = [];
      await cart.save();
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: isPrepaidPending
        ? 'Order created. Complete the simulated demo payment to confirm your order.'
        : isPrepaidFailure
          ? 'Simulated payment failed. No stock was deducted — you can retry payment from your order.'
          : isCod
            ? 'Order placed successfully with Cash on Delivery (Pay on Delivery).'
            : 'Simulated payment succeeded and your order is confirmed.',
      data: { order: order.toPublicObject() },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/retry-payment', orderActionLimiter, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid order identifier.', code: 'INVALID_ID' });
    }
    if (hasForbiddenPaymentField(req.body)) {
      return sendError(res, {
        statusCode: 400,
        message: 'Do not submit card numbers, CVV, PIN, OTP, or banking passwords to the demo payment flow.',
        code: 'SENSITIVE_PAYMENT_FIELD',
      });
    }

    const simulatedOutcome = req.body?.simulatedOutcome === 'fail' ? 'fail' : 'success';
    const preserveCart = req.body?.preserveCart === true;
    const rawUpiId = cleanString(req.body?.demoUpiId, 72);
    const demoCardLabel = cleanString(req.body?.demoCardLabel, 48);

    const order = await Order.findOne({ _id: id, user: req.user._id });
    if (!order) {
      return sendError(res, { statusCode: 404, message: 'Order not found.', code: 'NOT_FOUND' });
    }
    if (
      order.status !== 'Pending' ||
      order.payment.method === 'COD' ||
      !['Pending', 'Failed'].includes(order.payment.status)
    ) {
      return sendError(res, {
        statusCode: 409,
        message: order.payment.status === 'Paid'
          ? 'This order has already been paid.'
          : 'This order is not eligible for online demo payment.',
        code: 'RETRY_NOT_ALLOWED',
      });
    }

    if (order.payment.method === 'Simulated UPI' && rawUpiId && !UPI_ID_REGEX.test(rawUpiId)) {
      return sendError(res, {
        statusCode: 400,
        message: 'Enter a valid sample UPI ID format (for example, demo@cartora).',
        code: 'INVALID_UPI_ID',
      });
    }

    const refPrefix = order.payment.method === 'Simulated UPI' ? 'UPI-DEMO' : 'CARD-DEMO';
    const now = new Date();

    if (simulatedOutcome === 'fail') {
      const failedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          user: req.user._id,
          status: 'Pending',
          'payment.status': { $in: ['Pending', 'Failed'] },
          stockDeducted: false,
        },
        {
          $set: {
            'payment.status': 'Failed',
            'payment.lastFailureReason':
              order.payment.method === 'Simulated UPI'
                ? 'Simulated UPI payment declined in demo mode. You can retry safely.'
                : 'Simulated card payment declined in demo mode. You can retry safely.',
            'payment.referenceId': generateDemoRef(refPrefix),
          },
          $inc: { 'payment.attempts': 1 },
          $push: {
            statusHistory: {
              status: 'Pending',
              note: buildDemoPaymentNote(order.payment.method, 'fail', { demoUpiId: rawUpiId, demoCardLabel }),
              at: now,
            },
          },
        },
        { new: true }
      );

      if (!failedOrder) {
        return sendError(res, { statusCode: 409, message: 'Order was already updated.', code: 'ORDER_CONFLICT' });
      }

      return sendSuccess(res, {
        message: 'Simulated payment failed. No stock was deducted — you can retry using this same order.',
        data: { order: failedOrder.toPublicObject() },
      });
    }

    // Revalidate that every product & category is still active before deducting stock.
    const itemProductIds = order.items.map((i) => i.product).filter(Boolean);
    const activeProducts = await Product.find({ _id: { $in: itemProductIds } }).populate('category', 'name isActive');
    const activeMap = new Map(activeProducts.map((p) => [p._id.toString(), p]));
    for (const item of order.items) {
      const prod = item.product ? activeMap.get(item.product.toString()) : null;
      if (!prod || !prod.isActive || !prod.category || prod.category.isActive === false) {
        return sendError(res, {
          statusCode: 409,
          message: `${item.name} is no longer available.`,
          code: 'PRODUCT_UNAVAILABLE',
        });
      }
      if (prod.stock < item.quantity || prod.stock === 0) {
        return sendError(res, {
          statusCode: 409,
          message: `${prod.name} only has ${prod.stock} available.`,
          code: 'INSUFFICIENT_STOCK',
        });
      }
    }

    // Deduct stock atomically before marking Paid.
    const deduction = await deductStockAtomically(order.items);
    if (!deduction.ok) {
      return sendError(res, {
        statusCode: 409,
        message: `${deduction.failedItem.name} is no longer available in the requested quantity.`,
        code: 'INSUFFICIENT_STOCK',
      });
    }

    const updated = await Order.findOneAndUpdate(
      {
        _id: order._id,
        user: req.user._id,
        'payment.status': { $in: ['Pending', 'Failed'] },
        status: 'Pending',
        stockDeducted: false,
      },
      {
        $set: {
          status: 'Confirmed',
          stockDeducted: true,
          'payment.status': 'Paid',
          'payment.paidAt': now,
          'payment.lastFailureReason': '',
          'payment.referenceId': generateDemoRef(refPrefix),
        },
        $inc: { 'payment.attempts': 1 },
        $push: {
          statusHistory: {
            status: 'Confirmed',
            note: buildDemoPaymentNote(order.payment.method, 'success', { demoUpiId: rawUpiId, demoCardLabel }),
            at: now,
          },
        },
      },
      { new: true }
    );

    if (!updated) {
      // Roll back deduction if order state concurrently changed.
      for (const item of order.items) {
        if (item.product) await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
      }
      return sendError(res, { statusCode: 409, message: 'Order was already updated.', code: 'ORDER_CONFLICT' });
    }

    // Clear matching items from cart cleanly after normal cart checkout payment success.
    // Never touch the cart for isolated Buy Now orders.
    if (!preserveCart) {
      const cart = await Cart.findOne({ user: req.user._id });
      if (cart && cart.items.length > 0) {
        const boughtIds = new Set(updated.items.map((i) => i.product?.toString()).filter(Boolean));
        cart.items = cart.items.filter((i) => !boughtIds.has(i.product.toString()));
        await cart.save();
      }
    }

    return sendSuccess(res, {
      message: 'Demo payment confirmed! Your order is now confirmed.',
      data: { order: updated.toPublicObject() },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/cancel', orderActionLimiter, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid order identifier.', code: 'INVALID_ID' });
    }

    const existing = await Order.findOne({ _id: id, user: req.user._id });
    if (!existing) {
      return sendError(res, { statusCode: 404, message: 'Order not found.', code: 'NOT_FOUND' });
    }
    if (!CUSTOMER_CANCELLABLE_STATUSES.includes(existing.status)) {
      return sendError(res, {
        statusCode: 409,
        message: `Orders in "${existing.status}" status can no longer be cancelled.`,
        code: 'CANCEL_NOT_ALLOWED',
      });
    }

    const now = new Date();
    const shouldSimulateRefund = existing.payment.method !== 'COD' && existing.payment.status === 'Paid';
    const updateSet = {
      status: 'Cancelled',
      cancelledBy: 'Customer',
    };
    if (shouldSimulateRefund) {
      updateSet['payment.status'] = 'Refunded';
      updateSet['payment.refundedAt'] = now;
    }

    const updated = await Order.findOneAndUpdate(
      { _id: existing._id, user: req.user._id, status: { $in: CUSTOMER_CANCELLABLE_STATUSES } },
      {
        $set: updateSet,
        $push: {
          statusHistory: {
            status: 'Cancelled',
            note: shouldSimulateRefund
              ? 'Cancelled by customer. Simulated refund marked.'
              : 'Cancelled by customer.',
            at: now,
          },
        },
      },
      { new: true }
    );

    if (!updated) {
      return sendError(res, { statusCode: 409, message: 'Order could not be cancelled.', code: 'CANCEL_CONFLICT' });
    }

    await restoreStockOnce(updated._id);
    const refreshed = await Order.findById(updated._id);

    return sendSuccess(res, {
      message: shouldSimulateRefund
        ? 'Order cancelled. Simulated refund recorded (demo only).'
        : 'Order cancelled.',
      data: { order: refreshed.toPublicObject() },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
