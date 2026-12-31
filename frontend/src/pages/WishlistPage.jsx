import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ProductVisual } from '../components/ProductVisual.jsx';
import { EmptyState, StatusBadge } from '../components/UiStates.jsx';
import { formatINR } from '../utils/format.js';

export default function WishlistPage() {
  const { wishlistItems, toggleWishlist, addWishlistItemToCart } = useCart();
  const { showToast } = useToast();
  const [busyId, setBusyId] = useState('');

  async function handleAddToCart(item) {
    setBusyId(item.id);
    try {
      await addWishlistItemToCart(item.id);
      showToast(`Added ${item.name} to cart and kept it in your wishlist.`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not add item to cart.', 'error');
    } finally {
      setBusyId('');
    }
  }

  async function handleRemove(item) {
    setBusyId(item.id);
    try {
      await toggleWishlist(item.id);
      showToast(`Removed ${item.name} from wishlist.`, 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove item.', 'error');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="container page-section">
      <div className="page-title-row">
        <div>
          <h1>Wishlist</h1>
          <p>Saved items remain in your wishlist even after you add them to your cart.</p>
        </div>
        <Link to="/shop" className="btn btn-secondary btn-sm">Browse store</Link>
      </div>

      {wishlistItems.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart icon on any product to save it here for later."
          action={<Link to="/shop" className="btn btn-primary">Explore Products</Link>}
        />
      ) : (
        <div className="product-grid cols-4">
          {wishlistItems.map((item) => (
            <article key={item.id} className="product-card">
              <div className="product-card-media">
                <Link to={`/products/${item.id}`}>
                  <ProductVisual
                    imageUrl={item.primaryImage || item.images?.[0]?.url}
                    alt={item.name}
                    illustrationKey={item.illustrationKey}
                  />
                </Link>
              </div>
              <div className="product-card-body">
                <div className="product-meta">
                  <span>{item.brand || item.category?.name || 'Saved'}</span>
                </div>
                <Link to={`/products/${item.id}`} className="product-title">
                  {item.name}
                </Link>
                <div>
                  <StatusBadge status={item.available ? (item.stock <= 5 ? `Low Stock (${item.stock} left)` : 'In Stock') : 'Out of Stock'} type="stock" />
                </div>
                <div className="product-card-footer" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.5rem' }}>
                  <span className="product-price">{formatINR(item.price)}</span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      disabled={!item.available || busyId === item.id}
                      onClick={() => handleAddToCart(item)}
                    >
                      <ShoppingCart size={14} />
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={busyId === item.id}
                      onClick={() => handleRemove(item)}
                      aria-label={`Remove ${item.name} from wishlist`}
                      style={{ color: 'var(--danger-ink)' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
