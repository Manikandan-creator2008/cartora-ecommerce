import React, { useMemo, useState } from 'react';
import {
  Plus,
  Edit2,
  Archive,
  RotateCcw,
  Search,
  Eye,
  Package,
  FolderTree,
  Boxes,
  ShoppingBag,
  Users,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
  Info,
  LogOut,
  ShieldCheck,
  RefreshCw,
  IndianRupee,
  Clock,
  XCircle,
  ChevronLeft,
  ChevronRight,
  ChevronRight as Sep,
  Filter,
  Camera,
} from 'lucide-react';
import { ProductVisual } from '../ProductVisual.jsx';
import { UserAvatar } from '../UserAvatar.jsx';
import { EmptyState, StatusBadge } from '../UiStates.jsx';
import {
  AdminStockHealthBar,
  CategoryInventoryChart,
  OrderStatusChart,
  PaymentMethodChart,
  TopProductsCard,
} from './AdminCharts.jsx';
import {
  ADMIN_ALLOWED_TRANSITIONS,
  formatDate,
  formatINR,
  getStockTone,
  ORDER_STATUS_SEQUENCE,
} from '../../utils/format.js';

const PAGE_SIZE = 12;

function shortCode(id = '') {
  const clean = String(id).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return clean.length > 8 ? `${clean.slice(-6)}` : clean || '—';
}

function NumberedPagination({ page, totalPages, total, pageSize = PAGE_SIZE, onPageChange }) {
  if (total === 0) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  const pages = [];
  for (let i = 1; i <= totalPages; i += 1) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== '…') {
      pages.push('…');
    }
  }

  return (
    <div className="admin-pagination">
      <div className="admin-page-btns">
        <button
          type="button"
          className="admin-page-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
          <span>Previous</span>
        </button>
        {pages.map((p, idx) =>
          p === '…' ? (
            <span key={`ellipsis-${idx}`} className="admin-page-ellipsis">…</span>
          ) : (
            <button
              key={p}
              type="button"
              className={`admin-page-num ${p === page ? 'active' : ''}`}
              onClick={() => onPageChange(p)}
              aria-current={p === page ? 'page' : undefined}
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          className="admin-page-btn"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <span>Next</span>
          <ChevronRight size={15} />
        </button>
      </div>
      <span className="field-hint tabular">
        Showing {start} to {end} of {total} {total === 1 ? 'entry' : 'entries'}
      </span>
    </div>
  );
}

/* 1. DASHBOARD OVERVIEW (Adapted from Reference #1) */
export function OverviewSection({
  isDemo,
  profile,
  stats,
  categories,
  products,
  orders,
  recentOrders,
  onNavigateTab,
  onAddProduct,
  onAddCategory,
  onViewProduct,
  onEditProduct,
  onUpdateStock,
  onInspectOrder,
}) {
  const displayName = profile?.name || 'Admin';

  return (
    <div className="admin-section-stack">
      <div className="admin-page-head">
        <div>
          <h1>Welcome back, {displayName}</h1>
          <p className="field-hint">
            {isDemo
              ? 'Illustrative Cartora sandbox metrics dynamically derived from isolated Demo records.'
              : 'Live operational snapshot powered by MongoDB Atlas.'}
          </p>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onAddCategory}>
            <FolderTree size={15} /> Add Category
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onAddProduct}>
            <Plus size={15} /> Add Product
          </button>
        </div>
      </div>

      {/* Icon-Badged KPI Grid */}
      <div className="metric-grid">
        <div className="metric-card icon-card">
          <div className="metric-head">
            <span className="metric-label">{isDemo ? 'Total Revenue (Demo)' : 'Simulated Paid Value'}</span>
            <span className="metric-icon-badge tone-purple"><IndianRupee size={17} /></span>
          </div>
          <span className="metric-value tabular">{formatINR(stats.simulatedPaidOrderValue || 0)}</span>
          <span className="field-hint tabular">{stats.paidOrdersCount || 0} paid orders</span>
        </div>
        <div className="metric-card icon-card">
          <div className="metric-head">
            <span className="metric-label">Total Orders</span>
            <span className="metric-icon-badge tone-blue"><ShoppingBag size={17} /></span>
          </div>
          <span className="metric-value tabular">{stats.totalOrders || 0}</span>
          <span className="field-hint tabular">{stats.pendingOrders || 0} pending · {stats.deliveredOrders || 0} delivered</span>
        </div>
        <div className="metric-card icon-card">
          <div className="metric-head">
            <span className="metric-label">Total Products</span>
            <span className="metric-icon-badge tone-mint"><Package size={17} /></span>
          </div>
          <span className="metric-value tabular">{stats.totalProducts || 0}</span>
          <span className="field-hint tabular">{stats.activeProducts || 0} active · {stats.archivedProducts || 0} archived</span>
        </div>
        <div className="metric-card icon-card">
          <div className="metric-head">
            <span className="metric-label">Total Customers</span>
            <span className="metric-icon-badge tone-purple"><Users size={17} /></span>
          </div>
          <span className="metric-value tabular">{stats.totalCustomers || 0}</span>
          <span className="field-hint">{isDemo ? 'Fictional demo profiles' : 'Registered accounts'}</span>
        </div>
        <div className="metric-card icon-card">
          <div className="metric-head">
            <span className="metric-label">Categories</span>
            <span className="metric-icon-badge tone-blue"><FolderTree size={17} /></span>
          </div>
          <span className="metric-value tabular">{stats.allCategories ?? stats.totalCategories ?? 0}</span>
          <span className="field-hint tabular">{stats.totalCategories || 0} active</span>
        </div>
        <div className="metric-card icon-card">
          <div className="metric-head">
            <span className="metric-label">Pending Orders</span>
            <span className="metric-icon-badge tone-amber"><Clock size={17} /></span>
          </div>
          <span className="metric-value tabular">{stats.pendingOrders || 0}</span>
          <span className="field-hint">Awaiting fulfillment</span>
        </div>
        <div className="metric-card icon-card warn-accent">
          <div className="metric-head">
            <span className="metric-label">Low Stock Products</span>
            <span className="metric-icon-badge tone-amber"><AlertTriangle size={17} /></span>
          </div>
          <span className="metric-value tabular">{stats.lowStockCount || 0}</span>
          <span className="field-hint">1–5 units remaining</span>
        </div>
        <div className="metric-card icon-card danger-accent">
          <div className="metric-head">
            <span className="metric-label">Out of Stock</span>
            <span className="metric-icon-badge tone-rose"><XCircle size={17} /></span>
          </div>
          <span className="metric-value tabular">{stats.outOfStockCount || 0}</span>
          <span className="field-hint">Needs restock</span>
        </div>
      </div>

      {/* Top Products + Order Status Activity (Reference #1 middle-bottom row) */}
      <div className="admin-two-col asymmetric">
        <TopProductsCard
          products={products}
          orders={orders}
          isDemo={isDemo}
          onViewProduct={onViewProduct}
          onViewAll={() => onNavigateTab('products')}
        />
        <OrderStatusChart breakdown={stats.statusBreakdown || {}} isDemo={isDemo} />
      </div>

      {/* Payment Breakdown + Category Inventory */}
      <div className="admin-two-col">
        <PaymentMethodChart breakdown={stats.paymentMethodBreakdown || []} isDemo={isDemo} />
        <CategoryInventoryChart categories={categories} products={products} />
      </div>

      {/* Embedded Quick Actions + Recent Orders */}
      <div className="admin-two-col asymmetric">
        <div className="panel-card">
          <div className="admin-panel-head">
            <h3>Quick Actions</h3>
          </div>
          <div className="admin-quick-grid">
            <button type="button" className="admin-quick-btn" onClick={onAddProduct}>
              <Plus size={18} />
              <span>Add Product</span>
            </button>
            <button type="button" className="admin-quick-btn" onClick={() => onNavigateTab('inventory')}>
              <Boxes size={18} />
              <span>Manage Stock</span>
            </button>
            <button type="button" className="admin-quick-btn" onClick={() => onNavigateTab('orders')}>
              <ShoppingBag size={18} />
              <span>Orders</span>
            </button>
            <button type="button" className="admin-quick-btn" onClick={() => onNavigateTab('payments')}>
              <CreditCard size={18} />
              <span>Payments</span>
            </button>
            <button type="button" className="admin-quick-btn" onClick={() => onNavigateTab('customers')}>
              <Users size={18} />
              <span>Customers</span>
            </button>
            <button type="button" className="admin-quick-btn" onClick={() => onNavigateTab('categories')}>
              <FolderTree size={18} />
              <span>Categories</span>
            </button>
          </div>
        </div>

        <div className="panel-card">
          <div className="admin-panel-head">
            <div>
              <h3>{isDemo ? 'Recent Demo Orders' : 'Recent Orders'}</h3>
              <p className="field-hint">Latest customer activity and simulated payment states.</p>
            </div>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => onNavigateTab('orders')}>
              View all orders
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title={isDemo ? 'No Demo Orders Available' : 'No Orders Recorded Yet'}
              description="Orders will appear here once placed or when Sample Data is enabled."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table compact">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.slice(0, 5).map((ord) => (
                    <tr key={ord.id || ord.orderNumber}>
                      <td className="mono">{ord.orderNumber}</td>
                      <td>{ord.customer?.name || ord.deliveryAddress?.recipientName || 'Customer'}</td>
                      <td className="tabular" style={{ fontWeight: 700 }}>{formatINR(ord.payableTotal)}</td>
                      <td><StatusBadge status={ord.payment?.status || 'Pending'} type="payment" /></td>
                      <td><StatusBadge status={ord.status} /></td>
                      <td>
                        <button type="button" className="btn btn-soft btn-sm" onClick={() => onInspectOrder(ord)}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Embedded Stock Quantity Snapshot Table (Reference #1 bottom table) */}
      <div className="panel-card">
        <div className="admin-panel-head">
          <div>
            <h3>Stock Quantity Snapshot</h3>
            <p className="field-hint">Priority view highlighting out-of-stock and low-stock SKUs first.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigateTab('inventory')}>
              <Filter size={14} /> Manage Stock
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddProduct}>
              <Plus size={14} /> Add Product
            </button>
          </div>
        </div>
        {products.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="No Inventory Records Available"
            description="Add products or enable Sample Data to monitor SKU stock levels."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Code</th>
                  <th>Status</th>
                  <th>Stock</th>
                  <th>Price</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {[...products]
                  .sort((a, b) => a.stock - b.stock)
                  .slice(0, 6)
                  .map((p) => {
                    const tone = getStockTone(p.stock);
                    return (
                      <tr key={p.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div className="admin-thumb-sm">
                              <ProductVisual imageUrl={p.primaryImage || p.images?.[0]?.url} alt={p.name} illustrationKey={p.illustrationKey} />
                            </div>
                            <div>
                              <strong style={{ display: 'block' }}>{p.name}</strong>
                              <span className="field-hint">{p.category?.name || '—'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="mono field-hint">CRT-{shortCode(p.id)}</td>
                        <td><StatusBadge status={tone.label} type="stock" /></td>
                        <td className="tabular" style={{ fontWeight: 700 }}>{String(p.stock).padStart(2, '0')}</td>
                        <td className="tabular" style={{ fontWeight: 700 }}>{formatINR(p.price)}</td>
                        <td>
                          <div className="admin-action-group">
                            <button type="button" className="action-pill-btn view" onClick={() => onViewProduct(p)} aria-label={`View ${p.name}`} title="View">
                              <Eye size={14} />
                            </button>
                            <button type="button" className="action-pill-btn edit" onClick={() => onEditProduct(p)} aria-label={`Edit ${p.name}`} title="Edit">
                              <Edit2 size={14} />
                            </button>
                            <button type="button" className="action-pill-btn stock" onClick={() => onUpdateStock(p)} aria-label={`Update stock for ${p.name}`} title="Update stock">
                              <SlidersHorizontal size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* 2. PRODUCT MANAGEMENT (Adapted from Reference #8) */
export function ProductsSection({
  isDemo,
  products,
  categories,
  busy,
  onAdd,
  onView,
  onEdit,
  onArchiveToggle,
  onUpdateStock,
  serverQuery,
  onServerQueryChange,
  pagination,
}) {
  const isServer = !isDemo && Boolean(serverQuery && onServerQueryChange && pagination);
  const [localSearch, setLocalSearch] = useState('');
  const [localCat, setLocalCat] = useState('all');
  const [localStock, setLocalStock] = useState('all');
  const [localStatus, setLocalStatus] = useState('all');
  const [localPage, setLocalPage] = useState(1);

  const search = isServer ? serverQuery.search : localSearch;
  const catFilter = isServer ? serverQuery.categoryId : localCat;
  const stockFilter = isServer ? serverQuery.stockState : localStock;
  const statusFilter = isServer ? serverQuery.status : localStatus;

  const setSearch = (v) => (isServer ? onServerQueryChange({ search: v, page: 1 }) : (setLocalSearch(v), setLocalPage(1)));
  const setCatFilter = (v) => (isServer ? onServerQueryChange({ categoryId: v, page: 1 }) : (setLocalCat(v), setLocalPage(1)));
  const setStockFilter = (v) => (isServer ? onServerQueryChange({ stockState: v, page: 1 }) : (setLocalStock(v), setLocalPage(1)));
  const setStatusFilter = (v) => (isServer ? onServerQueryChange({ status: v, page: 1 }) : (setLocalStatus(v), setLocalPage(1)));
  const setPage = (p) => (isServer ? onServerQueryChange({ page: p }) : setLocalPage(p));

  const filtered = useMemo(() => {
    if (isServer) return products;
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !(`${p.name} ${p.brand || ''} ${p.category?.name || ''} ${p.id}`.toLowerCase().includes(q))) return false;
      if (catFilter !== 'all' && (p.category?.id || p.categoryId) !== catFilter) return false;
      if (statusFilter === 'active' && p.isActive === false) return false;
      if (statusFilter === 'archived' && p.isActive !== false) return false;
      if (stockFilter === 'healthy' && p.stock <= 5) return false;
      if (stockFilter === 'low' && !(p.stock >= 1 && p.stock <= 5)) return false;
      if (stockFilter === 'out' && p.stock !== 0) return false;
      return true;
    });
  }, [isServer, products, search, catFilter, stockFilter, statusFilter]);

  const totalCount = isServer ? pagination.total : filtered.length;
  const totalPages = isServer ? pagination.totalPages : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = isServer ? Math.min(pagination.page, totalPages) : Math.min(localPage, totalPages);
  const pageItems = isServer ? products : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function resetFilters() {
    if (isServer) {
      onServerQueryChange({ search: '', categoryId: 'all', stockState: 'all', status: 'all', page: 1 });
    } else {
      setLocalSearch('');
      setLocalCat('all');
      setLocalStock('all');
      setLocalStatus('all');
      setLocalPage(1);
    }
  }

  return (
    <div className="admin-section-stack">
      <div className="admin-breadcrumb">
        <span>Admin</span>
        <Sep size={13} />
        <span className="current">Products</span>
      </div>

      <div className="admin-page-head">
        <div>
          <h1>Products</h1>
          <p className="field-hint">
            {isDemo
              ? 'Manage your isolated Cartora demo catalog, pricing, images, and archive state.'
              : 'Manage your live product catalog, INR pricing, stock, and Cloudinary media.'}
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onAdd} disabled={busy}>
          <Plus size={15} /> Add Product
        </button>
      </div>

      <div className="panel-card">
        <div className="admin-filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search products by name, brand, or code…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              aria-label="Search products"
            />
          </div>
          <select
            className="select admin-filter-select"
            value={catFilter}
            onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            className="select admin-filter-select"
            value={stockFilter}
            onChange={(e) => { setStockFilter(e.target.value); setPage(1); }}
            aria-label="Filter by stock status"
          >
            <option value="all">All Stock States</option>
            <option value="healthy">In Stock (&gt;5)</option>
            <option value="low">Low Stock (1–5)</option>
            <option value="out">Out of Stock (0)</option>
          </select>
          <select
            className="select admin-filter-select"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            aria-label="Filter by product status"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
          {(search || catFilter !== 'all' || stockFilter !== 'all' || statusFilter !== 'all') && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>Clear</button>
          )}
        </div>

        {pageItems.length === 0 ? (
          <EmptyState
            icon={Package}
            title={
              statusFilter === 'archived'
                ? 'No Archived Products'
                : products.length === 0
                ? 'No Products Found'
                : 'No Matching Results'
            }
            description={
              products.length === 0
                ? 'Use "Add Product" above to create a product record.'
                : 'Try adjusting your search or filter selections.'
            }
            action={
              products.length > 0 ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                  Reset Filters
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={onAdd}>
                  <Plus size={14} /> Add Product
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product Name</th>
                    <th>SKU</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((p) => {
                    const stockTone = getStockTone(p.stock);
                    return (
                      <tr key={p.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                            <div className="admin-thumb">
                              <ProductVisual
                                imageUrl={p.primaryImage || p.images?.[0]?.url}
                                alt={p.name}
                                illustrationKey={p.illustrationKey}
                              />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <strong style={{ display: 'block' }}>{p.name}</strong>
                              <span className="field-hint">{p.brand || 'Cartora'} · {p.unit || '1 unit'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="mono field-hint">CRT-{shortCode(p.id)}</td>
                        <td>{p.category?.name || '—'}</td>
                        <td className="tabular" style={{ fontWeight: 700 }}>{formatINR(p.price)}</td>
                        <td>
                          <button
                            type="button"
                            className="admin-stock-link"
                            onClick={() => onUpdateStock(p)}
                            title="Update stock quantity"
                          >
                            <StatusBadge status={stockTone.label} type="stock" />
                          </button>
                        </td>
                        <td>
                          <StatusBadge status={p.isActive !== false ? 'Active' : 'Archived'} type="stock" />
                        </td>
                        <td>
                          <div className="admin-action-group">
                            <button type="button" className="action-pill-btn view" onClick={() => onView(p)} aria-label={`View ${p.name}`} title="View details">
                              <Eye size={14} />
                            </button>
                            <button type="button" className="action-pill-btn edit" disabled={busy} onClick={() => onEdit(p)} aria-label={`Edit ${p.name}`} title="Edit product">
                              <Edit2 size={14} />
                            </button>
                            <button
                              type="button"
                              className={`action-pill-btn ${p.isActive !== false ? 'danger' : 'view'}`}
                              disabled={busy}
                              onClick={() => onArchiveToggle(p)}
                              aria-label={p.isActive !== false ? `Archive ${p.name}` : `Restore ${p.name}`}
                              title={p.isActive !== false ? 'Archive product' : 'Restore product'}
                            >
                              {p.isActive !== false ? <Archive size={14} /> : <RotateCcw size={14} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <NumberedPagination page={safePage} totalPages={totalPages} total={totalCount} pageSize={isServer ? pagination.limit : PAGE_SIZE} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

/* 3. CATEGORY MANAGEMENT */
export function CategoriesSection({
  isDemo,
  categories,
  busy,
  onAdd,
  onView,
  onEdit,
  onArchiveToggle,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      if (q && !(`${c.name} ${c.description || ''}`.toLowerCase().includes(q))) return false;
      if (statusFilter === 'active' && c.isActive === false) return false;
      if (statusFilter === 'archived' && c.isActive !== false) return false;
      return true;
    });
  }, [categories, search, statusFilter]);

  return (
    <div className="admin-section-stack">
      <div className="admin-breadcrumb">
        <span>Admin</span>
        <Sep size={13} />
        <span className="current">Categories</span>
      </div>

      <div className="admin-page-head">
        <div>
          <h1>Category Management</h1>
          <p className="field-hint">
            {isDemo
              ? 'Preserves the six approved Cartora categories with simulated add, edit, and archive workflows.'
              : 'Organize storefront categories and protect active product assignments before archiving.'}
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onAdd} disabled={busy}>
          <Plus size={15} /> Add Category
        </button>
      </div>

      <div className="panel-card">
        <div className="admin-filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search categories…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search categories"
            />
          </div>
          <select
            className="select admin-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter categories by status"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={FolderTree}
            title={
              statusFilter === 'archived'
                ? 'No Archived Categories'
                : categories.length === 0
                ? 'No Categories Available'
                : 'No Matching Results'
            }
            description={
              categories.length === 0
                ? 'Add a category to begin organizing Cartora products.'
                : 'Adjust your search or status filter to view matching categories.'
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((cat) => (
                  <tr key={cat.id}>
                    <td style={{ fontWeight: 700 }}>{cat.name}</td>
                    <td className="admin-desc-cell">{cat.description || '—'}</td>
                    <td className="tabular">
                      {cat.activeProducts ?? 0} active / {cat.totalProducts ?? 0} total
                    </td>
                    <td>
                      <StatusBadge status={cat.isActive !== false ? 'Active' : 'Archived'} type="stock" />
                    </td>
                    <td>
                      <div className="admin-action-group">
                        <button type="button" className="action-pill-btn view" onClick={() => onView(cat)} aria-label={`View ${cat.name}`} title="View category products">
                          <Eye size={14} />
                        </button>
                        <button type="button" className="action-pill-btn edit" disabled={busy} onClick={() => onEdit(cat)} aria-label={`Edit ${cat.name}`} title="Edit category">
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className={`action-pill-btn ${cat.isActive !== false ? 'danger' : 'view'}`}
                          disabled={busy}
                          onClick={() => onArchiveToggle(cat)}
                          aria-label={cat.isActive !== false ? `Archive ${cat.name}` : `Restore ${cat.name}`}
                          title={cat.isActive !== false ? 'Archive category' : 'Restore category'}
                        >
                          {cat.isActive !== false ? <Archive size={14} /> : <RotateCcw size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* 4. INVENTORY & STOCK MANAGEMENT (Adapted from Reference #6) */
export function InventorySection({
  isDemo,
  stats,
  products,
  categories,
  onUpdateStock,
  serverQuery,
  onServerQueryChange,
  pagination,
}) {
  const isServer = !isDemo && Boolean(serverQuery && onServerQueryChange && pagination);
  const [localSearch, setLocalSearch] = useState('');
  const [localCat, setLocalCat] = useState('all');
  const [localStock, setLocalStock] = useState('all');
  const [localPage, setLocalPage] = useState(1);

  const search = isServer ? serverQuery.search : localSearch;
  const catFilter = isServer ? serverQuery.categoryId : localCat;
  const stockFilter = isServer ? serverQuery.stockState : localStock;

  const setSearch = (v) => (isServer ? onServerQueryChange({ search: v, page: 1 }) : (setLocalSearch(v), setLocalPage(1)));
  const setCatFilter = (v) => (isServer ? onServerQueryChange({ categoryId: v, page: 1 }) : (setLocalCat(v), setLocalPage(1)));
  const setStockFilter = (v) => (isServer ? onServerQueryChange({ stockState: v, page: 1 }) : (setLocalStock(v), setLocalPage(1)));
  const setPage = (p) => (isServer ? onServerQueryChange({ page: p }) : setLocalPage(p));

  const summary = useMemo(() => {
    if (isServer && stats) {
      const totalSkus = stats.activeProducts || 0;
      const low = stats.lowStockCount || 0;
      const out = stats.outOfStockCount || 0;
      const healthy = Math.max(0, totalSkus - low - out);
      const totalUnits = products.reduce((sum, p) => sum + (p.isActive !== false ? Number(p.stock) || 0 : 0), 0);
      return { totalSkus, totalUnits, healthy, low, out, pageOnlyUnits: true };
    }
    const active = products.filter((p) => p.isActive !== false);
    const totalUnits = active.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
    const healthy = active.filter((p) => p.stock > 5).length;
    const low = active.filter((p) => p.stock >= 1 && p.stock <= 5).length;
    const out = active.filter((p) => p.stock === 0).length;
    return { totalSkus: active.length, totalUnits, healthy, low, out, pageOnlyUnits: false };
  }, [isServer, stats, products]);

  const filtered = useMemo(() => {
    if (isServer) return products;
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (q && !(`${p.name} ${p.brand || ''} ${p.category?.name || ''} ${p.id}`.toLowerCase().includes(q))) return false;
        if (catFilter !== 'all' && (p.category?.id || p.categoryId) !== catFilter) return false;
        if (stockFilter === 'alerts' && p.stock > 5) return false;
        if (stockFilter === 'healthy' && p.stock <= 5) return false;
        if (stockFilter === 'low' && !(p.stock >= 1 && p.stock <= 5)) return false;
        if (stockFilter === 'out' && p.stock !== 0) return false;
        return true;
      })
      .sort((a, b) => a.stock - b.stock);
  }, [isServer, products, search, catFilter, stockFilter]);

  const totalCount = isServer ? pagination.total : filtered.length;
  const totalPages = isServer ? pagination.totalPages : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = isServer ? Math.min(pagination.page, totalPages) : Math.min(localPage, totalPages);
  const pageItems = isServer ? products : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="admin-section-stack">
      <div className="admin-breadcrumb">
        <span>Admin</span>
        <Sep size={13} />
        <span className="current">Manage Stock</span>
      </div>

      <div className="admin-page-head">
        <div>
          <h1>Manage Stock</h1>
          <p className="field-hint">
            {isDemo
              ? 'View, track, and simulate stock count adjustments across the Cartora demo catalog.'
              : 'View, track, and adjust live MongoDB inventory counts.'}
          </p>
        </div>
        <span className="status-label status-info tabular">
          {summary.pageOnlyUnits ? `${summary.totalSkus} active SKUs` : `${summary.totalUnits} total units · ${summary.totalSkus} active SKUs`}
        </span>
      </div>

      {/* Stock Dashboard Segmented Health Bar (Reference #6) */}
      <AdminStockHealthBar
        healthy={summary.healthy}
        low={summary.low}
        out={summary.out}
        onFilterClick={(next) => { setStockFilter(next); setPage(1); }}
      />

      <div className="panel-card">
        <div className="admin-filter-bar">
          <div className="admin-panel-title-inline">
            <strong>{totalCount} SKUs</strong>
          </div>
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Product name, brand, or code…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              aria-label="Search inventory"
            />
          </div>
          <select
            className="select admin-filter-select"
            value={catFilter}
            onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}
            aria-label="Filter inventory by category"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            className="select admin-filter-select"
            value={stockFilter}
            onChange={(e) => { setStockFilter(e.target.value); setPage(1); }}
            aria-label="Filter inventory by stock state"
          >
            <option value="all">All Stock States</option>
            <option value="alerts">Low &amp; Out Alerts</option>
            <option value="out">Out of Stock (0)</option>
            <option value="low">Low Stock (1–5)</option>
            <option value="healthy">Normal (&gt;5)</option>
          </select>
          <button
            type="button"
            className={`btn btn-sm ${stockFilter === 'alerts' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setStockFilter(stockFilter === 'alerts' ? 'all' : 'alerts'); setPage(1); }}
          >
            <AlertTriangle size={14} /> Alert ({summary.low + summary.out})
          </button>
        </div>

        {pageItems.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title={products.length === 0 ? 'No Inventory Records Available' : 'No Matching Results'}
            description={
              products.length === 0
                ? 'Inventory quantities appear here once products exist in the catalog.'
                : 'No products match the selected stock filters.'
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>SKU / Product</th>
                    <th>Category</th>
                    <th>Available Stock</th>
                    <th>Stock Status</th>
                    <th>Catalog State</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((p) => {
                    const tone = getStockTone(p.stock);
                    return (
                      <tr key={p.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div className="admin-thumb-sm">
                              <ProductVisual imageUrl={p.primaryImage || p.images?.[0]?.url} alt={p.name} illustrationKey={p.illustrationKey} />
                            </div>
                            <div>
                              <strong style={{ display: 'block' }}>{p.name}</strong>
                              <span className="mono field-hint">CRT-{shortCode(p.id)} · {p.unit || '1 unit'}</span>
                            </div>
                          </div>
                        </td>
                        <td>{p.category?.name || '—'}</td>
                        <td>
                          <span className="admin-stock-qty tabular">
                            <span className="admin-qty-box">{p.stock}</span>
                            {p.stock === 0 && <XCircle size={15} style={{ color: 'var(--danger-ink)' }} aria-label="Out of stock" />}
                            {p.stock >= 1 && p.stock <= 5 && <AlertTriangle size={15} style={{ color: 'var(--warning-ink)' }} aria-label="Low stock" />}
                          </span>
                        </td>
                        <td><StatusBadge status={tone.label} type="stock" /></td>
                        <td><StatusBadge status={p.isActive !== false ? 'Active' : 'Archived'} type="stock" /></td>
                        <td>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onUpdateStock(p)}>
                            <SlidersHorizontal size={14} /> Update Stock
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <NumberedPagination page={safePage} totalPages={totalPages} total={totalCount} pageSize={isServer ? pagination.limit : PAGE_SIZE} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

/* 5. ORDER MANAGEMENT (Adapted from Reference #5) */
export function OrdersSection({
  isDemo,
  stats,
  orders,
  busy,
  onInspectOrder,
  onRequestStatusChange,
  serverQuery,
  onServerQueryChange,
  pagination,
}) {
  const isServer = !isDemo && Boolean(serverQuery && onServerQueryChange && pagination);
  const [localSearch, setLocalSearch] = useState('');
  const [localStatus, setLocalStatus] = useState('all');
  const [localPayment, setLocalPayment] = useState('all');
  const [localPage, setLocalPage] = useState(1);

  const search = isServer ? serverQuery.search : localSearch;
  const statusFilter = isServer ? serverQuery.status : localStatus;
  const paymentFilter = isServer ? serverQuery.paymentStatus : localPayment;

  const setSearch = (v) => (isServer ? onServerQueryChange({ search: v, page: 1 }) : (setLocalSearch(v), setLocalPage(1)));
  const setStatusFilter = (v) => (isServer ? onServerQueryChange({ status: v, page: 1 }) : (setLocalStatus(v), setLocalPage(1)));
  const setPaymentFilter = (v) => (isServer ? onServerQueryChange({ paymentStatus: v, page: 1 }) : (setLocalPayment(v), setLocalPage(1)));
  const setPage = (p) => (isServer ? onServerQueryChange({ page: p }) : setLocalPage(p));

  const tabCounts = useMemo(() => {
    if (isServer && stats) {
      const map = { all: stats.totalOrders || 0 };
      for (const s of [...ORDER_STATUS_SEQUENCE, 'Cancelled']) {
        map[s] = stats.statusBreakdown?.[s] || 0;
      }
      return map;
    }
    const map = { all: orders.length };
    for (const s of [...ORDER_STATUS_SEQUENCE, 'Cancelled']) {
      map[s] = orders.filter((o) => o.status === s).length;
    }
    return map;
  }, [isServer, stats, orders]);

  const filtered = useMemo(() => {
    if (isServer) return orders;
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const custName = o.customer?.name || o.deliveryAddress?.recipientName || '';
      if (q && !(`${o.orderNumber} ${custName} ${o.customer?.email || ''}`.toLowerCase().includes(q))) return false;
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (paymentFilter !== 'all' && o.payment?.status !== paymentFilter) return false;
      return true;
    });
  }, [isServer, orders, search, statusFilter, paymentFilter]);

  const totalCount = isServer ? pagination.total : filtered.length;
  const totalPages = isServer ? pagination.totalPages : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = isServer ? Math.min(pagination.page, totalPages) : Math.min(localPage, totalPages);
  const pageItems = isServer ? orders : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="admin-section-stack">
      <div className="admin-breadcrumb">
        <span>Admin</span>
        <Sep size={13} />
        <span>Orders</span>
        <Sep size={13} />
        <span className="current">{statusFilter === 'all' ? 'All Orders' : statusFilter}</span>
      </div>

      <div className="admin-page-head">
        <div>
          <h1>All Orders <span className="field-hint tabular">({tabCounts.all})</span></h1>
          <p className="field-hint">
            {isDemo
              ? 'Inspect fictional customer orders, simulated payment states, timelines, and status transitions.'
              : 'Review customer orders, inspect snapshots, and progress fulfillment states.'}
          </p>
        </div>
      </div>

      <div className="panel-card">
        {/* Segmented Order Status Tabs (Reference #5) */}
        <div className="admin-seg-tabs" role="tablist" aria-label="Filter orders by status">
          {['all', 'Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'].map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={statusFilter === s}
              className={`admin-seg-tab ${statusFilter === s ? 'active' : ''}`}
              onClick={() => { setStatusFilter(s); setPage(1); }}
            >
              {s === 'all' ? 'All' : s} <span className="tabular opacity-70">({tabCounts[s] || 0})</span>
            </button>
          ))}
        </div>

        <div className="admin-filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search by Order Number or customer…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              aria-label="Search orders"
            />
          </div>
          <select
            className="select admin-filter-select"
            value={paymentFilter}
            onChange={(e) => { setPaymentFilter(e.target.value); setPage(1); }}
            aria-label="Filter by payment status"
          >
            <option value="all">All Payment Statuses</option>
            {['Pending', 'Paid', 'Failed', 'Refunded'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {pageItems.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title={orders.length === 0 ? (isDemo ? 'No Demo Orders Available' : 'No Orders Available') : 'No Matching Results'}
            description={
              orders.length === 0
                ? isDemo
                  ? 'No fictional orders are currently loaded in the sandbox.'
                  : 'Orders placed by customers will appear here.'
                : 'No orders match your current search or filter criteria.'
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order Number</th>
                    <th>Customer</th>
                    <th>Method</th>
                    <th>Total</th>
                    <th>Order Status</th>
                    <th>Payment Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((ord) => {
                    const allowed = ADMIN_ALLOWED_TRANSITIONS[ord.status] || [];
                    return (
                      <tr key={ord.id || ord.orderNumber}>
                        <td>
                          <strong className="mono">{ord.orderNumber}</strong>
                          <span className="field-hint" style={{ display: 'block' }}>{formatDate(ord.createdAt)} · {ord.items?.length || 0} items</span>
                        </td>
                        <td>
                          <strong>{ord.customer?.name || ord.deliveryAddress?.recipientName || 'Customer'}</strong>
                          {ord.customer?.email && (
                            <span className="field-hint" style={{ display: 'block' }}>{ord.customer.email}</span>
                          )}
                        </td>
                        <td>{ord.payment?.method || 'COD'}</td>
                        <td className="tabular" style={{ fontWeight: 700 }}>{formatINR(ord.payableTotal)}</td>
                        <td>
                          {allowed.length === 0 ? (
                            <StatusBadge status={ord.status} />
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', alignItems: 'flex-start' }}>
                              <StatusBadge status={ord.status} />
                              <select
                                className="select admin-inline-select"
                                defaultValue=""
                                disabled={busy}
                                aria-label={`Update status for ${ord.orderNumber}`}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  e.target.value = '';
                                  if (val) onRequestStatusChange(ord, val);
                                }}
                              >
                                <option value="">Advance…</option>
                                {allowed.map((s) => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            </div>
                          )}
                        </td>
                        <td><StatusBadge status={ord.payment?.status || 'Pending'} type="payment" /></td>
                        <td>
                          <button type="button" className="btn btn-soft btn-sm" onClick={() => onInspectOrder(ord)}>
                            <Eye size={14} /> View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <NumberedPagination page={safePage} totalPages={totalPages} total={totalCount} pageSize={isServer ? pagination.limit : PAGE_SIZE} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

/* 6. CUSTOMER MANAGEMENT */
export function CustomersSection({
  isDemo,
  customers,
  onInspectCustomer,
  serverQuery,
  onServerQueryChange,
  pagination,
}) {
  const isServer = !isDemo && Boolean(serverQuery && onServerQueryChange && pagination);
  const [localSearch, setLocalSearch] = useState('');
  const [localStatus, setLocalStatus] = useState('all');
  const [localPage, setLocalPage] = useState(1);

  const search = isServer ? serverQuery.search : localSearch;
  const statusFilter = isServer ? serverQuery.status : localStatus;

  const setSearch = (v) => (isServer ? onServerQueryChange({ search: v, page: 1 }) : (setLocalSearch(v), setLocalPage(1)));
  const setStatusFilter = (v) => (isServer ? onServerQueryChange({ status: v, page: 1 }) : (setLocalStatus(v), setLocalPage(1)));
  const setPage = (p) => (isServer ? onServerQueryChange({ page: p }) : setLocalPage(p));

  const filtered = useMemo(() => {
    if (isServer) return customers;
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (q && !(`${c.name} ${c.email} ${c.id}`.toLowerCase().includes(q))) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      return true;
    });
  }, [isServer, customers, search, statusFilter]);

  const totalCount = isServer ? pagination.total : filtered.length;
  const totalPages = isServer ? pagination.totalPages : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = isServer ? Math.min(pagination.page, totalPages) : Math.min(localPage, totalPages);
  const pageItems = isServer ? customers : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="admin-section-stack">
      <div className="admin-breadcrumb">
        <span>Admin</span>
        <Sep size={13} />
        <span className="current">Customers</span>
      </div>

      <div className="admin-page-head">
        <div>
          <h1>Customer Management</h1>
          <p className="field-hint">
            {isDemo
              ? 'Fictional demo customer records only. Real registered customer data is never accessed in Demo Mode.'
              : 'Authorized customer accounts with order counts and safe profile summaries.'}
          </p>
        </div>
      </div>

      <div className="panel-card">
        <div className="admin-filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search customers by name, email, or ID…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              aria-label="Search customers"
            />
          </div>
          <select
            className="select admin-filter-select"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            aria-label="Filter customers by status"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>

        {pageItems.length === 0 ? (
          <EmptyState
            icon={Users}
            title={customers.length === 0 ? (isDemo ? 'No Demo Customers Found' : 'No Customers Found') : 'No Matching Results'}
            description={
              customers.length === 0
                ? isDemo
                  ? 'No fictional customer records are currently loaded in Demo Mode.'
                  : 'Registered customer accounts will appear here automatically.'
                : 'No customers match your current search or filter.'
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Customer ID</th>
                    <th>Orders</th>
                    <th>Simulated Paid</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((c) => {
                    return (
                      <tr key={c.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <UserAvatar name={c.name} imageUrl={c.avatarUrl || c.avatar?.url || ''} variant="sm" />
                            <div>
                              <strong style={{ display: 'block' }}>{c.name}</strong>
                              <span className="field-hint">{c.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="mono field-hint">{c.id}</td>
                        <td className="tabular">{c.orderCount ?? 0}</td>
                        <td className="tabular" style={{ fontWeight: 700 }}>{formatINR(c.totalPaidValue || 0)}</td>
                        <td><StatusBadge status={c.status || 'Active'} type="stock" /></td>
                        <td>{formatDate(c.createdAt)}</td>
                        <td>
                          <button type="button" className="btn btn-soft btn-sm" onClick={() => onInspectCustomer(c)}>
                            <Eye size={14} /> View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <NumberedPagination page={safePage} totalPages={totalPages} total={totalCount} pageSize={isServer ? pagination.limit : PAGE_SIZE} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

/* 7. PAYMENTS & REVENUE OVERVIEW (Adapted from Reference #2 — ZERO real card numbers/expiry) */
export function PaymentsSection({
  isDemo,
  stats,
  payments,
  onInspectPayment,
  serverQuery,
  onServerQueryChange,
  pagination,
}) {
  const isServer = !isDemo && Boolean(serverQuery && onServerQueryChange && pagination);
  const [localSearch, setLocalSearch] = useState('');
  const [localStatus, setLocalStatus] = useState('all');
  const [localMethod, setLocalMethod] = useState('all');
  const [localPage, setLocalPage] = useState(1);

  const search = isServer ? serverQuery.search : localSearch;
  const statusFilter = isServer ? serverQuery.status : localStatus;
  const methodFilter = isServer ? serverQuery.method : localMethod;

  const setSearch = (v) => (isServer ? onServerQueryChange({ search: v, page: 1 }) : (setLocalSearch(v), setLocalPage(1)));
  const setStatusFilter = (v) => (isServer ? onServerQueryChange({ status: v, page: 1 }) : (setLocalStatus(v), setLocalPage(1)));
  const setMethodFilter = (v) => (isServer ? onServerQueryChange({ method: v, page: 1 }) : (setLocalMethod(v), setLocalPage(1)));
  const setPage = (p) => (isServer ? onServerQueryChange({ page: p }) : setLocalPage(p));

  const counts = useMemo(() => {
    if (isServer && stats) {
      return {
        all: stats.totalOrders || 0,
        Paid: stats.paidOrdersCount || 0,
        Pending: stats.pendingPaymentsCount || 0,
        Failed: stats.failedPaymentsCount || 0,
        Refunded: stats.refundedPaymentsCount || 0,
      };
    }
    return {
      all: payments.length,
      Paid: payments.filter((p) => p.status === 'Paid').length,
      Pending: payments.filter((p) => p.status === 'Pending').length,
      Failed: payments.filter((p) => p.status === 'Failed').length,
      Refunded: payments.filter((p) => p.status === 'Refunded').length,
    };
  }, [isServer, stats, payments]);

  const filtered = useMemo(() => {
    if (isServer) return payments;
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (q && !(`${p.orderNumber} ${p.referenceId} ${p.customer?.name || ''}`.toLowerCase().includes(q))) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (methodFilter !== 'all' && p.method !== methodFilter) return false;
      return true;
    });
  }, [isServer, payments, search, statusFilter, methodFilter]);

  const totalCount = isServer ? pagination.total : filtered.length;
  const totalPages = isServer ? pagination.totalPages : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = isServer ? Math.min(pagination.page, totalPages) : Math.min(localPage, totalPages);
  const pageItems = isServer ? payments : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="admin-section-stack">
      <div className="admin-breadcrumb">
        <span>Admin</span>
        <Sep size={13} />
        <span className="current">Payments &amp; Revenue</span>
      </div>

      <div className="admin-page-head">
        <div>
          <h1>Payments &amp; Revenue</h1>
          <p className="field-hint">
            {isDemo
              ? 'All payment records below are fictional and simulated for internship demonstration only.'
              : 'Order-wise simulated payment records and revenue totals from MongoDB.'}
          </p>
        </div>
        <span className="status-label status-warning">Simulated Demo Payments Only</span>
      </div>

      {/* Reference #2 Top Layout: 2x2 KPIs Left + Simulated Payment Methods Summary Card Right */}
      <div className="admin-pay-hero">
        <div className="admin-pay-kpis">
          <div className="metric-card">
            <span className="metric-label">{isDemo ? 'Total Revenue (Demo)' : 'Total Paid Value'}</span>
            <span className="metric-value tabular">{formatINR(stats.simulatedPaidOrderValue || 0)}</span>
            <span className="field-hint">Zero real money collected</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Paid Orders</span>
            <span className="metric-value tabular" style={{ color: 'var(--success-ink)' }}>{stats.paidOrdersCount || 0}</span>
            <span className="field-hint">Simulated successful payments</span>
          </div>
          <div className="metric-card warn-accent">
            <span className="metric-label">Pending Payments</span>
            <span className="metric-value tabular">{stats.pendingPaymentsCount || 0}</span>
            <span className="field-hint">Mainly Cash on Delivery</span>
          </div>
          <div className="metric-card danger-accent">
            <span className="metric-label">Failed / Refunded</span>
            <span className="metric-value tabular">
              {stats.failedPaymentsCount || 0} <span className="field-hint" style={{ fontSize: '1rem' }}>/</span> <span style={{ color: 'var(--refund-ink)' }}>{stats.refundedPaymentsCount || 0}</span>
            </span>
            <span className="field-hint tabular">Sim. refunded: {formatINR(stats.refundedAmount || 0)}</span>
          </div>
        </div>

        <div className="panel-card admin-pay-method-card">
          <div className="admin-panel-head">
            <h3>Payment Methods (Simulated)</h3>
            <span className="status-label status-info">Demo Only</span>
          </div>
          <div className="admin-pay-card-flex">
            <div className="admin-sim-card" aria-label="Illustrative simulated payment card graphic">
              <div className="admin-sim-card-top">
                <strong>Cartora Demo</strong>
                <CreditCard size={18} />
              </div>
              <div className="admin-sim-card-mid mono">SIMULATED PAYMENT</div>
              <div className="admin-sim-card-bot">
                <span>No real card / CVV / PIN</span>
                <span>INR (₹)</span>
              </div>
            </div>
            <div className="admin-pay-method-stats">
              {(stats.paymentMethodBreakdown || []).map((m) => (
                <div key={m.method} className="admin-pay-method-row">
                  <span>{m.method}</span>
                  <strong className="tabular">{m.count} · {formatINR(m.amount)}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Segmented Status Tabs + Search Table (Reference #2 bottom block) */}
      <div className="panel-card">
        <div className="admin-pay-toolbar">
          <div className="admin-seg-tabs" role="tablist" aria-label="Filter payments by status">
            {[
              { id: 'all', label: 'All Payments' },
              { id: 'Paid', label: 'Paid' },
              { id: 'Pending', label: 'Pending' },
              { id: 'Failed', label: 'Failed' },
              { id: 'Refunded', label: 'Refunded' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === t.id}
                className={`admin-seg-tab ${statusFilter === t.id ? 'active' : ''}`}
                onClick={() => { setStatusFilter(t.id); setPage(1); }}
              >
                {t.label} <span className="tabular">({counts[t.id] || 0})</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', flex: '1 1 280px', justifyContent: 'flex-end' }}>
            <div className="search-box" style={{ maxWidth: '280px' }}>
              <Search size={16} />
              <input
                className="input"
                placeholder="Search order, reference, customer…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                aria-label="Search payments"
              />
            </div>
            <select
              className="select admin-filter-select"
              value={methodFilter}
              onChange={(e) => { setMethodFilter(e.target.value); setPage(1); }}
              aria-label="Filter by payment method"
            >
              <option value="all">All Methods</option>
              {['COD', 'Simulated UPI', 'Simulated Card'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>

        {pageItems.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title={
              payments.length === 0
                ? isDemo
                  ? 'No Demo Payment Records Available'
                  : 'No Payment Records Available'
                : 'No Matching Results'
            }
            description={
              payments.length === 0
                ? isDemo
                  ? 'No fictional simulated payment records are loaded. Toggle Sample Data to preview payment workflows.'
                  : 'Simulated payment records will appear here once customers place orders.'
                : 'No payment records match your current search or filter.'
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Method</th>
                    <th>Reference</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((pay) => (
                    <tr key={pay.id}>
                      <td className="mono">{pay.orderNumber}</td>
                      <td>{pay.customer?.name || 'Customer'}</td>
                      <td>{formatDate(pay.paidAt || pay.refundedAt || pay.createdAt)}</td>
                      <td className="tabular" style={{ fontWeight: 700 }}>{formatINR(pay.amount)}</td>
                      <td>{pay.method}</td>
                      <td className="mono field-hint">{pay.referenceId || '—'}</td>
                      <td><StatusBadge status={pay.status} type="payment" /></td>
                      <td>
                        <button type="button" className="btn btn-soft btn-sm" onClick={() => onInspectPayment(pay)}>
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <NumberedPagination page={safePage} totalPages={totalPages} total={totalCount} pageSize={isServer ? pagination.limit : PAGE_SIZE} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

/* 8. BASIC STORE SETTINGS */
export function SettingsSection({ isDemo, settings, onResetDemo, onSwitchEmptyDemo, demoDatasetMode }) {
  return (
    <div className="admin-section-stack">
      <div className="admin-breadcrumb">
        <span>Admin</span>
        <Sep size={13} />
        <span className="current">Settings</span>
      </div>

      <div className="admin-page-head">
        <div>
          <h1>Store Settings</h1>
          <p className="field-hint">
            Core Cartora storefront configuration, catalog rules, and payment policy overview.
          </p>
        </div>
      </div>

      <div className="admin-two-col">
        <div className="panel-card">
          <h3>Store Identity</h3>
          <div className="admin-detail-grid cols-1">
            <div className="admin-kv">
              <span className="field-hint">Store Name</span>
              <strong>{settings.storeName}</strong>
            </div>
            <div className="admin-kv">
              <span className="field-hint">Tagline</span>
              <strong>{settings.tagline}</strong>
            </div>
            <div className="admin-kv">
              <span className="field-hint">Currency</span>
              <strong>{settings.currency}</strong>
            </div>
            <div className="admin-kv">
              <span className="field-hint">Checkout Charges Policy</span>
              <strong>{settings.extraCharges}</strong>
            </div>
          </div>
        </div>

        <div className="panel-card">
          <h3>Catalog &amp; Payment Rules</h3>
          <div className="admin-detail-grid cols-1">
            <div className="admin-kv">
              <span className="field-hint">Low Stock Threshold</span>
              <strong>1–{settings.lowStockThreshold} units</strong>
            </div>
            <div className="admin-kv">
              <span className="field-hint">Product Image Policy</span>
              <strong>Max {settings.maxProductImages} images · {settings.allowedImageTypes} · Max {settings.maxImageSizeMb} MB</strong>
            </div>
            <div className="admin-kv">
              <span className="field-hint">Payment Modes</span>
              <strong>{settings.paymentModes}</strong>
            </div>
            <div className="admin-kv">
              <span className="field-hint">Deletion Policy</span>
              <strong>Archive-only (no destructive deletes for products/categories)</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="panel-card">
        <h3>Security &amp; Environment Architecture</h3>
        <div className="admin-policy-list">
          <div className="admin-policy-row">
            <CheckCircle2 size={16} style={{ color: 'var(--success-ink)', flexShrink: 0 }} />
            <span>Authentication uses HttpOnly browser-session cookies with double-submit CSRF protection and server-side RBAC.</span>
          </div>
          <div className="admin-policy-row">
            <CheckCircle2 size={16} style={{ color: 'var(--success-ink)', flexShrink: 0 }} />
            <span>Public Admin Sign Up creates a real backend Admin account without auto-login and displays the evaluation notice.</span>
          </div>
          <div className="admin-policy-row">
            <AlertTriangle size={16} style={{ color: 'var(--warning-ink)', flexShrink: 0 }} />
            <span>No real payment gateways, card numbers, CVVs, or UPI PINs are ever collected or stored.</span>
          </div>
          <div className="admin-policy-row">
            <Info size={16} style={{ color: 'var(--info-ink)', flexShrink: 0 }} />
            <span>Secrets (MongoDB URI, JWT Secret, Cloudinary, Brevo API Key) remain strictly server-side in environment variables.</span>
          </div>
        </div>
      </div>

      {isDemo && (
        <div className="panel-card">
          <h3>Demo Sandbox Controls</h3>
          <p className="field-hint">
            Switch between coherent fictional Cartora records and a zero-data empty state to inspect how every Admin module behaves in both scenarios.
          </p>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${demoDatasetMode === 'sample' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => onSwitchEmptyDemo('sample')}
            >
              Use Sample Data
            </button>
            <button
              type="button"
              className={`btn btn-sm ${demoDatasetMode === 'empty' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => onSwitchEmptyDemo('empty')}
            >
              Preview Empty / Zero State
            </button>
            <button type="button" className="btn btn-soft btn-sm" onClick={onResetDemo}>
              <RefreshCw size={14} /> Reset Demo Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* 9. ADMIN PROFILE */
export function ProfileSection({
  isDemo,
  profile,
  busy,
  onUpdateName,
  onUploadAvatar,
  onRemoveAvatar,
  onChangePassword,
  onExitOrLogout,
}) {
  const [name, setName] = useState(profile?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  React.useEffect(() => {
    setName(profile?.name || '');
  }, [profile?.name]);

  function handleNameSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) return;
    onUpdateName(trimmed);
  }

  function handlePwdSubmit(e) {
    e.preventDefault();
    onChangePassword({ currentPassword, newPassword, confirmPassword }, () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    });
  }

  const avatarUrl = !isDemo ? profile?.avatar?.url || '' : '';
  const previewAvatarUrl = isDemo ? profile?.previewAvatarUrl || '' : '';
  const hasPhoto = Boolean(avatarUrl || previewAvatarUrl);

  function handlePhotoInput(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && onUploadAvatar) onUploadAvatar(file);
  }

  return (
    <div className="admin-section-stack">
      <div className="admin-breadcrumb">
        <span>Admin</span>
        <Sep size={13} />
        <span className="current">Profile</span>
      </div>

      <div className="admin-page-head">
        <div>
          <h1>Admin Profile</h1>
          <p className="field-hint">
            {isDemo
              ? 'Fictional Demo Evaluator profile — no real Admin credentials are exposed.'
              : 'Manage your authenticated Cartora Admin account.'}
          </p>
        </div>
      </div>

      <div className="admin-two-col">
        <div className="panel-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
            <UserAvatar
              name={profile?.name || 'Admin'}
              imageUrl={avatarUrl}
              previewUrl={previewAvatarUrl}
              variant="circle"
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <h3>{profile?.name || 'Admin'}</h3>
              <p className="field-hint">{profile?.email || '—'}</p>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <span className="status-label status-info">
                  <ShieldCheck size={12} /> {isDemo ? 'Admin (Demo Sandbox)' : 'Admin'}
                </span>
                <StatusBadge status={profile?.status || 'Active'} type="stock" />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  <Camera size={15} />
                  {busy ? 'Uploading…' : hasPhoto ? 'Change Photo' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={handlePhotoInput}
                    disabled={busy}
                  />
                </label>
                {hasPhoto && onRemoveAvatar && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={onRemoveAvatar}
                    disabled={busy}
                  >
                    Remove
                  </button>
                )}
              </div>
              <span className="field-hint">
                {isDemo
                  ? 'Demo preview only — never uploaded to Cloudinary.'
                  : 'JPEG, PNG, or WebP · Max 5 MB.'}
              </span>
            </div>
          </div>

          <form className="form-stack" onSubmit={handleNameSubmit}>
            <div className="field">
              <label htmlFor="admin-profile-name">Display Name</label>
              <input
                id="admin-profile-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={80}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="admin-profile-email">Email Address</label>
              <input
                id="admin-profile-email"
                className="input"
                value={profile?.email || ''}
                disabled
              />
              <span className="field-hint">Joined {formatDate(profile?.createdAt)}.</span>
            </div>
            <div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                {busy ? 'Saving…' : isDemo ? 'Update Demo Profile' : 'Save Name'}
              </button>
            </div>
          </form>
        </div>

        <div className="panel-card">
          <h3>Account Security</h3>
          {isDemo ? (
            <div className="notice notice-info">
              <Info size={16} />
              <span>
                Password changes are unavailable in Admin Demo Mode because no real authentication session exists. Use a real Admin account to manage account security.
              </span>
            </div>
          ) : (
            <form className="form-stack" onSubmit={handlePwdSubmit}>
              <div className="field">
                <label htmlFor="adm-cur-pwd">Current Password</label>
                <input
                  id="adm-cur-pwd"
                  type="password"
                  className="input"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="adm-new-pwd">New Password</label>
                <input
                  id="adm-new-pwd"
                  type="password"
                  className="input"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="adm-cfm-pwd">Confirm New Password</label>
                <input
                  id="adm-cfm-pwd"
                  type="password"
                  className="input"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <button type="submit" className="btn btn-secondary btn-sm" disabled={busy}>
                  Update Password
                </button>
              </div>
            </form>
          )}

          <div style={{ paddingTop: 'var(--space-3)', borderTop: '1px solid var(--border-subtle)', marginTop: 'auto' }}>
            <button type="button" className="btn btn-danger btn-sm" onClick={onExitOrLogout}>
              <LogOut size={15} /> {isDemo ? 'Exit Demo' : 'Sign Out'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
