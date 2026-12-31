import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, ShieldCheck, Info } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AddressForm } from '../components/AddressForm.jsx';
import { EmptyState } from '../components/UiStates.jsx';
import { formatINR } from '../utils/format.js';

function makeKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `ord-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const PAYMENT_OPTIONS = [
  { value: 'COD', title: 'Cash on Delivery (COD)', desc: 'Pay at delivery (simulated demo order, stock deducted immediately).' },
  { value: 'Simulated UPI', title: 'Simulated UPI (Demo)', desc: 'No real UPI ID or PIN needed. Strictly simulated payment outcome.' },
  { value: 'Simulated Card', title: 'Simulated Card Payment (Demo)', desc: 'No real card number or CVV needed. Strictly simulated payment outcome.' },
];

export default function CheckoutPage() {
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [simulatedOutcome, setSimulatedOutcome] = useState('success');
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

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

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

  async function handlePlaceOrder() {
    setError('');
    if (!selectedAddressId) {
      return setError('Please select or add a delivery address.');
    }
    if (cart.hasIssues || cart.badgeCount === 0) {
      return setError('Please resolve cart issues before placing your order.');
    }

    setPlacing(true);
    try {
      const res = await apiRequest('/api/v1/orders', {
        method: 'POST',
        idempotencyKey: idempotencyRef.current,
        body: {
          addressId: selectedAddressId,
          paymentMethod,
          simulatedOutcome: paymentMethod === 'COD' ? 'success' : simulatedOutcome,
        },
      });
      const order = res?.data?.order;
      idempotencyRef.current = makeKey();
      await refreshCart();

      if (order?.payment?.status === 'Failed') {
        showToast('Simulated payment failed. Order retained so you can retry.', 'error', 5000);
      } else {
        showToast(res?.message || 'Order placed successfully.', 'success');
      }
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Could not place order.');
    } finally {
      setPlacing(false);
    }
  }

  if (!loading && cart.items.length === 0) {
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

  return (
    <div className="container page-section">
      <div className="page-title-row">
        <div>
          <h1>Checkout</h1>
          <p>Demonstration checkout only — no real money or banking credentials are collected.</p>
        </div>
        <Link to="/cart" className="btn btn-secondary btn-sm">Back to Cart</Link>
      </div>

      <div className="notice notice-info" style={{ marginBottom: 'var(--space-5)' }}>
        <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>
          <strong>Simulated Payment — Demo Only:</strong> Choose Cash on Delivery, Simulated UPI, or Simulated Card. Totals are always recalculated on the server with ₹0 extra fees.
        </span>
      </div>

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
            <h2>2. Simulated Payment Method</h2>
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

            {paymentMethod !== 'COD' && (
              <div style={{ paddingTop: 'var(--space-3)', borderTop: '1px solid var(--border-subtle)' }}>
                <p style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  Simulated outcome (for demo testing)
                </p>
                <div className="choice-grid two">
                  <button
                    type="button"
                    className={`choice-card ${simulatedOutcome === 'success' ? 'selected' : ''}`}
                    onClick={() => setSimulatedOutcome('success')}
                  >
                    <strong>Simulate Success</strong>
                    <span className="field-hint">Marks order Paid and Confirmed.</span>
                  </button>
                  <button
                    type="button"
                    className={`choice-card ${simulatedOutcome === 'fail' ? 'selected' : ''}`}
                    onClick={() => setSimulatedOutcome('fail')}
                  >
                    <strong>Simulate Failure</strong>
                    <span className="field-hint">Retains order for payment retry with no stock deduction.</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="summary-card">
          <h3>Order Summary</h3>
          <div className="inline-list" style={{ maxHeight: '240px', overflowY: 'auto' }}>
            {cart.items.map((item) => (
              <div key={item.productId} className="summary-row" style={{ gap: '0.75rem' }}>
                <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.quantity} × {item.name}
                </span>
                <span className="tabular" style={{ fontWeight: 600 }}>{formatINR(item.lineTotal)}</span>
              </div>
            ))}
          </div>
          <div className="summary-row" style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
            <span>Subtotal</span>
            <span className="tabular">{formatINR(cart.subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping / Tax / Fees</span>
            <span className="tabular">₹0</span>
          </div>
          <div className="summary-row total">
            <span>Payable Total</span>
            <span className="tabular">{formatINR(cart.payableTotal)}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            disabled={placing || !selectedAddressId || cart.hasIssues}
            onClick={handlePlaceOrder}
          >
            <ShieldCheck size={18} />
            {placing ? 'Processing…' : paymentMethod === 'COD' ? 'Place Demo Order' : 'Complete Simulated Payment'}
          </button>
        </aside>
      </div>
    </div>
  );
}
