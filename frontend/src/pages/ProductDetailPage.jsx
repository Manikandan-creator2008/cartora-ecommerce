import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, ShoppingCart, ArrowLeft, Zap } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { ProductVisual } from '../components/ProductVisual.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { ErrorState, StatusBadge } from '../components/UiStates.jsx';
import { formatINR, getStockTone } from '../utils/format.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const { isAdmin, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/api/v1/products/${encodeURIComponent(id)}`);
      setProduct(res?.data?.product || null);
      setRelated(res?.data?.relatedProducts || res?.data?.related || []);
      setActiveImageIdx(0);
      setQuantity(1);
    } catch (err) {
      setError(err.message || 'Product not found.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  if (loading) {
    return (
      <div className="container page-section">
        <div className="pdp-grid">
          <div className="skeleton" style={{ aspectRatio: '4 / 3', borderRadius: '18px' }} />
          <div className="pdp-info">
            <div className="skeleton" style={{ height: '18px', width: '40%' }} />
            <div className="skeleton" style={{ height: '32px', width: '80%' }} />
            <div className="skeleton" style={{ height: '40px', width: '35%' }} />
            <div className="skeleton" style={{ height: '84px', width: '100%' }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container page-section">
        <ErrorState title="Product unavailable" message={error || 'This product could not be found.'} onRetry={loadProduct} />
        <div style={{ marginTop: '1rem', textAlign: 'center' }}>
          <Link to="/shop" className="btn btn-secondary">
            <ArrowLeft size={16} /> Back to catalog
          </Link>
        </div>
      </div>
    );
  }

  const images = product.images?.length > 0 ? product.images : [];
  const activeImage = images[activeImageIdx];
  const stockInfo = getStockTone(product.stock);
  const outOfStock = product.stock <= 0;
  const isSaved = wishlistIds.has(product.id);

  async function handleAddToCart() {
    if (outOfStock || busy) return;
    if (isAdmin) {
      showToast('Admin accounts cannot add items to a shopping cart.', 'error');
      return;
    }
    setBusy(true);
    try {
      await addToCart(product, quantity);
      showToast(`Added ${quantity} × ${product.name} to cart.`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not add item to cart.', 'error');
    } finally {
      setBusy(false);
    }
  }

  function handleBuyNow() {
    if (outOfStock || busy) return;
    if (isAdmin) {
      showToast('Admin accounts cannot place customer orders.', 'error');
      return;
    }
    const targetUrl = `/checkout?mode=buy-now&productId=${encodeURIComponent(product.id)}&qty=${quantity}`;
    if (!isAuthenticated) {
      showToast('Sign in as a Customer to continue with Buy Now.', 'info');
      navigate('/login', { state: { from: targetUrl } });
      return;
    }
    navigate(targetUrl);
  }

  async function handleWishlist() {
    if (isAdmin) {
      showToast('Wishlist is available for Customer accounts.', 'info');
      return;
    }
    try {
      const result = await toggleWishlist(product.id);
      if (result?.requiresAuth) {
        showToast('Sign in as a Customer to save items to your wishlist.', 'info');
        navigate('/login', { state: { from: `/products/${product.id}` } });
        return;
      }
      showToast(result.saved ? 'Saved to wishlist.' : 'Removed from wishlist.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update wishlist.', 'error');
    }
  }

  return (
    <div className="container page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/shop">Shop</Link>
        {product.category?.name && (
          <>
            <span>/</span>
            <Link to={`/shop?category=${encodeURIComponent(product.category.name)}`}>
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{product.name}</span>
      </nav>

      <div className="pdp-grid">
        <div className="pdp-media">
          <div className="pdp-main-image">
            <ProductVisual
              imageUrl={activeImage?.url || product.primaryImage}
              alt={activeImage?.alt || product.name}
              illustrationKey={product.illustrationKey}
            />
          </div>
          {images.length > 1 && (
            <div className="pdp-thumbs">
              {images.slice(0, 4).map((img, idx) => (
                <button
                  key={img.url || idx}
                  type="button"
                  className={`pdp-thumb ${idx === activeImageIdx ? 'active' : ''}`}
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                >
                  <ProductVisual imageUrl={img.url} alt={img.alt || product.name} illustrationKey={product.illustrationKey} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pdp-info">
          <div className="product-meta">
            <span>{product.category?.name}</span>
            {product.brand && (
              <>
                <span aria-hidden="true">·</span>
                <span>{product.brand}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{product.unit}</span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.5rem, 2.8vw, 2rem)' }}>{product.name}</h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <span className="pdp-price">{formatINR(product.price)}</span>
            <StatusBadge status={stockInfo.label} type="stock" />
          </div>

          <p className="pdp-description">{product.description}</p>

          <p className="field-hint">
            Transparent INR pricing · ₹0 shipping, tax, or hidden checkout charges.
          </p>

          <div className="pdp-actions">
            {!outOfStock && !isAdmin && (
              <div className="qty-stepper" aria-label="Select quantity">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock}
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ flex: '1 1 160px' }}
              disabled={outOfStock || busy}
              onClick={handleAddToCart}
            >
              <ShoppingCart size={18} />
              {outOfStock ? 'Out of Stock' : busy ? 'Adding…' : 'Add to Cart'}
            </button>

            {!outOfStock && !isAdmin && (
              <button
                type="button"
                className="btn btn-soft btn-lg pdp-buy-now-btn"
                style={{ flex: '1 1 160px' }}
                disabled={busy}
                onClick={handleBuyNow}
              >
                <Zap size={18} />
                Buy Now
              </button>
            )}

            {!isAdmin && (
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={handleWishlist}
                aria-pressed={isSaved}
              >
                <Heart size={18} fill={isSaved ? 'var(--accent)' : 'none'} color={isSaved ? 'var(--accent)' : 'currentColor'} />
                {isSaved ? 'Saved' : 'Wishlist'}
              </button>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section-block">
          <div className="section-header">
            <div>
              <h2>More in {product.category?.name}</h2>
            </div>
          </div>
          <div className="product-grid cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
