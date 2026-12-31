import express from 'express';
import { isDbConnected } from '../config/db.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { getStaticPreviewCatalog } from '../utils/catalogData.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    if (!isDbConnected()) {
      const { categories, products } = getStaticPreviewCatalog();
      const enriched = categories.map((cat) => ({
        ...cat,
        productCount: products.filter((p) => p.category.id === cat.id).length,
      }));
      return sendSuccess(res, {
        message: 'Showing read-only static preview categories (database not connected).',
        data: { categories: enriched, isStaticPreview: true },
      });
    }

    const categories = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
    const counts = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    const result = categories.map((cat) => ({
      id: cat._id.toString(),
      name: cat.name,
      description: cat.description,
      isActive: cat.isActive,
      productCount: countMap.get(cat._id.toString()) || 0,
    }));

    return sendSuccess(res, {
      message: 'Categories retrieved.',
      data: { categories: result, isStaticPreview: false },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
