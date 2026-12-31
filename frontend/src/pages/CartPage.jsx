import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Minus, Plus, ShoppingCart, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ProductVisual } from '../components/ProductVisual.jsx';
import { EmptyState } from '../components/UiStates.jsx';
import { formatINR } from '../utils/format.js';

export default function CartPage() {
  const { cart, cartLoading, updateCartQuantity, removeFromCart } = useCart();
  const { isCustomer, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState('');

  if (isAdmin) {
    return (
      <div className="container page-section">
        <EmptyState
          title="Shopping cart is for Customers"
          description="Admin accounts are strictly separated from customer shopping carts."
          action={<Link to="/admin" className="btn btn-primary">Go to Admin Dashboard</Link>}
        />
      </div>
    );
  }

  async function handleQtyChange(item, nextQty) {
    setBusyId(item.productId);
    try {
      await updateCartQuantity(item.productId, nextQty);
      if (nextQty === 0) showToast(`Removed ${item.name} from cart.`, 'info');
    } catch (err) {
      showToast(err.message || 'Could not update quantity.', 'error');
    } finally {
      setBusyId('');
    }
  }

  async function handleRemove(item) {
    setBusyId(item.productId);
    try {
      await removeFromCart(item.productId);
      showToast(`Removed ${item.name} from cart.`, 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove item.', 'error');
    } finally {
      setBusyId('');
    }
  }

  function handleCheckout() {
    if (!isCustomer) {
      showToast('Please sign in as a Customer to continue to checkout.', 'info');
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout');
  }

  if (cartLoading && cart.items.length === 0) {
    return (
      <div className="container page-section">
        <h1 style={{ marginBottom: '1.5rem' }}>Shopping Cart</h1>
        <div className="skeleton" style={{ height: '160px', borderRadius: '18px' }} />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="container page-section">
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Explore fresh groceries, fruits, beverages, clothing, footwear, and books to start building your order."
          action={<Link to="/shop" className="btn btn-primary">Browse Products</Link>}
        />
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div className="page-title-row">
        <div>
          <h1>Shopping Cart</h1>
          <p className="tabular">{cart.badgeCount} valid item{cart.badgeCount === 1 ? '' : 's'} · Prices shown in INR (₹)</p>
        </div>
        <Link to="/shop" className="btn btn-secondary btn-sm">Continue shopping</Link>
      </div>

      {!isCustomer && (
        <div className="notice notice-info" style={{ marginBottom: 'var(--space-5)' }}>
          <span>
            You are viewing a temporary guest cart saved in this browser (product IDs and quantities only). Sign in as a Customer to merge your items and check out.
          </span>
        </div>
      )}

      {cart.hasIssues && (
        <div className="notice notice-warning" style={{ marginBottom: 'var(--space-5)' }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>Some items need your attention before checkout. Update quantities or remove unavailable products below.</span>
        </div>
      )}

      <div className="split-layout">
        <div className="cart-list">
          {cart.items.map((item) => (
            <div key={item.productId} className="cart-item">
              <div className="cart-item-media">
                <Link to={`/products/${item.productId}`}>
                  <ProductVisual
                    imageUrl={item.primaryImage}
                    alt={item.name}
                    illustrationKey={item.illustrationKey}
                  />
                </Link>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', minWidth: 0 }}>
                <Link to={`/products/${item.productId}`} className="product-title">
                  {item.name}
                </Link>
                <div className="product-meta">
                  {item.brand && <span>{item.brand}</span>}
                  {item.unit && (
                    <>
                      {item.brand && <span aria-hidden="true">·</span>}
                      <span>{item.unit}</span>
                    </>
                  )}
                </div>
                <span className="tabular" style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                  {formatINR(item.unitPrice)} each
                </span>
                {item.issue && (
                  <span style={{ color: 'var(--danger-ink)', fontSize: '0.84rem', fontWeight: 600 }}>
                    {item.issue}
                  </span>
                )}
              </div>

              <div className="cart-item-controls">
                <span className="product-price">{formatINR(item.lineTotal)}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div className="qty-stepper">
                    <button
                      type="button"
                      disabled={busyId === item.productId}
                      onClick={() => handleQtyChange(item, Math.max(0, item.quantity - 1))}
                      aria-label={`Decrease quantity for ${item.name}`}
                    >
                      <Minus size={14} />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      disabled={busyId === item.productId || !item.available || item.quantity >= item.stock}
                      onClick={() => handleQtyChange(item, item.quantity + 1)}
                      aria-label={`Increase quantity for ${item.name}`}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={busyId === item.productId}
                    onClick={() => handleRemove(item)}
                    aria-label={`Remove ${item.name}`}
                    style={{ color: 'var(--danger-ink)' }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="summary-card">
          <h3>Order Summary</h3>
          <div className="summary-row">
            <span>Subtotal</span>
            <span className="tabular">{formatINR(cart.subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Extra charges (shipping / tax)</span>
            <span className="tabular">₹0</span>
          </div>
          <div className="summary-row total">
            <span>Payable Total</span>
            <span className="tabular">{formatINR(cart.payableTotal)}</span>
          </div>
          <p className="field-hint">
            Totals are recalculated and verified on the backend before order placement. Payments are strictly simulated demo flows.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={handleCheckout}
            disabled={cart.badgeCount === 0 || cart.hasIssues}
          >
            {isCustomer ? 'Proceed to Checkout' : 'Sign in to Checkout'}
            <ArrowRight size={17} />
          </button>
        </aside>
      </div>
    </div>
  );
}
