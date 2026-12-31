import express from 'express';
import { Wishlist } from '../models/Wishlist.js';
import { Product } from '../models/Product.js';
import { Cart } from '../models/Cart.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { isValidObjectId } from '../utils/validators.js';
import { buildCartPayload } from './cartRoutes.js';

const router = express.Router();

router.use(requireAuth, requireRole('Customer'));

async function buildWishlistPayload(userId) {
  let wl = await Wishlist.findOne({ user: userId });
  if (!wl) {
    wl = await Wishlist.create({ user: userId, products: [] });
  }
  const products = await Product.find({ _id: { $in: wl.products } }).populate('category', 'name isActive');
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  const items = wl.products.map((pid) => {
    const p = productMap.get(pid.toString());
    if (!p || !p.isActive || !p.category || p.category.isActive === false) {
      return {
        id: pid.toString(),
        name: p?.name || 'Unavailable product',
        brand: p?.brand || '',
        price: p?.price || 0,
        stock: 0,
        stockStatus: 'Unavailable',
        primaryImage: p?.images?.[0]?.url || '',
        illustrationKey: p?.illustrationKey || '',
        available: false,
      };
    }
    return {
      ...p.toPublicObject(),
      available: p.stock > 0,
    };
  });

  return { items, count: items.length };
}

router.get('/', async (req, res, next) => {
  try {
    const payload = await buildWishlistPayload(req.user._id);
    return sendSuccess(res, { message: 'Wishlist retrieved.', data: payload });
  } catch (err) {
    return next(err);
  }
});

router.post('/:productId', async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid product identifier.', code: 'INVALID_ID' });
    }
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      return sendError(res, { statusCode: 404, message: 'Product not found.', code: 'NOT_FOUND' });
    }

    await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { products: product._id } },
      { upsert: true, new: true }
    );
    const payload = await buildWishlistPayload(req.user._id);
    return sendSuccess(res, { statusCode: 201, message: 'Saved to wishlist.', data: payload });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:productId', async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid product identifier.', code: 'INVALID_ID' });
    }
    await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { products: productId } }
    );
    const payload = await buildWishlistPayload(req.user._id);
    return sendSuccess(res, { message: 'Removed from wishlist.', data: payload });
  } catch (err) {
    return next(err);
  }
});

// Adds item to Cart while RETAINING it in Wishlist (Final Decision 04).
router.post('/:productId/add-to-cart', async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      return sendError(res, { statusCode: 400, message: 'Invalid product identifier.', code: 'INVALID_ID' });
    }
    const product = await Product.findOne({ _id: productId, isActive: true }).populate('category', 'isActive');
    if (!product || !product.category || product.category.isActive === false || product.stock === 0) {
      return sendError(res, { statusCode: 409, message: 'This product is currently unavailable.', code: 'OUT_OF_STOCK' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

    const existing = cart.items.find((i) => i.product.toString() === productId);
    const nextQty = existing ? existing.quantity + 1 : 1;
    if (nextQty > product.stock) {
      return sendError(res, { statusCode: 409, message: `Only ${product.stock} available.`, code: 'INSUFFICIENT_STOCK' });
    }
    if (existing) existing.quantity = nextQty;
    else cart.items.push({ product: product._id, quantity: 1 });
    await cart.save();

    const cartPayload = await buildCartPayload(req.user._id);
    return sendSuccess(res, { message: 'Added to cart and kept in wishlist.', data: { cart: cartPayload } });
  } catch (err) {
    return next(err);
  }
});

export default router;
