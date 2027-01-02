import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Truck,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorState, StatusBadge } from '../components/UiStates.jsx';
import { formatDateTime, formatINR } from '../utils/format.js';

const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,40}@[a-zA-Z]{2,30}$/;

const DEMO_CARD_PRESETS = [
  { id: 'visa', label: 'Demo Visa •••• 4242', network: 'Simulated Debit / Credit' },
  { id: 'mastercard', label: 'Demo Mastercard •••• 5100', network: 'Simulated Credit' },
  { id: 'rupay', label: 'Demo RuPay •••• 0009', network: 'Simulated Debit' },
];

export default function DemoPaymentPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshCart } = useCart();
  const { showToast } = useToast();

  const isBuyNow = searchParams.get('flow') === 'buy-now' || Boolean(location.state?.fromBuyNow);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [resultView, setResultView] = useState(null); // 'success' | 'fail' | null

  // Safe demo-only fields (never real PIN, CVV, OTP, password, or raw card numbers).
  const [demoUpiId, setDemoUpiId] = useState('demo@cartora');
  const [demoCardPreset, setDemoCardPreset] = useState(DEMO_CARD_PRESETS[0].id);
  const [demoCardholder, setDemoCardholder] = useState('Demo Customer');

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/api/v1/orders/${encodeURIComponent(id)}`);
      setOrder(res?.data?.order || null);
    } catch (err) {
      setError(err.message || 'Could not load order for payment.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function submitDemoPayment(outcome) {
    if (!order || busyAction) return;
    setActionError('');

    const isUpi = order.payment?.method === 'Simulated UPI';
    const trimmedUpi = demoUpiId.trim();

    if (isUpi && !UPI_REGEX.test(trimmedUpi)) {
      setActionError('Enter a valid sample UPI ID format (for example, demo@cartora). No real UPI ID is required.');
      return;
    }

    const selectedCard = DEMO_CARD_PRESETS.find((c) => c.id === demoCardPreset) || DEMO_CARD_PRESETS[0];

    setBusyAction(outcome);
    try {
      const body = {
        simulatedOutcome: outcome,
        preserveCart: isBuyNow,
        ...(isUpi
          ? { demoUpiId: trimmedUpi }
          : { demoCardLabel: selectedCard.label }),
      };

      const res = await apiRequest(`/api/v1/orders/${encodeURIComponent(order.id)}/retry-payment`, {
        method: 'POST',
        body,
      });
      const updated = res?.data?.order || order;
      setOrder(updated);

      if (outcome === 'success') {
        if (!isBuyNow) {
          await refreshCart();
        }
        setResultView('success');
        showToast('Demo payment confirmed! Your order is now confirmed.', 'success');
      } else {
        setResultView('fail');
        showToast('Simulated payment failed. Order remains unpaid and retryable.', 'error', 5000);
      }
    } catch (err) {
      setActionError(err.message || 'Could not complete simulated payment.');
      showToast(err.message || 'Could not complete simulated payment.', 'error');
    } finally {
      setBusyAction('');
    }
  }

  function handlePayLater() {
    showToast('Payment left pending. You can complete it anytime from My Orders.', 'info');
    navigate(`/orders/${encodeURIComponent(order.id)}`);
  }

  if (loading) {
    return (
      <div className="container page-section">
        <div className="demo-pay-shell">
          <div className="skeleton" style={{ height: '380px', borderRadius: '20px' }} />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container page-section">
        <ErrorState title="Order unavailable" message={error || 'Order not found.'} onRetry={loadOrder} />
        <div style={{ marginTop: '1rem', textAlign: 'center' }}>
          <Link to="/orders" className="btn btn-secondary">
            <ArrowLeft size={16} /> Back to My Orders
          </Link>
        </div>
      </div>
    );
  }

  const method = order.payment?.method || 'COD';
  const paymentStatus = order.payment?.status || 'Pending';
  const isCod = method === 'COD';
  const isUpi = method === 'Simulated UPI';
  const isEligible = order.status === 'Pending' && !isCod && ['Pending', 'Failed'].includes(paymentStatus);

  // Result view: Payment Successful
  if (resultView === 'success' || (!isCod && paymentStatus === 'Paid' && resultView !== 'fail')) {
    return (
      <div className="container page-section">
        <div className="demo-pay-shell">
          <div className="demo-pay-banner" role="note">
            <ShieldCheck size={16} style={{ flexShrink: 0 }} />
            <span><strong>DEMO PAYMENT</strong> — Simulated confirmation only. No real money was charged.</span>
          </div>

          <section className="panel-card demo-pay-result success">
            <div className="demo-pay-result-icon success">
              <CheckCircle2 size={36} />
            </div>
            <h1>Payment Successful</h1>
            <p className="field-hint" style={{ maxWidth: '46ch', margin: '0 auto', fontSize: '0.96rem' }}>
              Your simulated {isUpi ? 'UPI' : 'card'} payment is confirmed and your order has moved to <strong>Confirmed</strong> status.
            </p>

            <div className="demo-pay-receipt">
              <div className="summary-row">
                <span>Order Number</span>
                <strong className="mono">{order.orderNumber}</strong>
              </div>
              <div className="summary-row">
                <span>Amount Paid (Demo)</span>
                <strong className="tabular">{formatINR(order.payableTotal)}</strong>
              </div>
              <div className="summary-row">
                <span>Method</span>
                <span>{isUpi ? 'UPI (Demo)' : 'Credit / Debit Card (Demo)'}</span>
              </div>
              {order.payment?.referenceId && (
                <div className="summary-row">
                  <span>Demo Reference</span>
                  <span className="mono">{order.payment.referenceId}</span>
                </div>
              )}
              {order.payment?.paidAt && (
                <div className="summary-row">
                  <span>Confirmed At</span>
                  <span>{formatDateTime(order.payment.paidAt)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>Order Status</span>
                <StatusBadge status={order.status} />
              </div>
            </div>

            <div className="demo-pay-result-actions">
              <Link to={`/orders/${order.id}`} className="btn btn-primary btn-lg">
                Track Order
              </Link>
              <Link to="/orders" className="btn btn-secondary btn-lg">
                My Orders
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // Result view: Payment Failed (retryable on same order)
  if (resultView === 'fail') {
    return (
      <div className="container page-section">
        <div className="demo-pay-shell">
          <div className="demo-pay-banner warn" role="note">
            <AlertTriangle size={16} style={{ flexShrink: 0 }} />
            <span><strong>DEMO PAYMENT</strong> — Simulated failure state. No real transaction occurred.</span>
          </div>

          <section className="panel-card demo-pay-result fail">
            <div className="demo-pay-result-icon fail">
              <XCircle size={36} />
            </div>
            <h1>Payment Failed</h1>
            <p className="field-hint" style={{ maxWidth: '48ch', margin: '0 auto', fontSize: '0.96rem' }}>
              {order.payment?.lastFailureReason || 'The simulated payment was declined.'}{' '}
              No money was charged and no stock was deducted. You can retry safely using this same order.
            </p>

            <div className="demo-pay-receipt">
              <div className="summary-row">
                <span>Order Number</span>
                <strong className="mono">{order.orderNumber}</strong>
              </div>
              <div className="summary-row">
                <span>Payable Amount</span>
                <strong className="tabular">{formatINR(order.payableTotal)}</strong>
              </div>
              <div className="summary-row">
                <span>Payment Status</span>
                <StatusBadge status={order.payment?.status || 'Failed'} type="payment" />
              </div>
              {order.payment?.referenceId && (
                <div className="summary-row">
                  <span>Attempt Reference</span>
                  <span className="mono">{order.payment.referenceId}</span>
                </div>
              )}
              <div className="summary-row">
                <span>Attempts</span>
                <span className="tabular">{order.payment?.attempts ?? 1}</span>
              </div>
            </div>

            <div className="demo-pay-result-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => {
                  setActionError('');
                  setResultView(null);
                }}
              >
                <RefreshCw size={17} /> Retry Demo Payment
              </button>
              <Link to={`/orders/${order.id}`} className="btn btn-secondary btn-lg">
                View Order / Pay Later
              </Link>
              <Link to="/orders" className="btn btn-ghost">
                My Orders
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // COD Guard — never display online payment UI
  if (isCod) {
    return (
      <div className="container page-section">
        <div className="demo-pay-shell">
          <section className="panel-card demo-pay-result">
            <div className="demo-pay-result-icon neutral">
              <Truck size={34} />
            </div>
            <h1>Pay on Delivery</h1>
            <p className="field-hint" style={{ maxWidth: '46ch', margin: '0 auto', fontSize: '0.96rem' }}>
              Order <strong className="mono">{order.orderNumber}</strong> uses <strong>Cash on Delivery (COD)</strong>.
              No online payment is required — payment status stays <strong>PAY ON DELIVERY / PENDING</strong> until delivery.
            </p>
            <div className="demo-pay-result-actions">
              <Link to={`/orders/${order.id}`} className="btn btn-primary btn-lg">Track Order</Link>
              <Link to="/orders" className="btn btn-secondary btn-lg">My Orders</Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // Non-eligible orders (e.g., Cancelled / Refunded / already progressed)
  if (!isEligible) {
    return (
      <div className="container page-section">
        <div className="demo-pay-shell">
          <section className="panel-card demo-pay-result">
            <div className="demo-pay-result-icon neutral">
              <Clock size={34} />
            </div>
            <h1>Payment Unavailable</h1>
            <p className="field-hint" style={{ maxWidth: '46ch', margin: '0 auto', fontSize: '0.96rem' }}>
              Order <strong className="mono">{order.orderNumber}</strong> is currently <strong>{order.status}</strong>{' '}
              with payment status <strong>{paymentStatus}</strong>, so it cannot be paid again.
            </p>
            <div className="demo-pay-result-actions">
              <Link to={`/orders/${order.id}`} className="btn btn-primary btn-lg">View Order Details</Link>
              <Link to="/orders" className="btn btn-secondary btn-lg">My Orders</Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div className="breadcrumb">
        <Link to={`/orders/${order.id}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <ArrowLeft size={14} /> Order {order.orderNumber}
        </Link>
        <span>/</span>
        <span>Demo Payment</span>
      </div>

      <div className="demo-pay-shell">
        <div className="demo-pay-banner" role="note">
          <ShieldCheck size={17} style={{ flexShrink: 0 }} />
          <span>
            <strong>DEMO PAYMENT INTERFACE — NO REAL TRANSACTION:</strong>{' '}
            This step simulates {isUpi ? 'UPI' : 'Card'} checkout without charging real money or collecting banking credentials.
          </span>
        </div>

        <div className="demo-pay-grid">
          <section className="panel-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                {isUpi ? <Smartphone size={22} color="var(--accent)" /> : <CreditCard size={22} color="var(--accent)" />}
                <h1 style={{ fontSize: '1.35rem' }}>
                  {isUpi ? 'UPI Demo Payment' : 'Card Demo Payment'}
                </h1>
              </div>
              <StatusBadge status={paymentStatus} type="payment" />
            </div>

            {paymentStatus === 'Failed' && (
              <div className="notice notice-warning">
                <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>
                  Previous attempt failed. You are retrying payment for the <strong>same order ({order.orderNumber})</strong> — no duplicate order will be created.
                </span>
              </div>
            )}

            {actionError && (
              <div className="notice notice-danger" role="alert">
                {actionError}
              </div>
            )}

            {isUpi ? (
              <div className="form-stack">
                <div className="form-field">
                  <label htmlFor="demo-upi-id">Sample / Demo UPI ID</label>
                  <input
                    id="demo-upi-id"
                    type="text"
                    className="input mono"
                    value={demoUpiId}
                    onChange={(e) => setDemoUpiId(e.target.value)}
                    placeholder="demo@cartora"
                    autoComplete="off"
                    maxLength={72}
                  />
                  <span className="field-hint">
                    Use any sample format such as <code>demo@cartora</code> or <code>buyer@upi</code>. No UPI PIN is asked or collected.
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {['demo@cartora', 'shopper@okaxis', 'test@upi'].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      className={`btn btn-sm ${demoUpiId === sample ? 'btn-soft' : 'btn-secondary'}`}
                      onClick={() => setDemoUpiId(sample)}
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="form-stack">
                <div className="notice notice-info">
                  <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    For your safety, this demo does <strong>not</strong> ask for or accept a real card number, expiry date, CVV, PIN, OTP, or banking password.
                  </span>
                </div>

                <div className="form-field">
                  <label htmlFor="demo-cardholder">Demo Cardholder Label</label>
                  <input
                    id="demo-cardholder"
                    type="text"
                    className="input"
                    value={demoCardholder}
                    onChange={(e) => setDemoCardholder(e.target.value)}
                    placeholder="Demo Customer"
                    autoComplete="off"
                    maxLength={48}
                  />
                </div>

                <div className="form-field">
                  <label>Select Sample Demo Card</label>
                  <div className="choice-grid">
                    {DEMO_CARD_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className={`choice-card ${demoCardPreset === preset.id ? 'selected' : ''}`}
                        onClick={() => setDemoCardPreset(preset.id)}
                      >
                        <strong className="mono">{preset.label}</strong>
                        <span className="field-hint">{preset.network}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="demo-pay-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                disabled={Boolean(busyAction)}
                onClick={() => submitDemoPayment('success')}
              >
                <CheckCircle2 size={18} />
                {busyAction === 'success' ? 'Confirming…' : 'Confirm Demo Payment'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                disabled={Boolean(busyAction)}
                onClick={() => submitDemoPayment('fail')}
              >
                <XCircle size={17} />
                {busyAction === 'fail' ? 'Simulating…' : 'Simulate Failure'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={Boolean(busyAction)}
                onClick={handlePayLater}
              >
                Pay Later
              </button>
            </div>
          </section>

          <aside className="summary-card">
            <h3>Payment Summary</h3>
            <div className="summary-row">
              <span>Order Number</span>
              <span className="mono" style={{ fontWeight: 700 }}>{order.orderNumber}</span>
            </div>
            <div className="summary-row">
              <span>Items</span>
              <span className="tabular">{order.items?.reduce((s, i) => s + i.quantity, 0) || 0}</span>
            </div>
            <div className="summary-row">
              <span>Method</span>
              <span>{isUpi ? 'UPI (Demo)' : 'Card (Demo)'}</span>
            </div>
            <div className="summary-row">
              <span>Fees & Tax</span>
              <span className="tabular">₹0</span>
            </div>
            <div className="summary-row total">
              <span>Amount Due</span>
              <span className="tabular">{formatINR(order.payableTotal)}</span>
            </div>
            <p className="field-hint">
              Stock is only deducted once you confirm demo payment. Choosing Pay Later keeps this order safely in Pending status.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
