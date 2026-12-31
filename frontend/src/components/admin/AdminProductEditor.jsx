import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, AlertCircle, Upload, Trash2, Info, CheckCircle2 } from 'lucide-react';
import { ProductVisual } from '../ProductVisual.jsx';
import { StatusBadge } from '../UiStates.jsx';
import { formatINR, getStockTone } from '../../utils/format.js';

// Two-column split Add/Edit Product workspace adapted from reference #7
// while strictly preserving Cartora fields, validation, and Cloudinary/Demo isolation rules.
export function AdminProductEditor({
  product,
  categories,
  isDemo,
  busy,
  onSave,
  onUploadImage,
  onDeleteImage,
  onCancel,
}) {
  const isEditing = Boolean(product);
  const [form, setForm] = useState({
    name: '',
    brand: '',
    categoryId: '',
    description: '',
    unit: '1 unit',
    price: '',
    stock: '10',
    isActive: true,
    illustrationKey: 'book_web',
  });
  const [error, setError] = useState('');
  const [demoPreviewUrl, setDemoPreviewUrl] = useState('');
  const [demoRemovedImage, setDemoRemovedImage] = useState(false);

  // Track the current unsaved draft blob URL and whether ownership was handed off on save.
  // Committed blob URLs stay alive in AdminDashboardPage until replaced, reset, or unmounted.
  const draftBlobRef = useRef('');
  const committedBlobRef = useRef('');

  useEffect(() => {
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
    if (draftBlobRef.current && draftBlobRef.current !== committedBlobRef.current) {
      URL.revokeObjectURL(draftBlobRef.current);
    }
    draftBlobRef.current = '';
    committedBlobRef.current = '';
    setDemoPreviewUrl('');
    setDemoRemovedImage(false);
  }, [product, categories]);

  useEffect(() => {
    return () => {
      if (draftBlobRef.current && draftBlobRef.current !== committedBlobRef.current) {
        URL.revokeObjectURL(draftBlobRef.current);
      }
      draftBlobRef.current = '';
    };
  }, []);

  function handleDemoFile(e) {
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
    if (draftBlobRef.current && draftBlobRef.current !== committedBlobRef.current) {
      URL.revokeObjectURL(draftBlobRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    draftBlobRef.current = nextUrl;
    setDemoPreviewUrl(nextUrl);
    setDemoRemovedImage(false);
  }

  function handleClearDemoImage() {
    if (draftBlobRef.current && draftBlobRef.current !== committedBlobRef.current) {
      URL.revokeObjectURL(draftBlobRef.current);
      draftBlobRef.current = '';
    }
    setDemoPreviewUrl('');
    setDemoRemovedImage(true);
  }

  function handleSubmit(e) {
    e.preventDefault();
    const priceNum = Number(form.price);
    const stockNum = Number(form.stock);
    if (form.name.trim().length < 2) {
      setError('Enter a product name (at least 2 characters).');
      return;
    }
    if (!form.categoryId) {
      setError('Select a valid category before saving.');
      return;
    }
    if (form.description.trim().length < 5) {
      setError('Enter a product description (at least 5 characters).');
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
    setError('');
    const nextPreview = demoRemovedImage ? '' : demoPreviewUrl || product?.primaryImage || '';
    if (isDemo && demoPreviewUrl && demoPreviewUrl.startsWith('blob:')) {
      // Transfer blob ownership to AdminDashboardPage so unmount cleanup does NOT revoke it.
      committedBlobRef.current = demoPreviewUrl;
    }
    onSave({
      ...form,
      name: form.name.trim(),
      brand: form.brand.trim(),
      unit: form.unit.trim() || '1 unit',
      description: form.description.trim(),
      price: priceNum,
      stock: stockNum,
      previewImageUrl: nextPreview,
      removeImage: demoRemovedImage,
    });
  }

  const currentImages = product?.images || [];
  const previewUrl = demoRemovedImage ? '' : demoPreviewUrl || product?.primaryImage || currentImages[0]?.url || '';
  const selectedCategory = categories.find((c) => c.id === form.categoryId);
  const parsedStock = Number(form.stock);
  const stockTone = Number.isInteger(parsedStock) && parsedStock >= 0 ? getStockTone(parsedStock) : null;

  return (
    <form className="admin-section-stack" onSubmit={handleSubmit}>
      {/* Sticky-style editor header bar */}
      <div className="admin-editor-header">
        <div className="admin-editor-title">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} disabled={busy}>
            <ArrowLeft size={16} /> Back to Products
          </button>
          <div>
            <h1>{isEditing ? 'Edit Product' : 'Add Product'}</h1>
            <p className="field-hint">
              {isDemo
                ? 'Demo Mode — updates isolated in-memory catalog only. No real database or Cloudinary mutation.'
                : 'Saved securely to MongoDB Atlas with server-side validation.'}
            </p>
          </div>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
            Discard
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : isEditing ? (isDemo ? 'Save Demo Changes' : 'Save Changes') : (isDemo ? 'Add Demo Product' : 'Add Product')}
          </button>
        </div>
      </div>

      {error && (
        <div className="notice notice-danger" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="admin-editor-grid">
        {/* Left Main Column */}
        <div className="admin-editor-col">
          <div className="panel-card">
            <h3>Product Details</h3>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="ed-prod-name">Product Title</label>
                <input
                  id="ed-prod-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., FreshMilk Co. Full Cream Milk"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="ed-prod-brand">Brand</label>
                <input
                  id="ed-prod-brand"
                  className="input"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  placeholder="e.g., FreshMilk Co."
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="ed-prod-desc">Description</label>
              <textarea
                id="ed-prod-desc"
                className="textarea"
                style={{ minHeight: '128px' }}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Write a clear, concise description covering pack contents, sizing, and everyday use…"
                required
              />
            </div>
          </div>

          <div className="panel-card">
            <div className="admin-panel-head">
              <div>
                <h3>Media</h3>
                <p className="field-hint">JPEG, PNG, or WebP · Max 5 MB each · Up to 4 images per product.</p>
              </div>
              <span className="status-label status-info tabular">
                {previewUrl && currentImages.length === 0 ? 1 : currentImages.length} / 4
              </span>
            </div>

            <div className="admin-media-grid">
              <div className="admin-media-thumb-card">
                <ProductVisual
                  imageUrl={previewUrl}
                  alt={form.name || 'Product image preview'}
                  illustrationKey={form.illustrationKey}
                />
                {isDemo && previewUrl && (
                  <button
                    type="button"
                    className="admin-media-remove"
                    aria-label="Remove preview image"
                    title="Remove preview image"
                    onClick={handleClearDemoImage}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>

              {isDemo ? (
                <label className="admin-dropzone">
                  <Upload size={22} style={{ color: 'var(--accent)' }} />
                  <strong>Select a file to preview locally</strong>
                  <span className="field-hint">JPG, PNG, or WebP up to 5 MB (never uploaded to Cloudinary)</span>
                  <span className="btn btn-secondary btn-sm">Browse File</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleDemoFile} />
                </label>
              ) : isEditing && currentImages.length < 4 ? (
                <label className="admin-dropzone">
                  <Upload size={22} style={{ color: 'var(--accent)' }} />
                  <strong>Upload product image</strong>
                  <span className="field-hint">Validated by magic bytes and stored via Cloudinary</span>
                  <span className="btn btn-secondary btn-sm">Browse File</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    disabled={busy}
                    onChange={(e) => onUploadImage(product, e)}
                  />
                </label>
              ) : (
                <div className="admin-dropzone disabled">
                  <Info size={20} style={{ color: 'var(--text-muted)' }} />
                  <strong>{isEditing ? 'Maximum 4 images reached' : 'Save product first to upload'}</strong>
                  <span className="field-hint">
                    {isEditing
                      ? 'Remove an existing image below before uploading a replacement.'
                      : 'Create the product record, then edit it to upload Cloudinary images.'}
                  </span>
                </div>
              )}
            </div>

            {!isDemo && isEditing && currentImages.length > 0 && (
              <div className="admin-existing-images">
                {currentImages.map((img, idx) => (
                  <div key={img.url || idx} className="admin-existing-chip">
                    <span>Image #{idx + 1}</span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      style={{ minHeight: '28px', padding: '0.2rem 0.45rem' }}
                      disabled={busy}
                      onClick={() => onDeleteImage(product, idx)}
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel-card">
            <h3>Pricing & Inventory</h3>
            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="ed-prod-price">Price (₹ INR)</label>
                <input
                  id="ed-prod-price"
                  type="number"
                  min="1"
                  step="0.01"
                  className="input tabular"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="e.g., 199"
                  required
                />
                <span className="field-hint">No extra taxes/fees added at checkout.</span>
              </div>
              <div className="field">
                <label htmlFor="ed-prod-stock">Stock Quantity</label>
                <input
                  id="ed-prod-stock"
                  type="number"
                  min="0"
                  step="1"
                  className="input tabular"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  required
                />
                <span className="field-hint">Low stock warning: 1–5 units.</span>
              </div>
              <div className="field">
                <label htmlFor="ed-prod-unit">Unit / Pack Size</label>
                <input
                  id="ed-prod-unit"
                  className="input"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  placeholder="e.g., 1 L, 500 g"
                />
                <span className="field-hint">Shown beneath the product price.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Column */}
        <div className="admin-editor-col">
          <div className="panel-card">
            <h3>Product Status</h3>
            <div className="field">
              <label htmlFor="ed-prod-status">Visibility Status</label>
              <select
                id="ed-prod-status"
                className="select"
                value={form.isActive ? 'active' : 'archived'}
                onChange={(e) => setForm({ ...form, isActive: e.target.value === 'active' })}
              >
                <option value="active">Active (Visible in Storefront)</option>
                <option value="archived">Archived (Hidden from Storefront)</option>
              </select>
            </div>
            <p className="field-hint">
              Cartora uses archive-based soft removal instead of permanent deletion so historical order snapshots remain intact.
            </p>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <StatusBadge status={form.isActive ? 'Active' : 'Archived'} type="stock" />
              {stockTone && <StatusBadge status={stockTone.label} type="stock" />}
            </div>
          </div>

          <div className="panel-card">
            <h3>Organization</h3>
            <div className="field">
              <label htmlFor="ed-prod-cat">Category</label>
              <select
                id="ed-prod-cat"
                className="select"
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                required
              >
                {categories.length === 0 ? (
                  <option value="">No categories available</option>
                ) : (
                  categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}{c.isActive === false ? ' (Archived)' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="admin-editor-summary">
              <div className="summary-row">
                <span>Selected Category</span>
                <strong>{selectedCategory?.name || '—'}</strong>
              </div>
              <div className="summary-row">
                <span>Unit Price</span>
                <strong className="tabular">{form.price ? formatINR(Number(form.price)) : '₹0'}</strong>
              </div>
              <div className="summary-row">
                <span>Stock Level</span>
                <strong className="tabular">{Number.isInteger(parsedStock) ? `${parsedStock} units` : '—'}</strong>
              </div>
            </div>
          </div>

          <div className="panel-card">
            <h3>{isDemo ? 'Demo Sandbox Notice' : 'Data Integrity'}</h3>
            <div className="admin-policy-row">
              <CheckCircle2 size={16} style={{ color: 'var(--success-ink)', flexShrink: 0 }} />
              <span>
                {isDemo
                  ? 'Changes are applied to isolated in-memory state only and reset when you refresh or click Reset Demo Data.'
                  : 'All prices and stock counts are revalidated server-side at checkout and stored in MongoDB Atlas.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
