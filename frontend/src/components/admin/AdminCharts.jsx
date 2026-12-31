import React from 'react';
import { Package } from 'lucide-react';
import { ProductVisual } from '../ProductVisual.jsx';
import { formatINR, ORDER_STATUS_SEQUENCE } from '../../utils/format.js';

export function PaymentMethodChart({ breakdown = [], isDemo = false }) {
  const maxAmount = Math.max(...breakdown.map((b) => Number(b.amount) || 0), 1);
  const totalCount = breakdown.reduce((sum, b) => sum + (Number(b.count) || 0), 0);

  return (
    <div className="panel-card admin-chart-card">
      <div className="admin-panel-head">
        <div>
          <h3>{isDemo ? 'Payment Method Breakdown (Demo)' : 'Payment Method Breakdown'}</h3>
          <p className="field-hint">Order volume by simulated payment method.</p>
        </div>
        <span className="status-label status-info">{totalCount} orders</span>
      </div>
      {totalCount === 0 ? (
        <p className="field-hint admin-chart-empty">No payment data available yet.</p>
      ) : (
        <div className="admin-bar-list">
          {breakdown.map((item) => {
            const pct = item.amount > 0 ? Math.max(6, Math.round(((Number(item.amount) || 0) / maxAmount) * 100)) : 0;
            const colorClass =
              item.method === 'Simulated UPI'
                ? 'bar-primary'
                : item.method === 'Simulated Card'
                ? 'bar-orchid'
                : 'bar-slate';
            return (
              <div key={item.method} className="admin-bar-row">
                <div className="admin-bar-meta">
                  <span className="admin-bar-label">{item.method}</span>
                  <span className="tabular admin-bar-value">
                    {formatINR(item.amount)} · {item.count} {item.count === 1 ? 'order' : 'orders'}
                  </span>
                </div>
                <div className="admin-bar-track" aria-hidden="true">
                  <div className={`admin-bar-fill ${colorClass}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function OrderStatusChart({ breakdown = {}, isDemo = false }) {
  const statuses = [...ORDER_STATUS_SEQUENCE, 'Cancelled'];
  const total = statuses.reduce((sum, s) => sum + (Number(breakdown[s]) || 0), 0);
  const maxVal = Math.max(...statuses.map((s) => Number(breakdown[s]) || 0), 1);

  return (
    <div className="panel-card admin-chart-card">
      <div className="admin-panel-head">
        <div>
          <h3>{isDemo ? 'Order Activity Overview (Demo)' : 'Order Activity Overview'}</h3>
          <p className="field-hint">Distribution across the 8 canonical Cartora order states.</p>
        </div>
        <span className="status-label status-info">{total} total</span>
      </div>
      {total === 0 ? (
        <p className="field-hint admin-chart-empty">No order status activity recorded yet.</p>
      ) : (
        <div className="admin-status-grid">
          {statuses.map((status) => {
            const count = Number(breakdown[status]) || 0;
            const pct = count > 0 ? Math.max(10, Math.round((count / maxVal) * 100)) : 0;
            const barClass =
              status === 'Delivered'
                ? 'bar-success'
                : status === 'Cancelled'
                ? 'bar-danger'
                : status === 'Pending' || status === 'Processing'
                ? 'bar-warning'
                : 'bar-primary';
            return (
              <div key={status} className="admin-status-col">
                <span className="tabular admin-status-count">{count}</span>
                <div className="admin-status-track" aria-hidden="true">
                  <div className={`admin-status-bar ${barClass}`} style={{ height: `${pct}%` }} />
                </div>
                <span className="admin-status-label">{status}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminStockHealthBar({ healthy = 0, low = 0, out = 0, onFilterClick }) {
  const total = healthy + low + out;
  const hPct = total > 0 ? (healthy / total) * 100 : 0;
  const lPct = total > 0 ? (low / total) * 100 : 0;
  const oPct = total > 0 ? (out / total) * 100 : 0;

  return (
    <div className="panel-card admin-stock-health-card">
      <div className="admin-stock-health-left">
        <h3>Stock Dashboard</h3>
        <div className="admin-stock-health-bar" role="img" aria-label={`Healthy ${healthy}, Low Stock ${low}, Out of Stock ${out}`}>
          {total === 0 ? (
            <div className="admin-health-seg empty" style={{ width: '100%' }} />
          ) : (
            <>
              {healthy > 0 && <div className="admin-health-seg healthy" style={{ width: `${hPct}%` }} />}
              {low > 0 && <div className="admin-health-seg low" style={{ width: `${lPct}%` }} />}
              {out > 0 && <div className="admin-health-seg out" style={{ width: `${oPct}%` }} />}
            </>
          )}
        </div>
        <div className="admin-stock-legend">
          <button type="button" className="admin-legend-item" onClick={() => onFilterClick?.('healthy')}>
            <span className="dot dot-success" />
            Normal (&gt;5): <strong className="tabular">{healthy}</strong>
          </button>
          <button type="button" className="admin-legend-item" onClick={() => onFilterClick?.('low')}>
            <span className="dot dot-warning" />
            Low Stock (1–5): <strong className="tabular">{low}</strong>
          </button>
          <button type="button" className="admin-legend-item" onClick={() => onFilterClick?.('out')}>
            <span className="dot dot-danger" />
            Out of Stock (0): <strong className="tabular">{out}</strong>
          </button>
        </div>
      </div>
      <div className="admin-stock-health-kpis">
        <button type="button" className="admin-health-kpi" onClick={() => onFilterClick?.('out')}>
          <span className="field-hint">SKUs Out of Stock</span>
          <strong className="tabular" style={{ color: 'var(--danger-ink)' }}>{out}</strong>
        </button>
        <button type="button" className="admin-health-kpi" onClick={() => onFilterClick?.('low')}>
          <span className="field-hint">SKUs with Low Stock</span>
          <strong className="tabular" style={{ color: 'var(--warning-ink)' }}>{low}</strong>
        </button>
      </div>
    </div>
  );
}

export function TopProductsCard({ products = [], orders = [], isDemo = false, onViewProduct, onViewAll }) {
  // Compute ordered units per product from actual orders (never fabricated counts)
  const unitsSold = new Map();
  for (const o of orders) {
    if (o.status === 'Cancelled') continue;
    for (const item of o.items || []) {
      const key = item.productId || item.product || item.name;
      unitsSold.set(key, (unitsSold.get(key) || 0) + (Number(item.quantity) || 0));
    }
  }

  const ranked = [...products]
    .filter((p) => p.isActive !== false)
    .map((p) => ({
      product: p,
      sold: unitsSold.get(p.id) || unitsSold.get(p.name) || 0,
    }))
    .sort((a, b) => b.sold - a.sold || b.product.price - a.product.price)
    .slice(0, 5);

  return (
    <div className="panel-card admin-chart-card">
      <div className="admin-panel-head">
        <div>
          <h3>{isDemo ? 'Top Products (Demo)' : 'Top Products'}</h3>
          <p className="field-hint">Ranked by non-cancelled order quantity.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onViewAll}>
          View All
        </button>
      </div>
      {ranked.length === 0 ? (
        <div className="admin-chart-empty">
          <Package size={24} style={{ color: 'var(--text-muted)', margin: '0 auto 0.35rem' }} />
          <p className="field-hint">No products available yet.</p>
        </div>
      ) : (
        <ul className="admin-top-prod-list">
          {ranked.map(({ product, sold }) => (
            <li key={product.id}>
              <button type="button" className="admin-top-prod-btn" onClick={() => onViewProduct?.(product)}>
                <div className="admin-thumb-sm">
                  <ProductVisual
                    imageUrl={product.primaryImage || product.images?.[0]?.url}
                    alt={product.name}
                    illustrationKey={product.illustrationKey}
                  />
                </div>
                <div className="admin-top-prod-info">
                  <strong>{product.name}</strong>
                  <span className="field-hint tabular">
                    {sold > 0 ? `${sold} ordered` : `${product.stock} in stock`} · {product.category?.name || 'Catalog'}
                  </span>
                </div>
                <span className="tabular admin-top-prod-price">{formatINR(product.price)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CategoryInventoryChart({ categories = [], products = [] }) {
  const rows = categories.map((cat) => {
    const matched = products.filter((p) => (p.category?.id || p.categoryId) === cat.id && p.isActive !== false);
    const healthy = matched.filter((p) => p.stock > 5).length;
    const low = matched.filter((p) => p.stock >= 1 && p.stock <= 5).length;
    const out = matched.filter((p) => p.stock === 0).length;
    return { id: cat.id, name: cat.name, total: matched.length, healthy, low, out };
  });

  const maxTotal = Math.max(...rows.map((r) => r.total), 1);

  return (
    <div className="panel-card admin-chart-card">
      <div className="admin-panel-head">
        <div>
          <h3>Inventory Health by Category</h3>
          <p className="field-hint">Active SKU counts showing healthy, low stock (1–5), and out-of-stock (0) items.</p>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="field-hint admin-chart-empty">No category inventory records available.</p>
      ) : (
        <div className="admin-bar-list">
          {rows.map((row) => (
            <div key={row.id} className="admin-bar-row">
              <div className="admin-bar-meta">
                <span className="admin-bar-label">{row.name}</span>
                <span className="tabular admin-bar-value">
                  {row.total} SKUs ({row.low} low · {row.out} out)
                </span>
              </div>
              <div className="admin-bar-track stacked" aria-hidden="true">
                {row.healthy > 0 && (
                  <div className="admin-bar-fill bar-success" style={{ width: `${(row.healthy / maxTotal) * 100}%` }} />
                )}
                {row.low > 0 && (
                  <div className="admin-bar-fill bar-warning" style={{ width: `${(row.low / maxTotal) * 100}%` }} />
                )}
                {row.out > 0 && (
                  <div className="admin-bar-fill bar-danger" style={{ width: `${(row.out / maxTotal) * 100}%` }} />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
