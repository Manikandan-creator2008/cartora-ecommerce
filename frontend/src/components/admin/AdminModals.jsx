import React, { useEffect, useState } from 'react';
import {
  X,
  Upload,
  Trash2,
  AlertCircle,
  CreditCard,
  MapPin,
  Package,
  User,
  Info,
  CheckCircle2,
  Edit2,
  Clock,
  Box,
  Truck,
  PackageCheck,
  Mail,
  Phone,
  ClipboardCheck,
  ArrowLeftRight,
} from 'lucide-react';
import { ProductVisual } from '../ProductVisual.jsx';
import { StatusBadge } from '../UiStates.jsx';
import {
  ADMIN_ALLOWED_TRANSITIONS,
  formatDate,
  formatDateTime,
  formatINR,
  getStockTone,
  ORDER_STATUS_SEQUENCE,
} from '../../utils/format.js';

function ModalFrame({ title, subtitle, wide = false, xlarge = false, onClose, children }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className={`modal-panel ${xlarge ? 'xlarge' : wide ? 'wide' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-modal-header">
          <div>
            <h3>{title}</h3>
            {subtitle && <p className="field-hint">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CategoryFormModal({ open, category, isDemo, busy, onSave, onClose }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(category?.name || '');
      setDescription(category?.description || '');
      setError('');
    }
  }, [open, category]);

  if (!open) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    if (trimmedName.length < 2) {
      setError('Enter a valid category name (at least 2 characters).');
      return;
    }
    setError('');
    onSave({ name: trimmedName, description: trimmedDesc });
  }

  return (
    <ModalFrame
      title={category ? 'Edit Category' : 'Add Category'}
      subtitle={isDemo ? 'Simulated in Admin Demo Mode — no real database changes.' : 'Saved directly to Cartora catalog.'}
      onClose={onClose}
    >
      {error && (
        <div className="notice notice-danger">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="cat-name">Category Name</label>
          <input
            id="cat-name"
            className="input"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Dairy & Groceries"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="cat-desc">Description</label>
          <textarea
            id="cat-desc"
            className="textarea"
            value={description}
            maxLength={240}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary of products in this category"
          />
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : isDemo ? 'Save Demo Category' : 'Save Category'}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

export function CategoryDetailModal({ category, products = [], isDemo, onEdit, onClose }) {
  if (!category) return null;
  const linked = products.filter((p) => (p.category?.id || p.categoryId) === category.id);

  return (
    <ModalFrame
      title={category.name}
      subtitle={isDemo ? 'Demo Category Details · Isolated Sample Data' : 'Category Details'}
      wide
      onClose={onClose}
    >
      <div className="admin-detail-grid">
        <div className="admin-kv">
          <span className="field-hint">Status</span>
          <StatusBadge status={category.isActive ? 'Active' : 'Archived'} type="stock" />
        </div>
        <div className="admin-kv">
          <span className="field-hint">Assigned Products</span>
          <strong className="tabular">{linked.length}</strong>
        </div>
        <div className="admin-kv">
          <span className="field-hint">Active Products</span>
          <strong className="tabular">{linked.filter((p) => p.isActive !== false).length}</strong>
        </div>
      </div>

      <div>
        <span className="field-hint" style={{ display: 'block', marginBottom: '0.25rem' }}>Description</span>
        <p style={{ color: 'var(--text-secondary)' }}>{category.description || 'No description provided.'}</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <h4>Products in this Category ({linked.length})</h4>
        {linked.length === 0 ? (
          <p className="field-hint">No products assigned to this category yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table compact">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {linked.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div className="admin-thumb-sm">
                          <ProductVisual imageUrl={p.primaryImage || p.images?.[0]?.url} alt={p.name} illustrationKey={p.illustrationKey} />
                        </div>
                        <div>
                          <strong>{p.name}</strong>
                          <span className="field-hint" style={{ display: 'block' }}>{p.brand || p.unit}</span>
                        </div>
                      </div>
                    </td>
                    <td className="tabular">{formatINR(p.price)}</td>
                    <td className="tabular">{p.stock}</td>
                    <td><StatusBadge status={p.isActive !== false ? 'Active' : 'Archived'} type="stock" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
        <button type="button" className="btn btn-primary" onClick={() => { onClose(); onEdit(category); }}>
          <Edit2 size={15} /> Edit Category
        </button>
      </div>
    </ModalFrame>
  );
}

export function ProductFormModal({
  open,
  product,
  categories,
  isDemo,
  busy,
  onSave,
  onUploadImage,
  onDeleteImage,
  onClose,
}) {
  const [form, setForm] = useState({
    name: '',
    brand: '',
    categoryId: '',
    description: '',
    unit: '1 unit',
    price: '',
    stock: '0',
    isActive: true,
    illustrationKey: 'book_web',
  });
  const [error, setError] = useState('');
  const [demoPreviewUrl, setDemoPreviewUrl] = useState('');

  useEffect(() => {
    if (open) {
      setForm({
        name: product?.name || '',
        brand: product?.brand || '',
        categoryId: product?.category?.id || categories[0]?.id || '',
        description: product?.description || '',
        unit: product?.unit || '1 unit',
        price: product?.price !== undefined ? String(product.price) : '',
        stock: product?.stock !== undefined ? String(product.stock) : '10',
        isActive: product?.isActive !== false,
        illustrationKey: product?.illustrationKey || 'book_web',
      });
      setError('');
      setDemoPreviewUrl('');
    }
  }, [open, product, categories]);

  useEffect(() => {
    return () => {
      if (demoPreviewUrl && demoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(demoPreviewUrl);
      }
    };
  }, [demoPreviewUrl]);

  if (!open) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const priceNum = Number(form.price);
    const stockNum = Number(form.stock);
    if (form.name.trim().length < 2) {
      setError('Enter a product name (at least 2 characters).');
      return;
    }
    if (!form.categoryId) {
      setError('Select a valid category.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError('Enter a valid positive INR price.');
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setError('Stock quantity must be a non-negative whole number.');
      return;
    }
    if (form.description.trim().length < 5) {
      setError('Enter a short product description (at least 5 characters).');
      return;
    }
    setError('');
    onSave({
      ...form,
      name: form.name.trim(),
      brand: form.brand.trim(),
      unit: form.unit.trim() || '1 unit',
      description: form.description.trim(),
      price: priceNum,
      stock: stockNum,
      previewImageUrl: demoPreviewUrl || product?.primaryImage || '',
    });
  }

  function handleDemoFilePreview(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a supported image file (JPEG, PNG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must not exceed 5 MB.');
      return;
    }
    setError('');
    if (demoPreviewUrl && demoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(demoPreviewUrl);
    }
    setDemoPreviewUrl(URL.createObjectURL(file));
  }

  const currentImages = product?.images || [];
  const previewUrl = demoPreviewUrl || product?.primaryImage || currentImages[0]?.url || '';

  return (
    <ModalFrame
      title={product ? 'Edit Product' : 'Add Product'}
      subtitle={
        isDemo
          ? 'Demo Mode — updates isolated sandbox state only. No Cloudinary upload occurs.'
          : 'Changes persist to MongoDB Atlas.'
      }
      wide
      onClose={onClose}
    >
      {error && (
        <div className="notice notice-danger">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="prod-name">Product Name</label>
            <input
              id="prod-name"
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., FreshMilk Co. Full Cream Milk"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="prod-brand">Brand</label>
            <input
              id="prod-brand"
              className="input"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              placeholder="e.g., FreshMilk Co."
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="prod-cat">Category</label>
            <select
              id="prod-cat"
              className="select"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              required
            >
              {categories.length === 0 ? (
                <option value="">No categories available</option>
              ) : (
                categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}{c.isActive === false ? ' (Archived)' : ''}</option>
                ))
              )}
            </select>
          </div>
          <div className="field">
            <label htmlFor="prod-unit">Unit / Pack Size</label>
            <input
              id="prod-unit"
              className="input"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              placeholder="e.g., 1 L, 500 g, 1 pair"
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="prod-price">Price (₹ INR)</label>
            <input
              id="prod-price"
              type="number"
              min="1"
              step="0.01"
              className="input"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="prod-stock">Stock Quantity</label>
            <input
              id="prod-stock"
              type="number"
              min="0"
              step="1"
              className="input"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="prod-status">Product Status</label>
          <select
            id="prod-status"
            className="select"
            value={form.isActive ? 'active' : 'archived'}
            onChange={(e) => setForm({ ...form, isActive: e.target.value === 'active' })}
          >
            <option value="active">Active (Visible in Storefront)</option>
            <option value="archived">Archived (Hidden from Storefront)</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="prod-desc">Description</label>
          <textarea
            id="prod-desc"
            className="textarea"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe key features, sizing, or everyday use…"
            required
          />
        </div>

        {/* Product Image Preview & Upload Interface */}
        <div className="admin-image-panel">
          <div className="admin-image-preview">
            <ProductVisual
              imageUrl={previewUrl}
              alt={form.name || 'Product preview'}
              illustrationKey={form.illustrationKey}
            />
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <strong style={{ fontSize: '0.92rem' }}>Product Images (JPEG / PNG / WebP · Max 4 · Max 5 MB)</strong>
            {isDemo ? (
              <>
                <p className="field-hint">
                  Demo Mode previews selected images locally in memory only — files are never uploaded to Cloudinary.
                </p>
                <label className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
                  <Upload size={14} /> Preview Local Image
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleDemoFilePreview} />
                </label>
              </>
            ) : product ? (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {currentImages.map((img, idx) => (
                    <button
                      key={img.url || idx}
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busy}
                      onClick={() => onDeleteImage(product, idx)}
                    >
                      Image #{idx + 1} <Trash2 size={12} />
                    </button>
                  ))}
                  {currentImages.length < 4 && (
                    <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={14} /> Upload Image
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        disabled={busy}
                        onChange={(e) => onUploadImage(product, e)}
                      />
                    </label>
                  )}
                </div>
                <p className="field-hint">Uploads are validated by magic bytes and stored via Cloudinary when configured.</p>
              </>
            ) : (
              <p className="field-hint">Save the product first to upload up to 4 product images via Cloudinary.</p>
            )}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : isDemo ? 'Save Demo Product' : 'Save Product'}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

export function ProductDetailModal({ product, isDemo, onEdit, onStock, onClose }) {
  if (!product) return null;
  const stockTone = getStockTone(product.stock);

  return (
    <ModalFrame
      title={product.name}
      subtitle={`${product.brand || 'Cartora'} · ${product.category?.name || 'Uncategorized'}`}
      wide
      onClose={onClose}
    >
      <div className="admin-pdp-split">
        <div className="admin-pdp-media">
          <ProductVisual
            imageUrl={product.primaryImage || product.images?.[0]?.url}
            alt={product.name}
            illustrationKey={product.illustrationKey}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <StatusBadge status={product.isActive !== false ? 'Active' : 'Archived'} type="stock" />
            <StatusBadge status={stockTone.label} type="stock" />
            {isDemo && <span className="status-label status-info">Demo Record</span>}
          </div>
          <div className="admin-price-big tabular">{formatINR(product.price)}</div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>{product.description}</p>
          <div className="admin-detail-grid">
            <div className="admin-kv">
              <span className="field-hint">Unit / Size</span>
              <strong>{product.unit || '1 unit'}</strong>
            </div>
            <div className="admin-kv">
              <span className="field-hint">Available Stock</span>
              <strong className="tabular">{product.stock} units</strong>
            </div>
            <div className="admin-kv">
              <span className="field-hint">Images</span>
              <strong className="tabular">{product.images?.length || (product.primaryImage ? 1 : 0)} / 4</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
        <button type="button" className="btn btn-soft" onClick={() => { onClose(); onStock(product); }}>
          Update Stock
        </button>
        <button type="button" className="btn btn-primary" onClick={() => { onClose(); onEdit(product); }}>
          <Edit2 size={15} /> Edit Product
        </button>
      </div>
    </ModalFrame>
  );
}

export function StockUpdateModal({ product, isDemo, busy, onSave, onClose }) {
  const [stock, setStock] = useState('0');
  const [error, setError] = useState('');

  useEffect(() => {
    if (product) {
      setStock(String(product.stock ?? 0));
      setError('');
    }
  }, [product]);

  if (!product) return null;
  const parsed = Number(stock);
  const previewTone = Number.isInteger(parsed) && parsed >= 0 ? getStockTone(parsed) : null;

  function adjust(delta) {
    const next = Math.max(0, (Number.isInteger(Number(stock)) ? Number(stock) : 0) + delta);
    setStock(String(next));
    setError('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100000) {
      setError('Enter a non-negative whole number for stock quantity.');
      return;
    }
    setError('');
    onSave(product, parsed);
  }

  return (
    <ModalFrame
      title="Update Inventory Stock"
      subtitle={`${product.name} · ${product.category?.name || 'Catalog'}`}
      onClose={onClose}
    >
      {error && (
        <div className="notice notice-danger">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="admin-detail-grid">
          <div className="admin-kv">
            <span className="field-hint">Current Stock</span>
            <strong className="tabular">{product.stock} units</strong>
          </div>
          <div className="admin-kv">
            <span className="field-hint">Projected Status</span>
            {previewTone ? <StatusBadge status={previewTone.label} type="stock" /> : <span className="field-hint">—</span>}
          </div>
        </div>

        <div className="field">
          <label htmlFor="stock-qty">New Stock Quantity</label>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              id="stock-qty"
              type="number"
              min="0"
              step="1"
              className="input tabular"
              style={{ flex: '1 1 120px' }}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
            />
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => adjust(-1)}>-1</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => adjust(5)}>+5</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => adjust(10)}>+10</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setStock('0'); setError(''); }}>Set 0</button>
          </div>
          <span className="field-hint">
            Low stock warning triggers between 1–5 units. Out of stock is 0 units.
          </span>
        </div>

        {isDemo && (
          <div className="notice notice-info">
            <Info size={16} />
            <span>Demo stock changes update only the in-memory sandbox state and reset on refresh.</span>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Updating…' : isDemo ? 'Apply Demo Stock' : 'Update Stock'}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

const STEPPER_ICONS = {
  Pending: Clock,
  Confirmed: ClipboardCheck,
  Processing: Package,
  Packed: Box,
  Shipped: Truck,
  'Out for Delivery': MapPin,
  Delivered: PackageCheck,
};

function AdminOrderStepper({ status, history = [] }) {
  if (status === 'Cancelled') {
    return (
      <div className="notice notice-danger">
        <AlertCircle size={18} />
        <span>
          <strong>Order Cancelled.</strong> This order is closed and will not progress further. Eligible stock has been restored once automatically.
        </span>
      </div>
    );
  }
  const currentIdx = ORDER_STATUS_SEQUENCE.indexOf(status);
  const timeByStatus = new Map();
  for (const h of history) {
    if (!timeByStatus.has(h.status)) timeByStatus.set(h.status, h.at);
  }

  return (
    <div className="admin-stepper-wrap" aria-label="Order progress stepper">
      <div className="admin-stepper">
        {ORDER_STATUS_SEQUENCE.map((step, idx) => {
          const Icon = STEPPER_ICONS[step] || Package;
          const isReached = currentIdx >= 0 && idx < currentIdx;
          const isCurrent = idx === currentIdx;
          const at = timeByStatus.get(step);
          return (
            <div
              key={step}
              className={`admin-step-node ${isCurrent ? 'current' : isReached ? 'reached' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
            >
              {idx > 0 && <span className={`admin-step-line ${idx <= currentIdx ? 'filled' : ''}`} aria-hidden="true" />}
              <span className="admin-step-circle">
                <Icon size={15} />
              </span>
              <span className="admin-step-label">{step}</span>
              {at && <span className="admin-step-time">{formatDate(at)}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function OrderDetailModal({ order, isDemo, busy, onRequestStatusChange, onClose }) {
  if (!order) return null;
  const allowed = ADMIN_ALLOWED_TRANSITIONS[order.status] || [];
  const customerName = order.customer?.name || order.deliveryAddress?.recipientName || 'Customer';
  const customerEmail = order.customer?.email || '';
  const initials = customerName
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <ModalFrame
      title={`Order ${order.orderNumber}`}
      subtitle={`${isDemo ? 'Fictional Demo Order · ' : ''}Placed ${formatDateTime(order.createdAt)}`}
      xlarge
      onClose={onClose}
    >
      {/* Top Status & Action Bar (Reference #3) */}
      <div className="admin-ord-topbar">
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <StatusBadge status={order.status} />
          <StatusBadge status={order.payment?.status || 'Pending'} type="payment" />
          <span className="status-label status-info">{order.payment?.method || 'COD'}</span>
          {isDemo && <span className="status-label status-warning">Demo Data</span>}
        </div>
        {allowed.length > 0 && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {allowed.map((nextStatus) => (
              <button
                key={nextStatus}
                type="button"
                className={`btn btn-sm ${nextStatus === 'Cancelled' ? 'btn-danger' : 'btn-primary'}`}
                disabled={busy}
                onClick={() => onRequestStatusChange(order, nextStatus)}
              >
                {nextStatus === 'Cancelled' ? 'Cancel Order' : `Move to ${nextStatus}`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Horizontal Visual Stepper (Reference #4) */}
      <AdminOrderStepper status={order.status} history={order.statusHistory || []} />

      {/* Two-Column Order Detail Body (Reference #3) */}
      <div className="admin-ord-grid">
        <div className="admin-ord-col">
          {/* Order Items Card */}
          <div className="admin-ord-card">
            <h4><Package size={15} /> Order Items ({order.items?.length || 0})</h4>
            <div className="admin-ord-items">
              {(order.items || []).map((item, idx) => (
                <div key={item.productId || item.product || idx} className="admin-ord-item-row">
                  <div className="admin-thumb">
                    <ProductVisual imageUrl={item.imageUrl} alt={item.name} illustrationKey={item.illustrationKey} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ display: 'block' }}>{item.name}</strong>
                    <span className="field-hint">{item.brand} · {item.unit}</span>
                  </div>
                  <div className="admin-ord-item-price tabular">
                    <span className="field-hint">{formatINR(item.unitPrice)} × {item.quantity}</span>
                    <strong>{formatINR(item.lineTotal)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Summary Card */}
          <div className="admin-ord-card">
            <h4><CreditCard size={15} /> Payment Summary</h4>
            <div className="admin-totals-clean">
              <div className="summary-row">
                <span>Subtotal ({order.items?.length || 0} {order.items?.length === 1 ? 'item' : 'items'})</span>
                <span className="tabular">{formatINR(order.subtotal)}</span>
              </div>
              <div className="summary-row">
                <span>Extra Charges (shipping / tax / fees)</span>
                <span className="tabular">₹0</span>
              </div>
              {order.payment?.status === 'Refunded' && (
                <div className="summary-row" style={{ color: 'var(--refund-ink)' }}>
                  <span>Simulated Refund</span>
                  <span className="tabular">−{formatINR(order.payableTotal)}</span>
                </div>
              )}
              <div className="summary-row total">
                <span>Payable Total</span>
                <span className="tabular">{formatINR(order.payableTotal)}</span>
              </div>
            </div>
          </div>

          {/* Transaction Details Mini-Table */}
          <div className="admin-ord-card">
            <h4><ArrowLeftRight size={15} /> Transaction Details (Simulated)</h4>
            <div className="table-wrap">
              <table className="data-table compact">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Reference ID</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{formatDateTime(order.payment?.paidAt || order.payment?.refundedAt || order.createdAt)}</td>
                    <td className="mono">{order.payment?.referenceId || 'Pending'}</td>
                    <td>{order.payment?.method || 'COD'}</td>
                    <td className="tabular" style={{ fontWeight: 700 }}>{formatINR(order.payableTotal)}</td>
                    <td><StatusBadge status={order.payment?.status || 'Pending'} type="payment" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
            {order.payment?.lastFailureReason && (
              <div className="notice notice-danger" style={{ marginTop: '0.5rem' }}>
                <AlertCircle size={15} />
                <span>{order.payment.lastFailureReason}</span>
              </div>
            )}
          </div>

          {/* Vertical Activity Timeline */}
          {order.statusHistory?.length > 0 && (
            <div className="admin-ord-card">
              <h4><Clock size={15} /> Activity Timeline</h4>
              <ol className="admin-activity-feed">
                {[...order.statusHistory].reverse().map((h, i) => (
                  <li key={`${h.status}-${i}`} className="admin-activity-item">
                    <span className={`admin-activity-dot ${i === 0 ? 'latest' : ''}`} aria-hidden="true" />
                    <div className="admin-activity-body">
                      <div className="admin-activity-head">
                        <StatusBadge status={h.status} />
                        <span className="field-hint">{formatDateTime(h.at)}</span>
                      </div>
                      <span className="admin-history-note">{h.note}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Right Sidebar Column */}
        <div className="admin-ord-col">
          <div className="admin-ord-card">
            <h4><User size={15} /> Customer Information</h4>
            <div className="admin-cust-chip">
              <span className="admin-cust-avatar" aria-hidden="true">{initials}</span>
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block' }}>{customerName}</strong>
                {order.userId && <span className="mono field-hint">ID: {order.userId}</span>}
              </div>
            </div>
            {customerEmail && (
              <div className="admin-info-line">
                <span className="admin-info-icon"><Mail size={14} /></span>
                <span>{customerEmail}</span>
              </div>
            )}
            {order.deliveryAddress?.mobile && (
              <div className="admin-info-line">
                <span className="admin-info-icon"><Phone size={14} /></span>
                <span className="tabular">{order.deliveryAddress.mobile}</span>
              </div>
            )}
            <div className="admin-info-line" style={{ alignItems: 'flex-start' }}>
              <span className="admin-info-icon"><MapPin size={14} /></span>
              <div>
                <strong>{order.deliveryAddress?.label || 'Home'} · {order.deliveryAddress?.recipientName || customerName}</strong>
                <span className="field-hint" style={{ display: 'block' }}>
                  {order.deliveryAddress?.line1}
                  {order.deliveryAddress?.line2 ? `, ${order.deliveryAddress.line2}` : ''}
                </span>
                <span className="field-hint" style={{ display: 'block' }}>
                  {order.deliveryAddress?.city}, {order.deliveryAddress?.state} — {order.deliveryAddress?.pinCode}
                </span>
              </div>
            </div>
          </div>

          <div className="admin-ord-card">
            <h4><Info size={15} /> Fulfillment Snapshot</h4>
            <div className="admin-totals-clean">
              <div className="summary-row">
                <span>Stock Deducted</span>
                <strong>{order.stockDeducted ? 'Yes' : 'No'}</strong>
              </div>
              <div className="summary-row">
                <span>Stock Restored</span>
                <strong>{order.stockRestored ? 'Yes (Once)' : 'No'}</strong>
              </div>
              {order.cancelledBy && (
                <div className="summary-row">
                  <span>Cancelled By</span>
                  <strong>{order.cancelledBy}</strong>
                </div>
              )}
              <div className="summary-row">
                <span>Payment Mode</span>
                <strong>Simulated Only</strong>
              </div>
            </div>
            <p className="field-hint">
              {isDemo
                ? 'This order snapshot is fictional and isolated in Admin Demo Mode.'
                : 'Snapshots preserve product titles, unit prices, and delivery address as recorded at checkout.'}
            </p>
          </div>
        </div>
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
      </div>
    </ModalFrame>
  );
}

export function CustomerDetailModal({ customer, orders = [], loadingOrders = false, isDemo, onInspectOrder, onClose }) {
  if (!customer) return null;
  return (
    <ModalFrame
      title={customer.name}
      subtitle={isDemo ? 'Fictional Demo Customer · Isolated Record' : 'Authorized Customer Profile'}
      wide
      onClose={onClose}
    >
      <div className="admin-detail-grid">
        <div className="admin-kv">
          <span className="field-hint">Customer ID</span>
          <strong className="mono">{customer.id}</strong>
        </div>
        <div className="admin-kv">
          <span className="field-hint">Email</span>
          <strong>{customer.email}</strong>
        </div>
        <div className="admin-kv">
          <span className="field-hint">Account Status</span>
          <StatusBadge status={customer.status || 'Active'} type="stock" />
        </div>
        <div className="admin-kv">
          <span className="field-hint">Joined</span>
          <strong>{formatDate(customer.createdAt)}</strong>
        </div>
        <div className="admin-kv">
          <span className="field-hint">Total Orders</span>
          <strong className="tabular">{customer.orderCount ?? orders.length}</strong>
        </div>
        <div className="admin-kv">
          <span className="field-hint">Simulated Paid Value</span>
          <strong className="tabular">{formatINR(customer.totalPaidValue || 0)}</strong>
        </div>
      </div>

      <div className="notice notice-info">
        <Info size={16} />
        <span>
          Security rule: Passwords, password hashes, OTP values, and authentication tokens are never exposed in the Admin interface.
        </span>
      </div>

      <div>
        <h4 style={{ marginBottom: '0.5rem' }}>Order History ({orders.length})</h4>
        {loadingOrders ? (
          <div className="skeleton" style={{ height: '120px', borderRadius: '12px' }} />
        ) : orders.length === 0 ? (
          <p className="field-hint">No orders placed by this customer yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table compact">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="mono">{ord.orderNumber}</td>
                    <td>{formatDate(ord.createdAt)}</td>
                    <td className="tabular">{ord.items?.length || 0}</td>
                    <td className="tabular">{formatINR(ord.payableTotal)}</td>
                    <td><StatusBadge status={ord.payment?.status || 'Pending'} type="payment" /></td>
                    <td><StatusBadge status={ord.status} /></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => {
                          onClose();
                          onInspectOrder(ord);
                        }}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
      </div>
    </ModalFrame>
  );
}

export function PaymentDetailModal({ payment, isDemo, onInspectOrder, onClose }) {
  if (!payment) return null;

  return (
    <ModalFrame
      title={`Payment · ${payment.orderNumber}`}
      subtitle={
        isDemo
          ? 'This payment record is fictional and used only for demonstration.'
          : 'Simulated payment record stored on the Cartora order.'
      }
      onClose={onClose}
    >
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <StatusBadge status={payment.status} type="payment" />
        <span className="status-label status-info">{payment.method}</span>
        <span className="status-label status-warning">Simulated Only</span>
      </div>

      <div className="admin-detail-grid">
        <div className="admin-kv">
          <span className="field-hint">Payment Amount</span>
          <strong className="tabular">{formatINR(payment.amount)}</strong>
        </div>
        <div className="admin-kv">
          <span className="field-hint">Reference ID</span>
          <strong className="mono">{payment.referenceId || '—'}</strong>
        </div>
        <div className="admin-kv">
          <span className="field-hint">Customer</span>
          <strong>{payment.customer?.name || 'Customer'}</strong>
        </div>
        <div className="admin-kv">
          <span className="field-hint">Order Status</span>
          <StatusBadge status={payment.orderStatus} />
        </div>
        <div className="admin-kv">
          <span className="field-hint">Attempts</span>
          <strong className="tabular">{payment.attempts || 1}</strong>
        </div>
        <div className="admin-kv">
          <span className="field-hint">Order Date</span>
          <strong>{formatDateTime(payment.createdAt)}</strong>
        </div>
      </div>

      {payment.paidAt && (
        <div className="notice notice-success">
          <CheckCircle2 size={16} />
          <span>Marked Paid (Simulated) on {formatDateTime(payment.paidAt)}.</span>
        </div>
      )}

      {payment.status === 'Failed' && (
        <div className="notice notice-danger">
          <AlertCircle size={16} />
          <span>
            {payment.lastFailureReason || 'Simulated prepaid payment failed. Stock was not deducted and the customer may retry payment on the same order.'}
          </span>
        </div>
      )}

      {payment.status === 'Refunded' && (
        <div className="notice notice-info">
          <Info size={16} />
          <span>
            Simulated refund recorded{payment.refundedAt ? ` on ${formatDateTime(payment.refundedAt)}` : ''} for {formatINR(payment.amount)}. No real money transfer occurred.
          </span>
        </div>
      )}

      {payment.method === 'COD' && payment.status === 'Pending' && (
        <div className="notice notice-info">
          <Info size={16} />
          <span>Cash on Delivery remains Pending until the order reaches Delivered status. Unpaid COD orders are never marked Refunded.</span>
        </div>
      )}

      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
        {payment.order && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onClose();
              onInspectOrder(payment.order);
            }}
          >
            View Related Order
          </button>
        )}
      </div>
    </ModalFrame>
  );
}
