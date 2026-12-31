import express from 'express';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { isValidObjectId, roundMoney } from '../utils/validators.js';

const router = express.Router();

router.use(requireAuth, requireRole('Customer'));

export async function buildCartPayload(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  const productIds = cart.items.map((item) => item.product);
  const products = await Product.find({ _id: { $in: productIds } }).populate('category', 'name isActive');
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  const items = [];
  let subtotal = 0;
  let badgeCount = 0;
  let hasIssues = false;

  for (const item of cart.items) {
    const product = productMap.get(item.product.toString());
    if (!product || !product.isActive || !product.category || product.category.isActive === false) {
      hasIssues = true;
      items.push({
        productId: item.product.toString(),
        name: product?.name || 'Unavailable product',
        brand: product?.brand || '',
        unit: product?.unit || '',
        primaryImage: product?.images?.[0]?.url || '',
        illustrationKey: product?.illustrationKey || '',
        unitPrice: product?.price || 0,
        quantity: item.quantity,
        lineTotal: 0,
        stock: 0,
        available: false,
        issue: 'This product is no longer available.',
      });
      continue;
    }

    const stockOk = product.stock >= item.quantity && product.stock > 0;
    const issue =
      product.stock === 0
        ? 'This product is out of stock.'
        : item.quantity > product.stock
          ? `Only ${product.stock} available. Please adjust quantity.`
          : '';
    if (!stockOk) hasIssues = true;

    const lineTotal = roundMoney(product.price * item.quantity);
    if (stockOk) {
      subtotal = roundMoney(subtotal + lineTotal);
      badgeCount += item.quantity;
    }

    items.push({
      productId: product._id.toString(),
      name: product.name,
      brand: product.brand || '',
      categoryName: product.category.name,
      unit: product.unit || '1 unit',
      primaryImage: product.images?.[0]?.url || '',
      illustrationKey: product.illustrationKey || '',
      unitPrice: product.price,
      quantity: item.quantity,
      lineTotal,
      stock: product.stock,
      stockStatus: product.stock === 0 ? 'Out of Stock' : product.stock <= 5 ? 'Low Stock' : 'In Stock',
      available: stockOk,
      issue,
    });
  }

  return {
    items,
    subtotal,
    payableTotal: subtotal, // Zero extra charges: no shipping, tax, coupons, or hidden fees.
    badgeCount,
    hasIssues,
  };
}

router.get('/', async (req, res, next) => {
  try {
    const payload = await buildCartPayload(req.user._id);
    return sendSuccess(res, { message: 'Cart retrieved.', data: payload });
  } catch (err) {
    return next(err);
  }
});

router.post('/items', async (req, res, next) => {
  try {
    const { productId } = req.body || {};
    const quantity = Number(req.body?.quantity ?? 1);
    if (!isValidObjectId(productId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid product identifier.', code: 'INVALID_ID' });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return sendError(res, { statusCode: 400, message: 'Enter a valid whole-number quantity.', code: 'INVALID_QUANTITY' });
    }

    const product = await Product.findOne({ _id: productId, isActive: true }).populate('category', 'isActive');
    if (!product || !product.category || product.category.isActive === false) {
      return sendError(res, { statusCode: 404, message: 'This product is no longer available.', code: 'PRODUCT_UNAVAILABLE' });
    }
    if (product.stock === 0) {
      return sendError(res, { statusCode: 409, message: 'This product is out of stock.', code: 'OUT_OF_STOCK' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

    const existing = cart.items.find((i) => i.product.toString() === productId);
    const nextQty = existing ? existing.quantity + quantity : quantity;
    if (nextQty > product.stock) {
      return sendError(res, {
        statusCode: 409,
        message: `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available for this product.`,
        code: 'INSUFFICIENT_STOCK',
      });
    }

    if (existing) {
      existing.quantity = nextQty;
    } else {
      cart.items.push({ product: product._id, quantity: nextQty });
    }
    await cart.save();

    const payload = await buildCartPayload(req.user._id);
    return sendSuccess(res, { statusCode: 200, message: 'Added to cart.', data: payload });
  } catch (err) {
    return next(err);
  }
});

router.patch('/items/:productId', async (req, res, next) => {
  try {
    const { productId } = req.params;
    const quantity = Number(req.body?.quantity);
    if (!isValidObjectId(productId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid product identifier.', code: 'INVALID_ID' });
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      return sendError(res, { statusCode: 400, message: 'Enter a valid quantity.', code: 'INVALID_QUANTITY' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return sendError(res, { statusCode: 404, message: 'Cart item not found.', code: 'NOT_FOUND' });
    }

    // Quantity 0 removes the item (Final Decision 04).
    if (quantity === 0) {
      cart.items = cart.items.filter((i) => i.product.toString() !== productId);
      await cart.save();
      const payload = await buildCartPayload(req.user._id);
      return sendSuccess(res, { message: 'Item removed from cart.', data: payload });
    }

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product || product.stock === 0) {
      return sendError(res, { statusCode: 409, message: 'This product is no longer available.', code: 'OUT_OF_STOCK' });
    }
    if (quantity > product.stock) {
      return sendError(res, {
        statusCode: 409,
        message: `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available.`,
        code: 'INSUFFICIENT_STOCK',
      });
    }

    const existing = cart.items.find((i) => i.product.toString() === productId);
    if (!existing) {
      return sendError(res, { statusCode: 404, message: 'Cart item not found.', code: 'NOT_FOUND' });
    }
    existing.quantity = quantity;
    await cart.save();

    const payload = await buildCartPayload(req.user._id);
    return sendSuccess(res, { message: 'Quantity updated.', data: payload });
  } catch (err) {
    return next(err);
  }
});

router.delete('/items/:productId', async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid product identifier.', code: 'INVALID_ID' });
    }
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = cart.items.filter((i) => i.product.toString() !== productId);
      await cart.save();
    }
    const payload = await buildCartPayload(req.user._id);
    return sendSuccess(res, { message: 'Item removed from cart.', data: payload });
  } catch (err) {
    return next(err);
  }
});

router.post('/merge', async (req, res, next) => {
  try {
    const guestItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (guestItems.length === 0) {
      const payload = await buildCartPayload(req.user._id);
      return sendSuccess(res, { message: 'No guest items to merge.', data: { ...payload, adjustments: [] } });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

    const adjustments = [];
    const grouped = new Map();
    for (const raw of guestItems) {
      const pid = raw?.productId;
      const qty = Number(raw?.quantity);
      if (!isValidObjectId(pid) || !Number.isInteger(qty) || qty < 1) continue;
      grouped.set(pid, (grouped.get(pid) || 0) + qty);
    }

    for (const [productId, guestQty] of grouped.entries()) {
      const product = await Product.findOne({ _id: productId, isActive: true }).populate('category', 'isActive');
      if (!product || !product.category || product.category.isActive === false || product.stock === 0) {
        adjustments.push(`${product?.name || 'An item'} is currently unavailable and was not added.`);
        continue;
      }

      const existing = cart.items.find((i) => i.product.toString() === productId);
      const desired = (existing ? existing.quantity : 0) + guestQty;
      const finalQty = Math.min(desired, product.stock);
      if (finalQty < desired) {
        adjustments.push(`${product.name} was adjusted to ${finalQty} based on available stock.`);
      }

      if (existing) {
        existing.quantity = finalQty;
      } else {
        cart.items.push({ product: product._id, quantity: finalQty });
      }
    }

    await cart.save();
    const payload = await buildCartPayload(req.user._id);
    return sendSuccess(res, {
      message: adjustments.length > 0 ? 'Guest cart merged with stock adjustments.' : 'Guest cart merged.',
      data: { ...payload, adjustments },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
