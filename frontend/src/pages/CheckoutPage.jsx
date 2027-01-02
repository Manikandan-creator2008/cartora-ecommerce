import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, ShieldCheck, Info } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AddressForm } from '../components/AddressForm.jsx';
import { ProductVisual } from '../components/ProductVisual.jsx';
import { EmptyState, ErrorState } from '../components/UiStates.jsx';
import { formatINR } from '../utils/format.js';

function makeKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `ord-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const PAYMENT_OPTIONS = [
  {
    value: 'Simulated UPI',
    title: 'UPI (Demo)',
    desc: 'Redirect to a safe simulated UPI demo screen after placing your order. No UPI PIN required.',
  },
  {
    value: 'Simulated Card',
    title: 'Credit / Debit Card (Demo)',
    desc: 'Redirect to a safe simulated card demo screen after placing your order. No CVV or real card required.',
  },
  {
    value: 'COD',
    title: 'Cash on Delivery (COD)',
    desc: 'Pay on delivery. Order remains Pay on Delivery / Pending with no online payment screen.',
  },
];

export default function CheckoutPage() {
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isBuyNow = searchParams.get('mode') === 'buy-now';
  const buyNowProductId = isBuyNow ? (searchParams.get('productId') || '').trim() : '';
  const rawQty = Number.parseInt(searchParams.get('qty') || '1', 10);
  const buyNowQty = Number.isFinite(rawQty) && rawQty > 0 ? Math.min(99, rawQty) : 1;

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Simulated UPI');
  const [buyNowProduct, setBuyNowProduct] = useState(null);
  const [buyNowError, setBuyNowError] = useState('');
  const [buyNowLoading, setBuyNowLoading] = useState(isBuyNow);
  const [loading, setLoading] = useState(true);
  const [savingAddr, setSavingAddr] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const idempotencyRef = useRef(makeKey());

  const loadAddresses = useCallback(async () => {
    try {
      const res = await apiRequest('/api/v1/addresses');
      const list = res?.data?.addresses || [];
      setAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) setSelectedAddressId((prev) => prev || def.id);
      setShowNewAddress(list.length === 0);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBuyNowProduct = useCallback(async () => {
    if (!isBuyNow) return;
    if (!buyNowProductId) {
      setBuyNowError('No product was selected for Buy Now.');
      setBuyNowLoading(false);
      return;
    }
    setBuyNowLoading(true);
    setBuyNowError('');
    try {
      const res = await apiRequest(`/api/v1/products/${encodeURIComponent(buyNowProductId)}`);
      const prod = res?.data?.product || null;
      if (!prod) {
        setBuyNowError('Selected product could not be found.');
      } else {
        setBuyNowProduct(prod);
      }
    } catch (err) {
      setBuyNowError(err.message || 'Could not load selected product for Buy Now.');
    } finally {
      setBuyNowLoading(false);
    }
  }, [isBuyNow, buyNowProductId]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  useEffect(() => {
    loadBuyNowProduct();
  }, [loadBuyNowProduct]);

  async function handleAddAddress(payload) {
    setSavingAddr(true);
    try {
      const res = await apiRequest('/api/v1/addresses', { method: 'POST', body: payload });
      const list = res?.data?.addresses || [];
      setAddresses(list);
      const newest = list[list.length - 1];
      if (newest) setSelectedAddressId(newest.id);
      setShowNewAddress(false);
      showToast('Delivery address saved.', 'success');
    } finally {
      setSavingAddr(false);
    }
  }

  const effectiveBuyNowQty = buyNowProduct
    ? Math.max(1, Math.min(buyNowQty, Number(buyNowProduct.stock) || 1))
    : buyNowQty;
  const buyNowOutOfStock = Boolean(isBuyNow && buyNowProduct && (buyNowProduct.stock <= 0 || buyNowQty > buyNowProduct.stock));
  const summaryItems = isBuyNow && buyNowProduct
    ? [
        {
          productId: buyNowProduct.id,
          name: buyNowProduct.name,
          quantity: effectiveBuyNowQty,
          unitPrice: buyNowProduct.price,
          lineTotal: Number((buyNowProduct.price * effectiveBuyNowQty).toFixed(2)),
          imageUrl: buyNowProduct.primaryImage || buyNowProduct.images?.[0]?.url || '',
          illustrationKey: buyNowProduct.illustrationKey || 'book_web',
        },
      ]
    : cart.items;
  const summarySubtotal = isBuyNow && buyNowProduct
    ? Number((buyNowProduct.price * effectiveBuyNowQty).toFixed(2))
    : cart.subtotal;
  const summaryTotal = isBuyNow && buyNowProduct ? summarySubtotal : cart.payableTotal;

  async function handlePlaceOrder() {
    setError('');
    if (!selectedAddressId) {
      return setError('Please select or add a delivery address.');
    }
    if (isBuyNow) {
      if (!buyNowProduct || buyNowProduct.stock <= 0) {
        return setError('This product is currently out of stock.');
      }
      if (buyNowQty > buyNowProduct.stock) {
        return setError(`Only ${buyNowProduct.stock} unit(s) available for ${buyNowProduct.name}.`);
      }
    } else if (cart.hasIssues || cart.badgeCount === 0) {
      return setError('Please resolve cart issues before placing your order.');
    }

    setPlacing(true);
    try {
      const payload = {
        addressId: selectedAddressId,
        paymentMethod,
        simulatedOutcome: paymentMethod === 'COD' ? 'success' : 'pending',
        ...(isBuyNow ? { buyNowItem: { productId: buyNowProduct.id, quantity: buyNowQty } } : {}),
      };
      const res = await apiRequest('/api/v1/orders', {
        method: 'POST',
        idempotencyKey: idempotencyRef.current,
        body: payload,
      });
      const order = res?.data?.order;
      idempotencyRef.current = makeKey();

      if (paymentMethod === 'COD') {
        if (!isBuyNow) {
          await refreshCart();
        }
        showToast('Order placed with Cash on Delivery (Pay on Delivery / Pending).', 'success');
        navigate(`/orders/${order.id}`, { replace: true });
      } else {
        showToast('Order created. Complete the simulated demo payment.', 'info');
        navigate(`/payment/${order.id}${isBuyNow ? '?flow=buy-now' : ''}`, {
          replace: true,
          state: { fromBuyNow: isBuyNow },
        });
      }
    } catch (err) {
      setError(err.message || 'Could not place order.');
    } finally {
      setPlacing(false);
    }
  }

  if (isBuyNow && buyNowLoading) {
    return (
      <div className="container page-section">
        <div className="skeleton" style={{ height: '320px', borderRadius: '18px' }} />
      </div>
    );
  }

  if (isBuyNow && (buyNowError || !buyNowProduct)) {
    return (
      <div className="container page-section">
        <ErrorState
          title="Buy Now item unavailable"
          message={buyNowError || 'The selected product could not be loaded for checkout.'}
          onRetry={loadBuyNowProduct}
        />
        <div style={{ marginTop: '1rem', textAlign: 'center' }}>
          <Link to="/shop" className="btn btn-secondary">Browse Products</Link>
        </div>
      </div>
    );
  }

  if (!isBuyNow && !loading && cart.items.length === 0) {
    return (
      <div className="container page-section">
        <EmptyState
          title="Your cart is empty"
          description="Add products to your cart before proceeding to checkout."
          action={<Link to="/shop" className="btn btn-primary">Browse Products</Link>}
        />
      </div>
    );
  }

  const checkoutDisabled = placing
    || !selectedAddressId
    || (isBuyNow ? buyNowOutOfStock : cart.hasIssues);

  return (
    <div className="container page-section">
      <div className="page-title-row">
        <div>
          <h1>{isBuyNow ? 'Buy Now Checkout' : 'Checkout'}</h1>
          <p>
            {isBuyNow
              ? 'Direct checkout for this item only — your existing shopping cart stays untouched.'
              : 'Demonstration checkout only — no real money or banking credentials are collected.'}
          </p>
        </div>
        <Link to={isBuyNow ? `/products/${buyNowProduct.id}` : '/cart'} className="btn btn-secondary btn-sm">
          {isBuyNow ? 'Back to Product' : 'Back to Cart'}
        </Link>
      </div>

      <div className="notice notice-info" style={{ marginBottom: 'var(--space-5)' }}>
        <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>
          <strong>Demo Payment Flow:</strong> Choose UPI or Card to continue to the dedicated simulated payment screen, or Cash on Delivery to keep payment as Pay on Delivery. Totals are always calculated on the server with ₹0 extra fees.
        </span>
      </div>

      {isBuyNow && buyNowOutOfStock && (
        <div className="notice notice-warning" style={{ marginBottom: 'var(--space-5)' }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            {buyNowProduct.stock <= 0
              ? `${buyNowProduct.name} is currently out of stock.`
              : `Only ${buyNowProduct.stock} unit(s) of ${buyNowProduct.name} are available. Return to the product page to adjust quantity.`}
          </span>
        </div>
      )}

      {error && <div className="notice notice-danger" style={{ marginBottom: 'var(--space-5)' }} role="alert">{error}</div>}

      <div className="split-layout">
        <div className="form-stack">
          <section className="panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2>1. Delivery Address</h2>
              {addresses.length < 5 && !showNewAddress && (
                <button type="button" className="btn btn-soft btn-sm" onClick={() => setShowNewAddress(true)}>
                  <Plus size={15} /> Add Address
                </button>
              )}
            </div>

            {addresses.length > 0 && (
              <div className="choice-grid">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    className={`choice-card ${selectedAddressId === addr.id ? 'selected' : ''}`}
                    onClick={() => setSelectedAddressId(addr.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <strong>{addr.recipientName}</strong>
                      <span className="field-hint" style={{ fontWeight: 600 }}>
                        {addr.label}{addr.isDefault ? ' · Default' : ''}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state} — {addr.pinCode}
                    </span>
                    <span className="field-hint mono">+91 {addr.mobile}</span>
                  </button>
                ))}
              </div>
            )}

            {showNewAddress && (
              <div style={{ paddingTop: 'var(--space-3)', borderTop: addresses.length > 0 ? '1px solid var(--border-subtle)' : 0 }}>
                <AddressForm
                  onSubmit={handleAddAddress}
                  onCancel={addresses.length > 0 ? () => setShowNewAddress(false) : undefined}
                  submitLabel="Save & Select Address"
                  busy={savingAddr}
                />
              </div>
            )}
          </section>

          <section className="panel-card">
            <h2>2. Payment Method</h2>
            <div className="choice-grid">
              {PAYMENT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`choice-card ${paymentMethod === opt.value ? 'selected' : ''}`}
                  onClick={() => setPaymentMethod(opt.value)}
                >
                  <strong>{opt.title}</strong>
                  <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{opt.desc}</span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className="summary-card">
          <h3>{isBuyNow ? 'Buy Now Summary' : 'Order Summary'}</h3>

          {isBuyNow && buyNowProduct ? (
            <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr auto', gap: '0.75rem', alignItems: 'center' }}>
              <div style={{ aspectRatio: '4 / 3', borderRadius: '8px', overflow: 'hidden', background: 'var(--bg-subtle)' }}>
                <ProductVisual
                  imageUrl={summaryItems[0].imageUrl}
                  alt={buyNowProduct.name}
                  illustrationKey={summaryItems[0].illustrationKey}
                />
              </div>
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: '0.92rem' }}>{buyNowProduct.name}</strong>
                <span className="field-hint">
                  {buyNowQty} × {formatINR(buyNowProduct.price)}
                </span>
              </div>
              <span className="tabular" style={{ fontWeight: 700 }}>{formatINR(summaryItems[0].lineTotal)}</span>
            </div>
          ) : (
            <div className="inline-list" style={{ maxHeight: '240px', overflowY: 'auto' }}>
              {summaryItems.map((item) => (
                <div key={item.productId} className="summary-row" style={{ gap: '0.75rem' }}>
                  <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.quantity} × {item.name}
                  </span>
                  <span className="tabular" style={{ fontWeight: 600 }}>{formatINR(item.lineTotal)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="summary-row" style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
            <span>Subtotal</span>
            <span className="tabular">{formatINR(summarySubtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping / Tax / Fees</span>
            <span className="tabular">₹0</span>
          </div>
          <div className="summary-row total">
            <span>Payable Total</span>
            <span className="tabular">{formatINR(summaryTotal)}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            disabled={checkoutDisabled}
            onClick={handlePlaceOrder}
          >
            <ShieldCheck size={18} />
            {placing ? 'Placing Order…' : paymentMethod === 'COD' ? 'Place Order (COD)' : 'Place Order & Pay (Demo)'}
          </button>
          {isBuyNow && (
            <span className="field-hint" style={{ textAlign: 'center' }}>
              Your existing shopping cart will not be modified.
            </span>
          )}
        </aside>
      </div>
    </div>
  );
}
