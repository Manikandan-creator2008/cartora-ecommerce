import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PackageOpen, ArrowRight } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { EmptyState, ErrorState, StatusBadge } from '../components/UiStates.jsx';
import { formatDate, formatINR } from '../utils/format.js';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/api/v1/orders?limit=25');
      setOrders(res?.data?.orders || []);
    } catch (err) {
      setError(err.message || 'Could not load your orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  return (
    <div className="container page-section">
      <div className="page-title-row">
        <div>
          <h1>My Orders</h1>
          <p>Track simulated demo orders, retry failed payments, or cancel eligible orders.</p>
        </div>
        <Link to="/shop" className="btn btn-secondary btn-sm">Shop Again</Link>
      </div>

      {loading ? (
        <div className="form-stack">
          <div className="skeleton" style={{ height: '108px', borderRadius: '18px' }} />
          <div className="skeleton" style={{ height: '108px', borderRadius: '18px' }} />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadOrders} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={PackageOpen}
          title="No orders yet"
          description="Once you place a simulated demo order, it will appear here with live status tracking."
          action={<Link to="/shop" className="btn btn-primary">Start Shopping</Link>}
        />
      ) : (
        <div className="inline-list">
          {orders.map((order) => {
            const isCodPending = order.status === 'Pending' && order.payment?.method === 'COD' && order.payment?.status === 'Pending';
            const canPayOnline = order.status === 'Pending' && order.payment?.method !== 'COD' && ['Pending', 'Failed'].includes(order.payment?.status);
            return (
              <div
                key={order.id}
                className="surface-card order-list-card"
              >
                <Link to={`/orders/${order.id}`} className="order-list-main">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <strong className="mono">{order.orderNumber}</strong>
                      <StatusBadge status={order.status} />
                      <StatusBadge status={order.payment?.status || 'Pending'} type="payment" />
                    </div>
                    <span className="field-hint">
                      Placed {formatDate(order.createdAt)} · {order.items?.reduce((s, i) => s + i.quantity, 0) || 0} item(s) ·{' '}
                      {isCodPending ? 'Cash on Delivery (Pay on Delivery)' : order.payment?.method}
                    </span>
                  </div>
                </Link>

                <div className="order-list-side">
                  <span className="product-price">{formatINR(order.payableTotal)}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {canPayOnline && (
                      <Link to={`/payment/${order.id}`} className="btn btn-primary btn-sm">
                        {order.payment?.status === 'Failed' ? 'Retry Payment' : 'Pay Now'}
                      </Link>
                    )}
                    <Link
                      to={`/orders/${order.id}`}
                      style={{ color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600, fontSize: '0.9rem' }}
                    >
                      View <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
