import express from 'express';
import multer from 'multer';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { ALLOWED_ORDER_TRANSITIONS, Order } from '../models/Order.js';
import { restoreStockOnce } from './orderRoutes.js';
import { uploadImageBuffer, deleteAssetSafely } from '../config/cloudinary.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import {
  cleanString,
  isValidObjectId,
  isValidPrice,
  isValidStock,
  parsePositiveInt,
  roundMoney,
  validateImageMagicBytes,
} from '../utils/validators.js';

const router = express.Router();

router.use(requireAuth, requireRole('Admin'));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      const err = new Error('Choose a supported image file (JPEG, PNG, or WebP).');
      err.statusCode = 400;
      err.code = 'UNSUPPORTED_IMAGE';
      return cb(err);
    }
    return cb(null, true);
  },
});

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      totalProducts,
      activeProducts,
      archivedProducts,
      lowStockCount,
      outOfStockCount,
      totalCategories,
      activeCategories,
      totalCustomers,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      paidAgg,
      paymentCounts,
      methodAgg,
      statusCounts,
      recentOrders,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: false }),
      Product.countDocuments({ isActive: true, stock: { $gte: 1, $lte: 5 } }),
      Product.countDocuments({ isActive: true, stock: 0 }),
      Category.countDocuments(),
      Category.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'Customer' }),
      Order.countDocuments(),
      Order.countDocuments({ status: 'Pending' }),
      Order.countDocuments({ status: 'Delivered' }),
      Order.countDocuments({ status: 'Cancelled' }),
      Order.aggregate([
        { $match: { 'payment.status': 'Paid' } },
        { $group: { _id: null, total: { $sum: '$payableTotal' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $group: { _id: '$payment.status', count: { $sum: 1 }, amount: { $sum: '$payableTotal' } } },
      ]),
      Order.aggregate([
        { $group: { _id: '$payment.method', count: { $sum: 1 }, amount: { $sum: '$payableTotal' } } },
      ]),
      Order.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Order.find().populate('user', 'name email status').sort({ createdAt: -1 }).limit(6),
    ]);

    const payMap = Object.fromEntries(paymentCounts.map((p) => [p._id, { count: p.count, amount: roundMoney(p.amount) }]));
    const statusMap = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));
    const methodBreakdown = ['COD', 'Simulated UPI', 'Simulated Card'].map((method) => {
      const found = methodAgg.find((m) => m._id === method);
      return { method, count: found?.count || 0, amount: roundMoney(found?.amount || 0) };
    });

    return sendSuccess(res, {
      message: 'Dashboard metrics retrieved.',
      data: {
        stats: {
          totalProducts,
          activeProducts,
          archivedProducts,
          lowStockCount,
          outOfStockCount,
          totalCategories: activeCategories,
          allCategories: totalCategories,
          archivedCategories: Math.max(0, totalCategories - activeCategories),
          totalCustomers,
          totalOrders,
          pendingOrders,
          deliveredOrders,
          cancelledOrders,
          simulatedPaidOrderValue: roundMoney(paidAgg[0]?.total || 0),
          paidOrdersCount: paidAgg[0]?.count || 0,
          pendingPaymentsCount: payMap.Pending?.count || 0,
          failedPaymentsCount: payMap.Failed?.count || 0,
          refundedPaymentsCount: payMap.Refunded?.count || 0,
          refundedAmount: payMap.Refunded?.amount || 0,
          statusBreakdown: statusMap,
          paymentMethodBreakdown: methodBreakdown,
        },
        recentOrders: recentOrders.map((o) => {
          const obj = o.toPublicObject();
          if (o.user && typeof o.user === 'object' && o.user.name) {
            obj.customer = {
              id: o.user._id.toString(),
              name: o.user.name,
              email: o.user.email,
              status: o.user.status || 'Active',
            };
          }
          return obj;
        }),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Categories CRUD
router.get('/categories', async (_req, res, next) => {
  try {
    const cats = await Category.find().sort({ name: 1 });
    const counts = await Product.aggregate([
      { $group: { _id: '$category', total: { $sum: 1 }, active: { $sum: { $cond: ['$isActive', 1, 0] } } } },
    ]);
    const map = new Map(counts.map((c) => [c._id.toString(), c]));

    return sendSuccess(res, {
      message: 'Admin categories retrieved.',
      data: {
        categories: cats.map((c) => ({
          ...c.toPublicObject(),
          totalProducts: map.get(c._id.toString())?.total || 0,
          activeProducts: map.get(c._id.toString())?.active || 0,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const name = cleanString(req.body?.name, 60);
    const description = cleanString(req.body?.description, 240);
    if (!name || name.length < 2) {
      return sendError(res, { statusCode: 400, message: 'Enter a valid category name.', code: 'VALIDATION_ERROR' });
    }
    const exists = await Category.findOne({ name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    if (exists) {
      return sendError(res, { statusCode: 409, message: 'A category with this name already exists.', code: 'DUPLICATE_CATEGORY' });
    }
    const cat = await Category.create({ name, description, isActive: true });
    return sendSuccess(res, { statusCode: 201, message: 'Category created.', data: { category: cat.toPublicObject() } });
  } catch (err) {
    return next(err);
  }
});

router.patch('/categories/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid category identifier.', code: 'INVALID_ID' });
    }
    const cat = await Category.findById(req.params.id);
    if (!cat) return sendError(res, { statusCode: 404, message: 'Category not found.', code: 'NOT_FOUND' });

    if (req.body?.name !== undefined) {
      const name = cleanString(req.body.name, 60);
      if (!name || name.length < 2) {
        return sendError(res, { statusCode: 400, message: 'Enter a valid category name.', code: 'VALIDATION_ERROR' });
      }
      const dup = await Category.findOne({
        _id: { $ne: cat._id },
        name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      });
      if (dup) {
        return sendError(res, { statusCode: 409, message: 'A category with this name already exists.', code: 'DUPLICATE_CATEGORY' });
      }
      cat.name = name;
    }
    if (req.body?.description !== undefined) {
      cat.description = cleanString(req.body.description, 240);
    }
    if (typeof req.body?.isActive === 'boolean') {
      if (!req.body.isActive && cat.isActive) {
        const activeCount = await Product.countDocuments({ category: cat._id, isActive: true });
        if (activeCount > 0) {
          return sendError(res, {
            statusCode: 409,
            message: `Cannot archive category while ${activeCount} active product${activeCount === 1 ? ' is' : 's are'} assigned.`,
            code: 'CATEGORY_HAS_ACTIVE_PRODUCTS',
          });
        }
      }
      cat.isActive = req.body.isActive;
    }

    await cat.save();
    return sendSuccess(res, { message: 'Category updated.', data: { category: cat.toPublicObject() } });
  } catch (err) {
    return next(err);
  }
});

// Products CRUD
router.get('/products', async (req, res, next) => {
  try {
    const filter = {};
    const search = cleanString(req.query.search, 100);
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { brand: rx }];
    }
    if (req.query.categoryId && isValidObjectId(req.query.categoryId)) {
      filter.category = req.query.categoryId;
    }
    if (req.query.status === 'active') filter.isActive = true;
    if (req.query.status === 'archived') filter.isActive = false;
    if (req.query.stockState === 'alerts') filter.stock = { $lte: 5 };
    if (req.query.stockState === 'healthy') filter.stock = { $gt: 5 };
    if (req.query.stockState === 'low') filter.stock = { $gte: 1, $lte: 5 };
    if (req.query.stockState === 'out') filter.stock = 0;

    const sortSpec =
      req.query.sort === 'stock_asc'
        ? { stock: 1, createdAt: -1 }
        : req.query.sort === 'price_asc'
        ? { price: 1, createdAt: -1 }
        : req.query.sort === 'price_desc'
        ? { price: -1, createdAt: -1 }
        : { createdAt: -1 };

    const page = parsePositiveInt(req.query.page, 1, 1, 10000);
    const limit = parsePositiveInt(req.query.limit, 12, 1, 50);
    const total = await Product.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const docs = await Product.find(filter)
      .populate('category', 'name isActive')
      .sort(sortSpec)
      .skip((safePage - 1) * limit)
      .limit(limit);

    return sendSuccess(res, {
      message: 'Admin products retrieved.',
      data: { products: docs.map((d) => d.toPublicObject()) },
      pagination: { page: safePage, limit, total, totalPages },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const name = cleanString(req.body?.name, 120);
    const brand = cleanString(req.body?.brand, 60);
    const description = cleanString(req.body?.description, 1000);
    const unit = cleanString(req.body?.unit, 30) || '1 unit';
    const categoryId = req.body?.categoryId;
    const price = Number(req.body?.price);
    const stock = Number(req.body?.stock);
    const isActive = req.body?.isActive !== false;

    const details = [];
    if (!name || name.length < 2) details.push({ field: 'name', message: 'Enter a product name.' });
    if (!isValidObjectId(categoryId)) details.push({ field: 'categoryId', message: 'Select a valid category.' });
    if (!description || description.length < 5) details.push({ field: 'description', message: 'Enter a short description.' });
    if (!isValidPrice(price)) details.push({ field: 'price', message: 'Enter a valid positive INR price.' });
    if (!isValidStock(stock)) details.push({ field: 'stock', message: 'Stock must be a non-negative whole number.' });

    if (details.length > 0) {
      return sendError(res, { statusCode: 400, message: details[0].message, code: 'VALIDATION_ERROR', details });
    }

    const cat = await Category.findById(categoryId);
    if (!cat) {
      return sendError(res, { statusCode: 400, message: 'Selected category does not exist.', code: 'INVALID_CATEGORY' });
    }

    const product = await Product.create({
      name,
      brand,
      category: cat._id,
      description,
      unit,
      price: roundMoney(price),
      stock,
      isActive,
      images: [],
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Product created.',
      data: { product: product.toPublicObject(cat) },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/products/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid product identifier.', code: 'INVALID_ID' });
    }
    const product = await Product.findById(req.params.id);
    if (!product) return sendError(res, { statusCode: 404, message: 'Product not found.', code: 'NOT_FOUND' });

    if (req.body?.name !== undefined) {
      const name = cleanString(req.body.name, 120);
      if (!name || name.length < 2) {
        return sendError(res, { statusCode: 400, message: 'Enter a valid product name.', code: 'VALIDATION_ERROR' });
      }
      product.name = name;
    }
    if (req.body?.brand !== undefined) product.brand = cleanString(req.body.brand, 60);
    if (req.body?.description !== undefined) {
      const desc = cleanString(req.body.description, 1000);
      if (!desc || desc.length < 5) {
        return sendError(res, { statusCode: 400, message: 'Enter a valid description.', code: 'VALIDATION_ERROR' });
      }
      product.description = desc;
    }
    if (req.body?.unit !== undefined) product.unit = cleanString(req.body.unit, 30) || '1 unit';
    if (req.body?.categoryId !== undefined) {
      if (!isValidObjectId(req.body.categoryId)) {
        return sendError(res, { statusCode: 400, message: 'Select a valid category.', code: 'VALIDATION_ERROR' });
      }
      const cat = await Category.findById(req.body.categoryId);
      if (!cat) return sendError(res, { statusCode: 400, message: 'Category not found.', code: 'INVALID_CATEGORY' });
      product.category = cat._id;
    }
    if (req.body?.price !== undefined) {
      const price = Number(req.body.price);
      if (!isValidPrice(price)) {
        return sendError(res, { statusCode: 400, message: 'Enter a valid positive INR price.', code: 'VALIDATION_ERROR' });
      }
      product.price = roundMoney(price);
    }
    if (req.body?.stock !== undefined) {
      const stock = Number(req.body.stock);
      if (!isValidStock(stock)) {
        return sendError(res, { statusCode: 400, message: 'Stock must be a non-negative whole number.', code: 'VALIDATION_ERROR' });
      }
      product.stock = stock;
    }
    if (typeof req.body?.isActive === 'boolean') {
      product.isActive = req.body.isActive;
    }

    await product.save();
    await product.populate('category', 'name isActive');
    return sendSuccess(res, { message: 'Product updated.', data: { product: product.toPublicObject() } });
  } catch (err) {
    return next(err);
  }
});

router.post('/products/:id/images', upload.single('image'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid product identifier.', code: 'INVALID_ID' });
    }
    const product = await Product.findById(req.params.id).populate('category', 'name isActive');
    if (!product) return sendError(res, { statusCode: 404, message: 'Product not found.', code: 'NOT_FOUND' });

    if (product.images.length >= 4) {
      return sendError(res, { statusCode: 400, message: 'A maximum of 4 images is allowed per product.', code: 'IMAGE_LIMIT_REACHED' });
    }
    if (!req.file) {
      return sendError(res, { statusCode: 400, message: 'Please choose an image file.', code: 'IMAGE_REQUIRED' });
    }
    if (!validateImageMagicBytes(req.file.buffer, req.file.mimetype)) {
      return sendError(res, { statusCode: 400, message: 'Invalid or unsupported image file.', code: 'INVALID_IMAGE' });
    }

    const uploaded = await uploadImageBuffer(req.file.buffer);
    product.images.push({
      url: uploaded.url,
      publicId: uploaded.publicId,
      alt: cleanString(req.body?.alt, 120) || product.name,
    });
    await product.save();

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Product image uploaded.',
      data: { product: product.toPublicObject() },
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/products/:id/images/:index', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid product identifier.', code: 'INVALID_ID' });
    }
    const idx = Number.parseInt(req.params.index, 10);
    const product = await Product.findById(req.params.id).populate('category', 'name isActive');
    if (!product || !Number.isInteger(idx) || idx < 0 || idx >= product.images.length) {
      return sendError(res, { statusCode: 404, message: 'Image not found.', code: 'NOT_FOUND' });
    }

    const removed = product.images[idx];
    product.images.splice(idx, 1);
    await product.save();

    // Never destroy a Cloudinary asset still referenced by historical orders or another product.
    if (removed.publicId) {
      const [usedInOrders, usedInProducts] = await Promise.all([
        Order.exists({ 'items.imagePublicId': removed.publicId }),
        Product.exists({ 'images.publicId': removed.publicId }),
      ]);
      if (!usedInOrders && !usedInProducts) {
        deleteAssetSafely(removed.publicId);
      }
    }

    return sendSuccess(res, { message: 'Product image removed.', data: { product: product.toPublicObject() } });
  } catch (err) {
    return next(err);
  }
});

// Orders Management
router.get('/orders', async (req, res, next) => {
  try {
    const filter = {};
    const search = cleanString(req.query.search, 80);
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ orderNumber: rx }, { 'deliveryAddress.recipientName': rx }];
    }
    if (req.query.status && ALLOWED_ORDER_TRANSITIONS[req.query.status]) {
      filter.status = req.query.status;
    }
    if (req.query.paymentStatus && ['Pending', 'Paid', 'Failed', 'Refunded'].includes(req.query.paymentStatus)) {
      filter['payment.status'] = req.query.paymentStatus;
    }

    const page = parsePositiveInt(req.query.page, 1, 1, 10000);
    const limit = parsePositiveInt(req.query.limit, 12, 1, 50);
    const total = await Order.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const docs = await Order.find(filter)
      .populate('user', 'name email status')
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit);

    return sendSuccess(res, {
      message: 'Admin orders retrieved.',
      data: {
        orders: docs.map((o) => {
          const obj = o.toPublicObject();
          if (o.user && typeof o.user === 'object' && o.user.name) {
            obj.customer = {
              id: o.user._id.toString(),
              name: o.user.name,
              email: o.user.email,
              status: o.user.status || 'Active',
            };
          }
          return obj;
        }),
      },
      pagination: { page: safePage, limit, total, totalPages },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid order identifier.', code: 'INVALID_ID' });
    }
    const nextStatus = cleanString(req.body?.status, 40);
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, { statusCode: 404, message: 'Order not found.', code: 'NOT_FOUND' });

    const allowed = ALLOWED_ORDER_TRANSITIONS[order.status] || [];
    if (!allowed.includes(nextStatus)) {
      return sendError(res, {
        statusCode: 409,
        message: `Cannot transition order from "${order.status}" to "${nextStatus}".`,
        code: 'INVALID_STATUS_TRANSITION',
      });
    }

    if (nextStatus === 'Confirmed' && order.payment.method !== 'COD' && order.payment.status !== 'Paid') {
      return sendError(res, {
        statusCode: 409,
        message: 'Prepaid order cannot be confirmed until simulated payment succeeds.',
        code: 'PAYMENT_NOT_PAID',
      });
    }

    const now = new Date();
    const updateSet = { status: nextStatus };
    let note = `Order updated to ${nextStatus} by Admin.`;

    if (nextStatus === 'Delivered' && order.payment.method === 'COD' && order.payment.status === 'Pending') {
      updateSet['payment.status'] = 'Paid';
      updateSet['payment.paidAt'] = now;
      note = 'Order delivered. Cash on Delivery marked Paid (Demo).';
    }

    if (nextStatus === 'Cancelled') {
      updateSet.cancelledBy = 'Admin';
      if (order.payment.method !== 'COD' && order.payment.status === 'Paid') {
        updateSet['payment.status'] = 'Refunded';
        updateSet['payment.refundedAt'] = now;
        note = 'Cancelled by Admin. Simulated refund marked.';
      } else {
        note = 'Cancelled by Admin.';
      }
    }

    const updated = await Order.findOneAndUpdate(
      { _id: order._id, status: order.status },
      {
        $set: updateSet,
        $push: { statusHistory: { status: nextStatus, note, at: now } },
      },
      { new: true }
    );

    if (!updated) {
      return sendError(res, { statusCode: 409, message: 'Order status changed concurrently. Please refresh.', code: 'ORDER_CONFLICT' });
    }

    if (nextStatus === 'Cancelled') {
      await restoreStockOnce(updated._id);
    }

    const refreshed = await Order.findById(updated._id);
    return sendSuccess(res, { message: `Order updated to ${nextStatus}.`, data: { order: refreshed.toPublicObject() } });
  } catch (err) {
    return next(err);
  }
});

// Read-focused Customers listing (zero sensitive auth fields exposed).
router.get('/customers', async (req, res, next) => {
  try {
    const filter = { role: 'Customer' };
    const search = cleanString(req.query.search, 80);
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }
    if (req.query.status && ['Active', 'Suspended'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const page = parsePositiveInt(req.query.page, 1, 1, 10000);
    const limit = parsePositiveInt(req.query.limit, 12, 1, 50);
    const total = await User.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const customers = await User.find(filter)
      .select('name email status avatar createdAt')
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit)
      .lean();

    const orderStats = await Order.aggregate([
      { $match: { user: { $in: customers.map((c) => c._id) } } },
      {
        $group: {
          _id: '$user',
          count: { $sum: 1 },
          paidTotal: {
            $sum: { $cond: [{ $eq: ['$payment.status', 'Paid'] }, '$payableTotal', 0] },
          },
        },
      },
    ]);
    const statsMap = new Map(orderStats.map((o) => [o._id.toString(), o]));

    return sendSuccess(res, {
      message: 'Customers retrieved.',
      data: {
        customers: customers.map((c) => {
          const stat = statsMap.get(c._id.toString());
          return {
            id: c._id.toString(),
            name: c.name,
            email: c.email,
            status: c.status,
            avatarUrl: c.avatar?.url || '',
            orderCount: stat?.count || 0,
            totalPaidValue: roundMoney(stat?.paidTotal || 0),
            createdAt: c.createdAt,
          };
        }),
      },
      pagination: { page: safePage, limit, total, totalPages },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/customers/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid customer identifier.', code: 'INVALID_ID' });
    }
    const customer = await User.findOne({ _id: req.params.id, role: 'Customer' })
      .select('name email status avatar createdAt')
      .lean();
    if (!customer) {
      return sendError(res, { statusCode: 404, message: 'Customer not found.', code: 'NOT_FOUND' });
    }

    const customerOrders = await Order.find({ user: customer._id }).sort({ createdAt: -1 }).limit(25);
    const totalPaidValue = roundMoney(
      customerOrders
        .filter((o) => o.payment?.status === 'Paid')
        .reduce((sum, o) => sum + (Number(o.payableTotal) || 0), 0)
    );

    const customerSummary = {
      id: customer._id.toString(),
      name: customer.name,
      email: customer.email,
      status: customer.status,
    };

    return sendSuccess(res, {
      message: 'Customer details retrieved.',
      data: {
        customer: {
          ...customerSummary,
          avatarUrl: customer.avatar?.url || '',
          orderCount: customerOrders.length,
          totalPaidValue,
          createdAt: customer.createdAt,
        },
        orders: customerOrders.map((o) => ({
          ...o.toPublicObject(),
          customer: customerSummary,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Order-derived simulated Payments & Revenue overview (no extra database collection).
router.get('/payments', async (req, res, next) => {
  try {
    const filter = {};
    const search = cleanString(req.query.search, 80);
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ orderNumber: rx }, { 'payment.referenceId': rx }, { 'deliveryAddress.recipientName': rx }];
    }
    if (req.query.status && ['Pending', 'Paid', 'Failed', 'Refunded'].includes(req.query.status)) {
      filter['payment.status'] = req.query.status;
    }
    if (req.query.method && ['COD', 'Simulated UPI', 'Simulated Card'].includes(req.query.method)) {
      filter['payment.method'] = req.query.method;
    }

    const page = parsePositiveInt(req.query.page, 1, 1, 10000);
    const limit = parsePositiveInt(req.query.limit, 12, 1, 50);

    const [total, statusAgg, methodAgg] = await Promise.all([
      Order.countDocuments(filter),
      Order.aggregate([
        { $group: { _id: '$payment.status', count: { $sum: 1 }, amount: { $sum: '$payableTotal' } } },
      ]),
      Order.aggregate([
        { $group: { _id: '$payment.method', count: { $sum: 1 }, amount: { $sum: '$payableTotal' } } },
      ]),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const docs = await Order.find(filter)
      .populate('user', 'name email status')
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit);

    const payMap = Object.fromEntries(statusAgg.map((s) => [s._id, { count: s.count, amount: roundMoney(s.amount) }]));

    return sendSuccess(res, {
      message: 'Payment records retrieved.',
      data: {
        summary: {
          totalRevenue: payMap.Paid?.amount || 0,
          paidOrders: payMap.Paid?.count || 0,
          pendingPayments: payMap.Pending?.count || 0,
          failedPayments: payMap.Failed?.count || 0,
          refundedPayments: payMap.Refunded?.count || 0,
          refundedAmount: payMap.Refunded?.amount || 0,
          methodBreakdown: ['COD', 'Simulated UPI', 'Simulated Card'].map((method) => {
            const found = methodAgg.find((m) => m._id === method);
            return { method, count: found?.count || 0, amount: roundMoney(found?.amount || 0) };
          }),
        },
        payments: docs.map((o) => {
          const obj = o.toPublicObject();
          const customer =
            o.user && typeof o.user === 'object' && o.user.name
              ? { id: o.user._id.toString(), name: o.user.name, email: o.user.email }
              : { id: '', name: o.deliveryAddress?.recipientName || 'Customer', email: '' };
          return {
            id: `pay-${obj.id}`,
            orderId: obj.id,
            orderNumber: obj.orderNumber,
            customer,
            amount: obj.payableTotal,
            method: obj.payment.method,
            status: obj.payment.status,
            referenceId: obj.payment.referenceId || '',
            attempts: obj.payment.attempts || 1,
            lastFailureReason: obj.payment.lastFailureReason || '',
            paidAt: obj.payment.paidAt,
            refundedAt: obj.payment.refundedAt,
            orderStatus: obj.status,
            createdAt: obj.createdAt,
            order: { ...obj, customer },
          };
        }),
      },
      pagination: { page: safePage, limit, total, totalPages },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
