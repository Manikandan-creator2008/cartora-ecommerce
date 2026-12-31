import { connectDatabase, isDbConnected } from '../config/db.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from '../utils/catalogData.js';

async function seed() {
  const ok = await connectDatabase();
  if (!ok || !isDbConnected()) {
    console.error('Cannot seed: MONGODB_URI is missing or unreachable.');
    process.exit(1);
  }

  const categoryMap = new Map();
  for (const cat of INITIAL_CATEGORIES) {
    let doc = await Category.findOne({ name: cat.name });
    if (!doc) {
      doc = await Category.create(cat);
      console.log(`Created category: ${doc.name}`);
    }
    categoryMap.set(doc.name, doc);
  }

  let createdCount = 0;
  for (const prod of INITIAL_PRODUCTS) {
    const categoryDoc = categoryMap.get(prod.categoryName);
    if (!categoryDoc) continue;
    const exists = await Product.findOne({ name: prod.name, category: categoryDoc._id });
    if (!exists) {
      await Product.create({
        name: prod.name,
        brand: prod.brand,
        category: categoryDoc._id,
        description: prod.description,
        unit: prod.unit,
        price: prod.price,
        stock: prod.stock,
        images: prod.images,
        illustrationKey: prod.illustrationKey,
        isActive: true,
      });
      createdCount += 1;
    }
  }

  console.log(`Seed complete. Categories: ${categoryMap.size}, newly created products: ${createdCount}.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
