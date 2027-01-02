import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, CreditCard, Truck } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ProductVisual } from '../components/ProductVisual.jsx';
import { ConfirmModal, ErrorState, OrderTimeline, StatusBadge } from '../components/UiStates.jsx';
import { CUSTOMER_CANCELLABLE_STATUSES, formatDateTime, formatINR } from '../utils/format.js';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/api/v1/orders/${encodeURIComponent(id)}`);
      setOrder(res?.data?.order || null);
    } catch (err) {
      setError(err.message || 'Could not load order details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handleCancel() {
    setBusy(true);
    try {
      const res = await apiRequest(`/api/v1/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST' });
      setOrder(res?.data?.order || order);
      setCancelOpen(false);
      showToast(res?.message || 'Order cancelled.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not cancel order.', 'error');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="container page-section">
        <div className="skeleton" style={{ height: '240px', borderRadius: '18px' }} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container page-section">
        <ErrorState message={error || 'Order not found.'} onRetry={loadOrder} />
      </div>
    );
  }

  const isCodPending = order.status === 'Pending' && order.payment?.method === 'COD' && order.payment?.status === 'Pending';
  const canPayOnline = order.status === 'Pending' && order.payment?.method !== 'COD' && ['Pending', 'Failed'].includes(order.payment?.status);
  const canCancel = CUSTOMER_CANCELLABLE_STATUSES.includes(order.status);

  return (
    <div className="container page-section">
      <div className="breadcrumb">
        <Link to="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <ArrowLeft size={14} /> My Orders
        </Link>
        <span>/</span>
        <span className="mono">{order.orderNumber}</span>
      </div>

      <div className="page-title-row">
        <div>
          <h1 className="mono" style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)' }}>
            Order {order.orderNumber}
          </h1>
          <p>Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <StatusBadge status={order.status} />
          <StatusBadge status={order.payment?.status || 'Pending'} type="payment" />
        </div>
      </div>

      {isCodPending && (
        <div className="notice notice-info" style={{ marginBottom: 'var(--space-5)' }}>
          <Truck size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            <strong>PAY ON DELIVERY / PENDING:</strong> Cash on Delivery is selected for this order. No online payment is needed.
          </span>
        </div>
      )}

      {canPayOnline && (
        <div className="notice notice-warning" style={{ marginBottom: 'var(--space-5)', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              {order.payment?.status === 'Failed' ? (
                <>
                  <strong>Simulated payment failed.</strong> No stock was deducted. Complete payment on this same order without creating a duplicate.
                </>
              ) : (
                <>
                  <strong>Payment pending.</strong> Complete your simulated {order.payment?.method === 'Simulated UPI' ? 'UPI' : 'card'} payment to confirm this order.
                </>
              )}
            </span>
          </div>
          <Link to={`/payment/${order.id}`} className="btn btn-primary btn-sm">
            <CreditCard size={15} /> {order.payment?.status === 'Failed' ? 'Retry Payment' : 'Pay Now'}
          </Link>
        </div>
      )}

      <div className="panel-card" style={{ marginBottom: 'var(--space-6)' }}>
        <h2>Order Progress</h2>
        <OrderTimeline status={order.status} />
      </div>

      <div className="split-layout">
        <div className="form-stack">
          <div className="panel-card">
            <h2>Items (Historical Snapshot)</h2>
            <div className="inline-list">
              {(order.items || []).map((item, idx) => (
                <div
                  key={`${item.product || idx}`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '72px 1fr auto',
                    gap: '1rem',
                    alignItems: 'center',
                    paddingBottom: idx < order.items.length - 1 ? '0.85rem' : 0,
                    borderBottom: idx < order.items.length - 1 ? '1px solid var(--border-subtle)' : 0,
                  }}
                >
                  <div style={{ aspectRatio: '4 / 3', borderRadius: '8px', overflow: 'hidden', background: 'var(--bg-subtle)' }}>
                    <ProductVisual imageUrl={item.imageUrl} alt={item.name} illustrationKey={item.illustrationKey} />
                  </div>
                  <div>
                    <strong style={{ display: 'block' }}>{item.name}</strong>
                    <span className="field-hint">
                      {item.brand ? `${item.brand} · ` : ''}{item.unit} · {item.quantity} × {formatINR(item.unitPrice)}
                    </span>
                  </div>
                  <span className="tabular" style={{ fontWeight: 700 }}>{formatINR(item.lineTotal)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-card">
            <h2>Delivery Address</h2>
            <p style={{ fontWeight: 700 }}>
              {order.deliveryAddress?.recipientName} ({order.deliveryAddress?.label})
            </p>
            <p style={{ color: 'var(--text-secondary)' }}>
              {order.deliveryAddress?.line1}
              {order.deliveryAddress?.line2 ? `, ${order.deliveryAddress.line2}` : ''}
              <br />
              {order.deliveryAddress?.city}, {order.deliveryAddress?.state} — {order.deliveryAddress?.pinCode}
            </p>
            <p className="field-hint mono">+91 {order.deliveryAddress?.mobile}</p>
          </div>
        </div>

        <aside className="summary-card">
          <h3>Payment & Totals</h3>
          <div className="summary-row">
            <span>Method</span>
            <span>{order.payment?.method}</span>
          </div>
          <div className="summary-row">
            <span>Payment Status</span>
            {isCodPending ? (
              <span style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--warning-ink)' }}>
                PAY ON DELIVERY / PENDING
              </span>
            ) : (
              <StatusBadge status={order.payment?.status || 'Pending'} type="payment" />
            )}
          </div>
          {order.payment?.referenceId && (
            <div className="summary-row">
              <span>Demo Reference</span>
              <span className="mono" style={{ fontSize: '0.82rem' }}>{order.payment.referenceId}</span>
            </div>
          )}
          {order.payment?.status === 'Refunded' && (
            <p className="field-hint" style={{ color: 'var(--refund-ink)' }}>
              Simulated refund recorded for demonstration only. No actual money transfer occurs.
            </p>
          )}
          <div className="summary-row" style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
            <span>Subtotal</span>
            <span className="tabular">{formatINR(order.subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Extra Charges</span>
            <span className="tabular">₹0</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <span className="tabular">{formatINR(order.payableTotal)}</span>
          </div>
          {canCancel && (
            <button type="button" className="btn btn-danger btn-block" onClick={() => setCancelOpen(true)}>
              Cancel Order
            </button>
          )}
        </aside>
      </div>

      <ConfirmModal
        open={cancelOpen}
        title="Cancel this order?"
        message="Eligible deducted stock will be restored automatically. Paid simulated orders will be marked Refunded (demo only)."
        confirmLabel="Yes, Cancel Order"
        loading={busy}
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
