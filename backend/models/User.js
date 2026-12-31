import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    recipientName: { type: String, required: true, trim: true, maxlength: 80 },
    mobile: { type: String, required: true, trim: true, maxlength: 15 },
    line1: { type: String, required: true, trim: true, maxlength: 140 },
    line2: { type: String, default: '', trim: true, maxlength: 140 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    pinCode: { type: String, required: true, trim: true, maxlength: 10 },
    label: { type: String, enum: ['Home', 'Work', 'Other'], default: 'Home' },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true, timestamps: false }
);

const otpSchema = new mongoose.Schema(
  {
    hash: { type: String, default: null },
    expiresAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, default: null },
    verifiedUntil: { type: Date, default: null },
    resetTokenHash: { type: String, default: null },
    consumed: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['Customer', 'Admin'], default: 'Customer' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    tokenVersion: { type: Number, default: 0 },
    avatar: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    addresses: {
      type: [addressSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 5,
        message: 'A maximum of 5 saved addresses is allowed.',
      },
    },
    otp: { type: otpSchema, default: () => ({}) },
  },
  { timestamps: true }
);

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    status: this.status,
    avatar: this.avatar?.url ? { url: this.avatar.url, publicId: this.avatar.publicId } : { url: '', publicId: '' },
    addressCount: Array.isArray(this.addresses) ? this.addresses.length : 0,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
