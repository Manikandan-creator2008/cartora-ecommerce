import React from 'react';
import { AlertCircle, PackageOpen, RefreshCw, Check } from 'lucide-react';
import { getOrderStatusTone, getPaymentStatusTone, ORDER_STATUS_SEQUENCE } from '../utils/format.js';

export function StatusBadge({ status, type = 'order' }) {
  const tone =
    type === 'payment'
      ? getPaymentStatusTone(status)
      : type === 'stock'
      ? status === 'Out of Stock'
        ? 'danger'
        : String(status).startsWith('Low Stock')
        ? 'warning'
        : 'success'
      : getOrderStatusTone(status);

  return <span className={`status-label status-${tone}`}>{status}</span>;
}

export function EmptyState({ icon: Icon = PackageOpen, title, description, action }) {
  return (
    <div className="surface-card state-panel">
      <div className="state-icon">
        <Icon size={26} />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div className="surface-card state-panel" role="alert">
      <div className="state-icon" style={{ background: 'var(--danger-bg)', color: 'var(--danger-ink)' }}>
        <AlertCircle size={26} />
      </div>
      <h3>{title}</h3>
      <p>{message || 'We could not load this content right now.'}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          <RefreshCw size={16} />
          Try again
        </button>
      )}
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="product-card" style={{ padding: '1rem', gap: '0.75rem' }}>
          <div className="skeleton" style={{ aspectRatio: '4 / 3', width: '100%' }} />
          <div className="skeleton" style={{ height: '14px', width: '55%' }} />
          <div className="skeleton" style={{ height: '20px', width: '85%' }} />
          <div className="skeleton" style={{ height: '38px', width: '100%', marginTop: '0.5rem' }} />
        </div>
      ))}
    </div>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', confirmTone = 'danger', loading = false, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div className="modal-panel">
        <h3 id="confirm-modal-title">{title}</h3>
        <p style={{ color: 'var(--text-secondary)' }}>{message}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${confirmTone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function OrderTimeline({ status }) {
  if (status === 'Cancelled') {
    return (
      <div className="notice notice-danger">
        <AlertCircle size={18} />
        <span>
          <strong>Order Cancelled.</strong> This order is closed and will not progress further. Eligible stock has been restored automatically.
        </span>
      </div>
    );
  }

  const currentIdx = ORDER_STATUS_SEQUENCE.indexOf(status);

  return (
    <div className="timeline" aria-label="Order status timeline">
      {ORDER_STATUS_SEQUENCE.map((step, idx) => {
        const isCurrent = idx === currentIdx;
        const isReached = currentIdx >= 0 && idx < currentIdx;
        return (
          <div
            key={step}
            className={`timeline-step ${isCurrent ? 'current' : isReached ? 'reached' : ''}`}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.25rem' }}>
              <span className="mono" style={{ fontSize: '0.72rem', opacity: 0.85 }}>
                {String(idx + 1).padStart(2, '0')}
              </span>
              {(isReached || isCurrent) && <Check size={14} />}
            </div>
            <span>{step}</span>
          </div>
        );
      })}
    </div>
  );
}
