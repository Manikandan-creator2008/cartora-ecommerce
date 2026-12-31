import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: '', trim: true },
    alt: { type: String, default: '', trim: true, maxlength: 120 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    brand: { type: String, default: '', trim: true, maxlength: 60 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    unit: { type: String, default: '1 unit', trim: true, maxlength: 30 },
    price: { type: Number, required: true, min: 0.01 },
    stock: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Stock must be a non-negative whole number.',
      },
    },
    images: {
      type: [productImageSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 4,
        message: 'A maximum of 4 images is allowed per product.',
      },
    },
    illustrationKey: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', brand: 'text', description: 'text' });

productSchema.methods.toPublicObject = function toPublicObject(categoryDoc = null) {
  const cat = categoryDoc || (this.category && typeof this.category === 'object' && this.category.name ? this.category : null);
  const stockStatus = this.stock === 0 ? 'Out of Stock' : this.stock <= 5 ? 'Low Stock' : 'In Stock';
  return {
    id: this._id.toString(),
    name: this.name,
    brand: this.brand || '',
    category: cat
      ? { id: cat._id.toString(), name: cat.name }
      : { id: this.category?.toString() || '', name: '' },
    description: this.description,
    unit: this.unit || '1 unit',
    price: this.price,
    stock: this.stock,
    stockStatus,
    images: (this.images || []).map((img) => ({
      url: img.url,
      publicId: img.publicId || '',
      alt: img.alt || this.name,
    })),
    primaryImage: this.images?.[0]?.url || '',
    illustrationKey: this.illustrationKey || '',
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Product = mongoose.model('Product', productSchema);
