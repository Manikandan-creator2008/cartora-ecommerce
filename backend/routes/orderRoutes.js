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

    const { addressId, paymentMethod, simulatedOutcome } = req.body || {};
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return sendError(res, { statusCode: 400, message: 'Select a valid demo payment method.', code: 'INVALID_PAYMENT_METHOD' });
    }

    const address = isValidObjectId(addressId) ? req.user.addresses.id(addressId) : null;
    if (!address) {
      return sendError(res, { statusCode: 400, message: 'Select a valid delivery address.', code: 'INVALID_ADDRESS' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart || cart.items.length === 0) {
      return sendError(res, { statusCode: 400, message: 'Your cart is empty.', code: 'EMPTY_CART' });
    }

    const products = await Product.find({
      _id: { $in: cart.items.map((i) => i.product) },
    }).populate('category', 'name isActive');
    const productMap = new Map(products.map((p) => [p._id.toString(), p]));

    const snapshotItems = [];
    let subtotal = 0;

    for (const item of cart.items) {
      const product = productMap.get(item.product.toString());
      if (!product || !product.isActive || !product.category || product.category.isActive === false) {
        return sendError(res, {
          statusCode: 409,
          message: `${product?.name || 'An item in your cart'} is no longer available. Please update your cart.`,
          code: 'PRODUCT_UNAVAILABLE',
        });
      }
      if (product.stock < item.quantity || product.stock === 0) {
        return sendError(res, {
          statusCode: 409,
          message: `${product.name} only has ${product.stock} available. Please update your cart.`,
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
    const isPrepaidFailure = !isCod && simulatedOutcome === 'fail';

    let stockDeducted = false;
    if (!isPrepaidFailure) {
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
    const orderStatus = !isCod && !isPrepaidFailure ? 'Confirmed' : 'Pending';
    const paymentStatus = isCod ? 'Pending' : isPrepaidFailure ? 'Failed' : 'Paid';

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
              ? 'Order placed with Cash on Delivery (Demo).'
              : isPrepaidFailure
                ? 'Simulated payment failed. Order retained for retry.'
                : 'Simulated payment succeeded. Order confirmed.',
            at: now,
          },
        ],
        payment: {
          method: paymentMethod,
          status: paymentStatus,
          referenceId: isCod ? '' : generateDemoRef(paymentMethod === 'Simulated UPI' ? 'UPI-DEMO' : 'CARD-DEMO'),
          attempts: 1,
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

    // Clear cart only after confirmed order placement (Final Decisions 04 & 05).
    if (!isPrepaidFailure) {
      cart.items = [];
      await cart.save();
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: isPrepaidFailure
        ? 'Simulated payment failed. No stock was deducted — you can retry payment from your order.'
        : isCod
          ? 'Order placed successfully with Cash on Delivery (Demo).'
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
    const simulatedOutcome = req.body?.simulatedOutcome === 'fail' ? 'fail' : 'success';

    const order = await Order.findOne({ _id: id, user: req.user._id });
    if (!order) {
      return sendError(res, { statusCode: 404, message: 'Order not found.', code: 'NOT_FOUND' });
    }
    if (order.status !== 'Pending' || order.payment.method === 'COD' || order.payment.status !== 'Failed') {
      return sendError(res, {
        statusCode: 409,
        message: 'This order is not eligible for payment retry.',
        code: 'RETRY_NOT_ALLOWED',
      });
    }

    if (simulatedOutcome === 'fail') {
      order.payment.attempts = (order.payment.attempts || 1) + 1;
      order.payment.lastFailureReason = 'Simulated payment declined on retry.';
      order.payment.referenceId = generateDemoRef(order.payment.method === 'Simulated UPI' ? 'UPI-DEMO' : 'CARD-DEMO');
      await order.save();
      return sendSuccess(res, {
        message: 'Simulated payment failed again. No stock was deducted.',
        data: { order: order.toPublicObject() },
      });
    }

    // Revalidate active status and deduct stock atomically before marking Paid.
    const deduction = await deductStockAtomically(order.items);
    if (!deduction.ok) {
      return sendError(res, {
        statusCode: 409,
        message: `${deduction.failedItem.name} is no longer available in the requested quantity.`,
        code: 'INSUFFICIENT_STOCK',
      });
    }

    const now = new Date();
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, 'payment.status': 'Failed', status: 'Pending', stockDeducted: false },
      {
        $set: {
          status: 'Confirmed',
          stockDeducted: true,
          'payment.status': 'Paid',
          'payment.paidAt': now,
          'payment.lastFailureReason': '',
          'payment.referenceId': generateDemoRef(order.payment.method === 'Simulated UPI' ? 'UPI-DEMO' : 'CARD-DEMO'),
        },
        $inc: { 'payment.attempts': 1 },
        $push: {
          statusHistory: { status: 'Confirmed', note: 'Simulated payment retry succeeded. Order confirmed.', at: now },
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

    // Clear matching items from cart cleanly after retry success.
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart && cart.items.length > 0) {
      const boughtIds = new Set(updated.items.map((i) => i.product?.toString()).filter(Boolean));
      cart.items = cart.items.filter((i) => !boughtIds.has(i.product.toString()));
      await cart.save();
    }

    return sendSuccess(res, {
      message: 'Simulated payment succeeded. Order confirmed.',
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
