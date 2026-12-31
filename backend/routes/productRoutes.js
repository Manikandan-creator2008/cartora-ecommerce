import express from 'express';
import { isDbConnected } from '../config/db.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { getStaticPreviewCatalog } from '../utils/catalogData.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { cleanString, isValidObjectId, parsePositiveInt } from '../utils/validators.js';

const router = express.Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function applyStaticQuery(products, query) {
  let list = [...products];
  const search = cleanString(query.search, 100).toLowerCase();
  const category = cleanString(query.category, 80);
  const brand = cleanString(query.brand, 80);
  const inStock = query.inStock === 'true';
  const minPrice = query.minPrice !== undefined && query.minPrice !== '' ? Number(query.minPrice) : null;
  const maxPrice = query.maxPrice !== undefined && query.maxPrice !== '' ? Number(query.maxPrice) : null;

  if (search) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.brand.toLowerCase().includes(search) ||
        p.category.name.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search)
    );
  }
  if (category) {
    list = list.filter((p) => p.category.id === category || p.category.name.toLowerCase() === category.toLowerCase());
  }
  if (brand) {
    list = list.filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
  }
  if (inStock) {
    list = list.filter((p) => p.stock > 0);
  }
  if (minPrice !== null && Number.isFinite(minPrice) && minPrice >= 0) {
    list = list.filter((p) => p.price >= minPrice);
  }
  if (maxPrice !== null && Number.isFinite(maxPrice) && maxPrice >= 0) {
    list = list.filter((p) => p.price <= maxPrice);
  }

  switch (query.sort) {
    case 'price_asc':
      list.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      list.sort((a, b) => b.price - a.price);
      break;
    case 'name_asc':
      list.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'name_desc':
      list.sort((a, b) => b.name.localeCompare(a.name));
      break;
    case 'newest':
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      break;
    default:
      break;
  }

  const total = list.length;
  const page = parsePositiveInt(query.page, 1, 1, 10000);
  const limit = parsePositiveInt(query.limit, 12, 1, 50);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    items: list.slice(start, start + limit),
    pagination: { page: safePage, limit, total, totalPages },
  };
}

router.get('/brands', async (_req, res, next) => {
  try {
    if (!isDbConnected()) {
      const { products } = getStaticPreviewCatalog();
      const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))].sort();
      return sendSuccess(res, {
        message: 'Brands retrieved (static preview).',
        data: { brands, isStaticPreview: true },
      });
    }
    const brands = await Product.distinct('brand', { isActive: true, brand: { $ne: '' } });
    return sendSuccess(res, {
      message: 'Brands retrieved.',
      data: { brands: brands.sort(), isStaticPreview: false },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const minP = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : null;
    const maxP = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : null;
    if ((minP !== null && (!Number.isFinite(minP) || minP < 0)) || (maxP !== null && (!Number.isFinite(maxP) || maxP < 0))) {
      return sendError(res, { statusCode: 400, message: 'Enter valid non-negative price values.', code: 'INVALID_PRICE_FILTER' });
    }
    if (minP !== null && maxP !== null && minP > maxP) {
      return sendError(res, { statusCode: 400, message: 'Minimum price cannot exceed maximum price.', code: 'INVALID_PRICE_RANGE' });
    }

    if (!isDbConnected()) {
      const { products } = getStaticPreviewCatalog();
      const { items, pagination } = applyStaticQuery(products, req.query);
      return sendSuccess(res, {
        message: 'Showing read-only static preview catalog (database not connected).',
        data: { products: items, isStaticPreview: true },
        pagination,
      });
    }

    const filter = { isActive: true };
    const search = cleanString(req.query.search, 100);
    const categoryParam = cleanString(req.query.category, 80);
    const brandParam = cleanString(req.query.brand, 80);

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { brand: rx }, { description: rx }];
    }

    if (categoryParam) {
      if (isValidObjectId(categoryParam)) {
        filter.category = categoryParam;
      } else {
        const cat = await Category.findOne({ name: new RegExp(`^${escapeRegex(categoryParam)}$`, 'i'), isActive: true }).select('_id');
        if (!cat) {
          return sendSuccess(res, {
            message: 'No products match the selected category.',
            data: { products: [], isStaticPreview: false },
            pagination: { page: 1, limit: parsePositiveInt(req.query.limit, 12, 1, 50), total: 0, totalPages: 1 },
          });
        }
        filter.category = cat._id;
      }
    }

    if (brandParam) {
      filter.brand = new RegExp(`^${escapeRegex(brandParam)}$`, 'i');
    }

    if (req.query.inStock === 'true') {
      filter.stock = { $gt: 0 };
    }

    if (minP !== null || maxP !== null) {
      filter.price = {};
      if (minP !== null) filter.price.$gte = minP;
      if (maxP !== null) filter.price.$lte = maxP;
    }

    const sortMap = {
      default: { createdAt: -1 },
      newest: { createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      name_asc: { name: 1 },
      name_desc: { name: -1 },
    };
    const sortSpec = sortMap[req.query.sort] || sortMap.default;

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

    const items = docs
      .filter((d) => d.category && d.category.isActive !== false)
      .map((d) => d.toPublicObject());

    return sendSuccess(res, {
      message: 'Products retrieved.',
      data: { products: items, isStaticPreview: false },
      pagination: { page: safePage, limit, total, totalPages },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!isDbConnected()) {
      const { products } = getStaticPreviewCatalog();
      const found = products.find((p) => p.id === id);
      if (!found) {
        return sendError(res, { statusCode: 404, message: 'Product not found.', code: 'NOT_FOUND' });
      }
      const related = products.filter((p) => p.category.id === found.category.id && p.id !== found.id).slice(0, 4);
      return sendSuccess(res, {
        message: 'Product retrieved (static preview).',
        data: { product: found, relatedProducts: related, isStaticPreview: true },
      });
    }

    if (!isValidObjectId(id)) {
      return sendError(res, { statusCode: 400, message: 'Invalid product identifier.', code: 'INVALID_ID' });
    }

    const doc = await Product.findOne({ _id: id, isActive: true }).populate('category', 'name isActive');
    if (!doc || !doc.category || doc.category.isActive === false) {
      return sendError(res, { statusCode: 404, message: 'This product is unavailable.', code: 'PRODUCT_NOT_FOUND' });
    }

    const relatedDocs = await Product.find({
      _id: { $ne: doc._id },
      category: doc.category._id,
      isActive: true,
    })
      .populate('category', 'name')
      .limit(4);

    return sendSuccess(res, {
      message: 'Product retrieved.',
      data: {
        product: doc.toPublicObject(),
        relatedProducts: relatedDocs.map((r) => r.toPublicObject()),
        isStaticPreview: false,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
