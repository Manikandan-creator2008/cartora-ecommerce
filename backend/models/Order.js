import mongoose from 'mongoose';

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export const PAYMENT_METHODS = ['COD', 'Simulated UPI', 'Simulated Card'];
export const PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed', 'Refunded'];

export const ALLOWED_ORDER_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Packed', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Out for Delivery'],
  'Out for Delivery': ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

export const CUSTOMER_CANCELLABLE_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Packed'];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    name: { type: String, required: true },
    brand: { type: String, default: '' },
    unit: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },
    illustrationKey: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const deliveryAddressSchema = new mongoose.Schema(
  {
    recipientName: { type: String, required: true },
    mobile: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String, default: '' },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pinCode: { type: String, required: true },
    label: { type: String, default: 'Home' },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    method: { type: String, enum: PAYMENT_METHODS, required: true },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'Pending' },
    referenceId: { type: String, default: '' },
    attempts: { type: Number, default: 1 },
    lastFailureReason: { type: String, default: '' },
    paidAt: { type: Date, default: null },
    refundedAt: { type: Date, default: null },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    deliveryAddress: { type: deliveryAddressSchema, required: true },
    subtotal: { type: Number, required: true, min: 0 },
    payableTotal: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ORDER_STATUSES, default: 'Pending', index: true },
    statusHistory: { type: [statusHistorySchema], default: [] },
    payment: { type: paymentSchema, required: true },
    idempotencyKey: { type: String, default: undefined },
    stockDeducted: { type: Boolean, default: false },
    stockRestored: { type: Boolean, default: false },
    cancelledBy: { type: String, enum: ['Customer', 'Admin', ''], default: '' },
  },
  { timestamps: true }
);

orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

orderSchema.methods.toPublicObject = function toPublicObject() {
  return {
    id: this._id.toString(),
    orderNumber: this.orderNumber,
    userId: this.user?.toString() || '',
    items: this.items,
    deliveryAddress: this.deliveryAddress,
    subtotal: this.subtotal,
    payableTotal: this.payableTotal,
    status: this.status,
    statusHistory: this.statusHistory,
    payment: {
      method: this.payment.method,
      status: this.payment.status,
      referenceId: this.payment.referenceId || '',
      attempts: this.payment.attempts ?? 0,
      lastFailureReason: this.payment.lastFailureReason || '',
      paidAt: this.payment.paidAt,
      refundedAt: this.payment.refundedAt,
    },
    stockDeducted: this.stockDeducted,
    stockRestored: this.stockRestored,
    cancelledBy: this.cancelledBy || '',
    canCancel: CUSTOMER_CANCELLABLE_STATUSES.includes(this.status),
    canRetryPayment:
      this.status === 'Pending' &&
      this.payment.method !== 'COD' &&
      ['Pending', 'Failed'].includes(this.payment.status),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Order = mongoose.model('Order', orderSchema);
