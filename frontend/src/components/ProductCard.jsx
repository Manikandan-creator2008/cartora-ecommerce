import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { ProductVisual } from './ProductVisual.jsx';
import { formatINR, getStockTone } from '../utils/format.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function ProductCard({ product }) {
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const isSaved = wishlistIds.has(product.id);
  const stockInfo = getStockTone(product.stock);
  const outOfStock = Number(product.stock) <= 0;

  async function handleAdd(e) {
    e.preventDefault();
    if (outOfStock || busy) return;
    if (isAdmin) {
      showToast('Admin accounts cannot add items to a shopping cart.', 'error');
      return;
    }
    setBusy(true);
    try {
      await addToCart(product, 1);
      showToast(`Added ${product.name} to cart.`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not add item to cart.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleWishlist(e) {
    e.preventDefault();
    e.stopPropagation();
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
    <article className="product-card">
      <div className="product-card-media">
        <Link to={`/products/${product.id}`} aria-label={`View ${product.name}`}>
          <ProductVisual
            imageUrl={product.primaryImage || product.images?.[0]?.url}
            alt={product.images?.[0]?.alt || product.name}
            illustrationKey={product.illustrationKey}
          />
        </Link>
        {!isAdmin && (
          <button
            type="button"
            className={`wishlist-fab ${isSaved ? 'active' : ''}`}
            onClick={handleWishlist}
            aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            aria-pressed={isSaved}
          >
            <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="product-card-body">
        <div className="product-meta">
          <span>{product.category?.name || 'Essentials'}</span>
          {product.brand && (
            <>
              <span aria-hidden="true">·</span>
              <span>{product.brand}</span>
            </>
          )}
        </div>

        <Link to={`/products/${product.id}`} className="product-title">
          {product.name}
        </Link>

        <div className="product-meta" style={{ color: stockInfo.tone === 'danger' ? 'var(--danger-ink)' : stockInfo.tone === 'warning' ? 'var(--warning-ink)' : 'var(--success-ink)', fontWeight: 600 }}>
          <span>{stockInfo.label}</span>
        </div>

        <div className="product-card-footer">
          <div>
            <span className="product-price">{formatINR(product.price)}</span>
            <span className="product-unit">{product.unit || '1 unit'}</span>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${outOfStock ? 'btn-secondary' : 'btn-primary'}`}
            onClick={handleAdd}
            disabled={outOfStock || busy}
          >
            <ShoppingCart size={15} />
            {outOfStock ? 'Sold out' : busy ? 'Adding…' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
