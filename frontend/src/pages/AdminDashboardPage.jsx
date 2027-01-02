import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Boxes,
  ShoppingBag,
  Users,
  CreditCard,
  Settings,
  UserCircle,
  Menu,
  X,
  LogOut,
  Store,
  RefreshCw,
  Info,
  Search,
} from 'lucide-react';
import { BrandWordmark } from '../components/Layout.jsx';
import { ConfirmModal, ErrorState } from '../components/UiStates.jsx';
import { UserAvatar } from '../components/UserAvatar.jsx';
import {
  CategoryDetailModal,
  CategoryFormModal,
  CustomerDetailModal,
  OrderDetailModal,
  PaymentDetailModal,
  ProductDetailModal,
  StockUpdateModal,
} from '../components/admin/AdminModals.jsx';
import { AdminProductEditor } from '../components/admin/AdminProductEditor.jsx';
import {
  CategoriesSection,
  CustomersSection,
  InventorySection,
  OrdersSection,
  OverviewSection,
  PaymentsSection,
  ProductsSection,
  ProfileSection,
  SettingsSection,
} from '../components/admin/AdminSections.jsx';
import { apiRequest } from '../services/api.js';
import {
  applyDemoOrderTransition,
  applyDemoProductSave,
  computeAdminStats,
  createEmptyDemoState,
  createInitialDemoState,
  DEMO_STORE_SETTINGS,
  derivePaymentsFromOrders,
  enrichCategoriesWithCounts,
  enrichCustomersWithOrders,
} from '../services/adminDemoData.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const NAV_GROUPS = [
  {
    label: 'MAIN',
    items: [
      { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'orders', label: 'Orders', icon: ShoppingBag },
      { id: 'customers', label: 'Customers', icon: Users },
    ],
  },
  {
    label: 'CATALOG',
    items: [
      { id: 'products', label: 'Products', icon: Package },
      { id: 'categories', label: 'Categories', icon: FolderTree },
      { id: 'inventory', label: 'Inventory', icon: Boxes },
    ],
  },
  {
    label: 'FINANCE',
    items: [
      { id: 'payments', label: 'Payments / Revenue', icon: CreditCard },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'profile', label: 'Profile', icon: UserCircle },
    ],
  },
];

const NAV_TABS = NAV_GROUPS.flatMap((g) => g.items);

export default function AdminDashboardPage({ mode = 'live' }) {
  const isDemo = mode === 'demo';
  const { user, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Isolated Demo Sandbox State (never touches backend APIs or MongoDB)
  const [demoState, setDemoState] = useState(() => createInitialDemoState());
  const [demoDatasetMode, setDemoDatasetMode] = useState('sample'); // 'sample' | 'empty'

  // Track committed Demo blob URLs so saved previews stay alive until replaced, reset, or unmounted.
  const savedBlobUrlsRef = useRef(new Set());

  const revokeAllDemoBlobs = useCallback(() => {
    for (const url of savedBlobUrlsRef.current) {
      if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
    }
    savedBlobUrlsRef.current.clear();
  }, []);

  const revokeUnreferencedDemoBlobs = useCallback((state) => {
    const inUse = new Set();
    for (const p of state.products || []) {
      if (p.primaryImage?.startsWith('blob:')) inUse.add(p.primaryImage);
      for (const img of p.images || []) {
        if (img.url?.startsWith('blob:')) inUse.add(img.url);
      }
    }
    for (const o of state.orders || []) {
      for (const item of o.items || []) {
        if (item.imageUrl?.startsWith('blob:')) inUse.add(item.imageUrl);
      }
    }
    for (const url of [...savedBlobUrlsRef.current]) {
      if (!inUse.has(url)) {
        URL.revokeObjectURL(url);
        savedBlobUrlsRef.current.delete(url);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeAllDemoBlobs();
    };
  }, [revokeAllDemoBlobs]);

  const DEFAULT_PAGE = { page: 1, limit: 12, total: 0, totalPages: 1 };

  // Live Mode State (strictly backend-connected & RBAC protected with server-side pagination)
  const [liveStats, setLiveStats] = useState(null);
  const [liveRecentOrders, setLiveRecentOrders] = useState([]);
  const [liveCategories, setLiveCategories] = useState([]);
  const [liveProducts, setLiveProducts] = useState([]);
  const [liveInvProducts, setLiveInvProducts] = useState([]);
  const [liveOrders, setLiveOrders] = useState([]);
  const [liveCustomers, setLiveCustomers] = useState([]);
  const [livePayments, setLivePayments] = useState([]);

  const [prodQuery, setProdQuery] = useState({ search: '', categoryId: 'all', stockState: 'all', status: 'all', page: 1 });
  const [invQuery, setInvQuery] = useState({ search: '', categoryId: 'all', stockState: 'all', page: 1 });
  const [ordQuery, setOrdQuery] = useState({ search: '', status: 'all', paymentStatus: 'all', page: 1 });
  const [custQuery, setCustQuery] = useState({ search: '', status: 'all', page: 1 });
  const [payQuery, setPayQuery] = useState({ search: '', status: 'all', method: 'all', page: 1 });

  const [prodPagination, setProdPagination] = useState(DEFAULT_PAGE);
  const [invPagination, setInvPagination] = useState(DEFAULT_PAGE);
  const [ordPagination, setOrdPagination] = useState(DEFAULT_PAGE);
  const [custPagination, setCustPagination] = useState(DEFAULT_PAGE);
  const [payPagination, setPayPagination] = useState(DEFAULT_PAGE);

  const [loading, setLoading] = useState(!isDemo);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Shared Modals, In-Page Product Editor & Confirmation State
  const [catFormOpen, setCatFormOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [viewingCat, setViewingCat] = useState(null);

  const [prodEditorOpen, setProdEditorOpen] = useState(false);
  const [editingProd, setEditingProd] = useState(null);
  const [viewingProd, setViewingProd] = useState(null);
  const [stockTarget, setStockTarget] = useState(null);

  const [viewingOrder, setViewingOrder] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [loadingCustOrders, setLoadingCustOrders] = useState(false);
  const [viewingPayment, setViewingPayment] = useState(null);

  const [confirmState, setConfirmState] = useState(null);

  // Clear stale modals/state/blobs when switching between Demo and Live mode
  useEffect(() => {
    revokeAllDemoBlobs();
    setTab('overview');
    setDrawerOpen(false);
    setGlobalQuery('');
    setSearchFocused(false);
    setCatFormOpen(false);
    setEditingCat(null);
    setViewingCat(null);
    setProdEditorOpen(false);
    setEditingProd(null);
    setViewingProd(null);
    setStockTarget(null);
    setViewingOrder(null);
    setViewingCustomer(null);
    setViewingPayment(null);
    setConfirmState(null);
    setError('');
    setProdQuery({ search: '', categoryId: 'all', stockState: 'all', status: 'all', page: 1 });
    setInvQuery({ search: '', categoryId: 'all', stockState: 'all', page: 1 });
    setOrdQuery({ search: '', status: 'all', paymentStatus: 'all', page: 1 });
    setCustQuery({ search: '', status: 'all', page: 1 });
    setPayQuery({ search: '', status: 'all', method: 'all', page: 1 });
    if (mode === 'demo') {
      setDemoState(createInitialDemoState());
      setDemoDatasetMode('sample');
      setLoading(false);
    }
  }, [mode, revokeAllDemoBlobs]);

  const buildQs = (entries) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(entries)) {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') sp.set(k, String(v));
    }
    return sp.toString();
  };

  const fetchLiveProducts = useCallback(async (q = prodQuery) => {
    if (isDemo) return;
    const qs = buildQs({ ...q, limit: 12 });
    const res = await apiRequest(`/api/v1/admin/products?${qs}`);
    setLiveProducts(res?.data?.products || []);
    if (res?.pagination) setProdPagination(res.pagination);
  }, [isDemo, prodQuery]);

  const fetchLiveInventory = useCallback(async (q = invQuery) => {
    if (isDemo) return;
    const qs = buildQs({ ...q, sort: 'stock_asc', limit: 12 });
    const res = await apiRequest(`/api/v1/admin/products?${qs}`);
    setLiveInvProducts(res?.data?.products || []);
    if (res?.pagination) setInvPagination(res.pagination);
  }, [isDemo, invQuery]);

  const fetchLiveOrders = useCallback(async (q = ordQuery) => {
    if (isDemo) return;
    const qs = buildQs({ ...q, limit: 12 });
    const res = await apiRequest(`/api/v1/admin/orders?${qs}`);
    setLiveOrders(res?.data?.orders || []);
    if (res?.pagination) setOrdPagination(res.pagination);
  }, [isDemo, ordQuery]);

  const fetchLiveCustomers = useCallback(async (q = custQuery) => {
    if (isDemo) return;
    const qs = buildQs({ ...q, limit: 12 });
    const res = await apiRequest(`/api/v1/admin/customers?${qs}`);
    setLiveCustomers(res?.data?.customers || []);
    if (res?.pagination) setCustPagination(res.pagination);
  }, [isDemo, custQuery]);

  const fetchLivePayments = useCallback(async (q = payQuery) => {
    if (isDemo) return;
    const qs = buildQs({ ...q, limit: 12 });
    const res = await apiRequest(`/api/v1/admin/payments?${qs}`);
    setLivePayments(res?.data?.payments || []);
    if (res?.pagination) setPayPagination(res.pagination);
  }, [isDemo, payQuery]);

  const loadLiveData = useCallback(async () => {
    if (isDemo) return;
    setLoading(true);
    setError('');
    try {
      const [dashRes, catRes] = await Promise.all([
        apiRequest('/api/v1/admin/dashboard'),
        apiRequest('/api/v1/admin/categories'),
        fetchLiveProducts(),
        fetchLiveInventory(),
        fetchLiveOrders(),
        fetchLiveCustomers(),
        fetchLivePayments(),
      ]);
      setLiveStats(dashRes?.data?.stats || null);
      setLiveRecentOrders(dashRes?.data?.recentOrders || []);
      setLiveCategories(catRes?.data?.categories || []);
    } catch (err) {
      setError(err.message || 'Could not load Admin dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [isDemo, fetchLiveProducts, fetchLiveInventory, fetchLiveOrders, fetchLiveCustomers, fetchLivePayments]);

  const liveInitRef = useRef(false);
  useEffect(() => {
    if (isDemo) {
      liveInitRef.current = false;
      return;
    }
    if (!liveInitRef.current) {
      liveInitRef.current = true;
      loadLiveData();
    }
  }, [isDemo, loadLiveData]);

  // Refetch server-side paginated lists when query/filters change in Live mode only
  useEffect(() => {
    if (isDemo || !liveInitRef.current) return;
    const t = setTimeout(() => { fetchLiveProducts(prodQuery).catch((e) => showToast(e.message, 'error')); }, 180);
    return () => clearTimeout(t);
  }, [isDemo, prodQuery, fetchLiveProducts, showToast]);

  useEffect(() => {
    if (isDemo || !liveInitRef.current) return;
    const t = setTimeout(() => { fetchLiveInventory(invQuery).catch((e) => showToast(e.message, 'error')); }, 180);
    return () => clearTimeout(t);
  }, [isDemo, invQuery, fetchLiveInventory, showToast]);

  useEffect(() => {
    if (isDemo || !liveInitRef.current) return;
    const t = setTimeout(() => { fetchLiveOrders(ordQuery).catch((e) => showToast(e.message, 'error')); }, 180);
    return () => clearTimeout(t);
  }, [isDemo, ordQuery, fetchLiveOrders, showToast]);

  useEffect(() => {
    if (isDemo || !liveInitRef.current) return;
    const t = setTimeout(() => { fetchLiveCustomers(custQuery).catch((e) => showToast(e.message, 'error')); }, 180);
    return () => clearTimeout(t);
  }, [isDemo, custQuery, fetchLiveCustomers, showToast]);

  useEffect(() => {
    if (isDemo || !liveInitRef.current) return;
    const t = setTimeout(() => { fetchLivePayments(payQuery).catch((e) => showToast(e.message, 'error')); }, 180);
    return () => clearTimeout(t);
  }, [isDemo, payQuery, fetchLivePayments, showToast]);

  // Derived unified view-model for Demo vs Live mode
  const categories = useMemo(
    () => (isDemo ? enrichCategoriesWithCounts(demoState.categories, demoState.products) : liveCategories),
    [isDemo, demoState.categories, demoState.products, liveCategories]
  );

  const products = isDemo ? demoState.products : liveProducts;
  const orders = isDemo ? demoState.orders : liveOrders;

  const customers = useMemo(
    () => (isDemo ? enrichCustomersWithOrders(demoState.customers, demoState.orders) : liveCustomers),
    [isDemo, demoState.customers, demoState.orders, liveCustomers]
  );

  const payments = useMemo(
    () => (isDemo ? derivePaymentsFromOrders(demoState.orders) : livePayments),
    [isDemo, demoState.orders, livePayments]
  );

  const stats = useMemo(() => {
    if (isDemo) {
      return computeAdminStats(demoState.categories, demoState.products, demoState.customers, demoState.orders);
    }
    return (
      liveStats || {
        totalProducts: 0,
        activeProducts: 0,
        archivedProducts: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
        totalCategories: 0,
        allCategories: 0,
        archivedCategories: 0,
        totalCustomers: 0,
        totalOrders: 0,
        pendingOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        simulatedPaidOrderValue: 0,
        paidOrdersCount: 0,
        pendingPaymentsCount: 0,
        failedPaymentsCount: 0,
        refundedPaymentsCount: 0,
        refundedAmount: 0,
        statusBreakdown: {},
        paymentMethodBreakdown: [],
      }
    );
  }, [isDemo, demoState, liveStats]);

  const recentOrders = isDemo ? demoState.orders.slice(0, 6) : liveRecentOrders;
  const profile = isDemo ? demoState.adminProfile : user;
  const settings = isDemo ? demoState.settings : DEMO_STORE_SETTINGS;

  // Always derive the open OrderDetailModal from the latest state so status,
  // payment badge, stock flags, and timeline can never go stale.
  const activeViewingOrder = useMemo(() => {
    if (!viewingOrder) return null;
    const latest =
      orders.find((o) => o.id === viewingOrder.id) ||
      recentOrders.find((o) => o.id === viewingOrder.id) ||
      customerOrders.find((o) => o.id === viewingOrder.id);
    if (!latest) return viewingOrder;
    return {
      ...viewingOrder,
      ...latest,
      customer: latest.customer || viewingOrder.customer,
    };
  }, [viewingOrder, orders, recentOrders, customerOrders]);

  // Demo Controls
  function handleResetDemo() {
    revokeAllDemoBlobs();
    setDemoState(createInitialDemoState());
    setDemoDatasetMode('sample');
    setProdEditorOpen(false);
    setEditingProd(null);
    setViewingOrder(null);
    setViewingProd(null);
    setViewingCustomer(null);
    setViewingPayment(null);
    showToast('Demo sandbox reset to initial Cartora sample data.', 'info');
  }

  function handleSwitchDemoDataset(nextMode) {
    revokeAllDemoBlobs();
    setDemoDatasetMode(nextMode);
    setDemoState(nextMode === 'empty' ? createEmptyDemoState() : createInitialDemoState());
    setProdEditorOpen(false);
    setEditingProd(null);
    setViewingOrder(null);
    setViewingProd(null);
    setViewingCustomer(null);
    setViewingPayment(null);
    showToast(
      nextMode === 'empty'
        ? 'Empty zero-data state enabled for Demo inspection.'
        : 'Sample fictional Cartora dataset loaded.',
      'info'
    );
  }

  async function handleExitOrLogout() {
    if (isDemo) {
      navigate('/');
      return;
    }
    await logout();
    showToast('Signed out from Admin.', 'info');
    navigate('/');
  }

  // Category Handlers
  function openNewCategory() {
    setEditingCat(null);
    setCatFormOpen(true);
  }

  function openEditCategory(cat) {
    setEditingCat(cat);
    setCatFormOpen(true);
  }

  async function handleSaveCategory(payload) {
    if (isDemo) {
      const normalized = payload.name.toLowerCase();
      const duplicate = demoState.categories.some(
        (c) => c.name.toLowerCase() === normalized && c.id !== editingCat?.id
      );
      if (duplicate) {
        showToast('A demo category with this name already exists.', 'error');
        return;
      }
      setDemoState((prev) => {
        if (!editingCat) {
          const newCat = {
            id: `demo-cat-${Date.now()}`,
            name: payload.name,
            description: payload.description,
            isActive: true,
            createdAt: new Date().toISOString(),
          };
          return { ...prev, categories: [...prev.categories, newCat] };
        }
        return {
          ...prev,
          categories: prev.categories.map((c) => (c.id === editingCat.id ? { ...c, ...payload } : c)),
          products: prev.products.map((p) =>
            p.category?.id === editingCat.id ? { ...p, category: { ...p.category, name: payload.name } } : p
          ),
        };
      });
      setCatFormOpen(false);
      showToast('Demo changes applied successfully. No real store records were modified.', 'success');
      return;
    }

    setBusy(true);
    try {
      if (!editingCat) {
        await apiRequest('/api/v1/admin/categories', { method: 'POST', body: payload });
        showToast('Category created.', 'success');
      } else {
        await apiRequest(`/api/v1/admin/categories/${encodeURIComponent(editingCat.id)}`, {
          method: 'PATCH',
          body: payload,
        });
        showToast('Category updated.', 'success');
      }
      setCatFormOpen(false);
      await loadLiveData();
    } catch (err) {
      showToast(err.message || 'Could not save category.', 'error');
    } finally {
      setBusy(false);
    }
  }

  function requestCategoryArchiveToggle(cat) {
    const archiving = cat.isActive !== false;
    setConfirmState({
      title: archiving ? `Archive "${cat.name}"?` : `Restore "${cat.name}"?`,
      message: archiving
        ? isDemo
          ? 'This simulated action archives the category in Demo Mode if no active products are assigned. No real records change.'
          : 'Categories with active assigned products cannot be archived. You can restore it later.'
        : isDemo
        ? 'Restore this category to active status inside Demo Mode.'
        : 'Restore this category so it appears in the active catalog again.',
      confirmLabel: archiving ? 'Archive Category' : 'Restore Category',
      confirmTone: archiving ? 'danger' : 'primary',
      onConfirm: async () => {
        if (isDemo) {
          const activeCount = demoState.products.filter(
            (p) => (p.category?.id || p.categoryId) === cat.id && p.isActive !== false
          ).length;
          if (archiving && activeCount > 0) {
            showToast(
              `Cannot archive demo category while ${activeCount} active product${activeCount === 1 ? ' is' : 's are'} assigned.`,
              'error'
            );
            setConfirmState(null);
            return;
          }
          setDemoState((prev) => ({
            ...prev,
            categories: prev.categories.map((c) => (c.id === cat.id ? { ...c, isActive: !archiving } : c)),
          }));
          setConfirmState(null);
          showToast('Demo changes applied successfully. No real store records were modified.', 'success');
          return;
        }
        setBusy(true);
        try {
          await apiRequest(`/api/v1/admin/categories/${encodeURIComponent(cat.id)}`, {
            method: 'PATCH',
            body: { isActive: !archiving },
          });
          showToast(archiving ? 'Category archived.' : 'Category restored.', 'success');
          setConfirmState(null);
          await loadLiveData();
        } catch (err) {
          showToast(err.message || 'Could not update category.', 'error');
        } finally {
          setBusy(false);
        }
      },
    });
  }

  // Product Handlers (opens full 2-column split AdminProductEditor inside workspace)
  function openNewProduct() {
    setEditingProd(null);
    setTab('products');
    setProdEditorOpen(true);
  }

  function openEditProduct(prod) {
    setEditingProd(prod);
    setTab('products');
    setProdEditorOpen(true);
  }

  function closeProductEditor() {
    setProdEditorOpen(false);
    setEditingProd(null);
  }

  async function handleSaveProduct(payload) {
    if (isDemo) {
      const { nextState, savedProduct, error: saveError } = applyDemoProductSave(demoState, editingProd, payload);
      if (saveError) {
        showToast(saveError, 'error');
        return;
      }
      if (payload.previewImageUrl?.startsWith('blob:') && !payload.removeImage) {
        savedBlobUrlsRef.current.add(payload.previewImageUrl);
      }
      setDemoState(nextState);
      if (viewingProd?.id === savedProduct?.id && savedProduct) {
        setViewingProd(savedProduct);
      }
      revokeUnreferencedDemoBlobs(nextState);
      setProdEditorOpen(false);
      setEditingProd(null);
      showToast('Demo changes applied successfully. No real store records were modified.', 'success');
      return;
    }

    setBusy(true);
    try {
      const apiBody = {
        name: payload.name,
        brand: payload.brand,
        categoryId: payload.categoryId,
        description: payload.description,
        unit: payload.unit,
        price: payload.price,
        stock: payload.stock,
        isActive: payload.isActive,
      };
      if (!editingProd) {
        await apiRequest('/api/v1/admin/products', { method: 'POST', body: apiBody });
        showToast('Product created.', 'success');
      } else {
        await apiRequest(`/api/v1/admin/products/${encodeURIComponent(editingProd.id)}`, {
          method: 'PATCH',
          body: apiBody,
        });
        showToast('Product updated.', 'success');
      }
      setProdEditorOpen(false);
      setEditingProd(null);
      await loadLiveData();
    } catch (err) {
      showToast(err.message || 'Could not save product.', 'error');
    } finally {
      setBusy(false);
    }
  }

  function requestProductArchiveToggle(prod) {
    const archiving = prod.isActive !== false;
    setConfirmState({
      title: archiving ? `Archive "${prod.name}"?` : `Restore "${prod.name}"?`,
      message: archiving
        ? isDemo
          ? 'This simulated action archives the product in Demo Mode (permanent deletion is disabled by Cartora policy).'
          : 'Archived products are hidden from customers while preserving historical order snapshots.'
        : isDemo
        ? 'Restore this product to active status inside Demo Mode.'
        : 'Make this product visible in the active Cartora storefront again.',
      confirmLabel: archiving ? 'Archive Product' : 'Restore Product',
      confirmTone: archiving ? 'danger' : 'primary',
      onConfirm: async () => {
        if (isDemo) {
          setDemoState((prev) => ({
            ...prev,
            products: prev.products.map((p) => (p.id === prod.id ? { ...p, isActive: !archiving } : p)),
          }));
          setConfirmState(null);
          showToast('Demo changes applied successfully. No real store records were modified.', 'success');
          return;
        }
        setBusy(true);
        try {
          await apiRequest(`/api/v1/admin/products/${encodeURIComponent(prod.id)}`, {
            method: 'PATCH',
            body: { isActive: !archiving },
          });
          showToast(archiving ? 'Product archived.' : 'Product restored.', 'success');
          setConfirmState(null);
          await loadLiveData();
        } catch (err) {
          showToast(err.message || 'Could not update product.', 'error');
        } finally {
          setBusy(false);
        }
      },
    });
  }

  async function handleSaveStock(prod, nextStock) {
    if (isDemo) {
      setDemoState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === prod.id ? { ...p, stock: nextStock } : p)),
      }));
      setStockTarget(null);
      showToast(`Demo stock updated to ${nextStock} units. No real inventory was modified.`, 'success');
      return;
    }
    setBusy(true);
    try {
      await apiRequest(`/api/v1/admin/products/${encodeURIComponent(prod.id)}`, {
        method: 'PATCH',
        body: { stock: nextStock },
      });
      setStockTarget(null);
      showToast(`Stock updated to ${nextStock} units.`, 'success');
      await loadLiveData();
    } catch (err) {
      showToast(err.message || 'Could not update stock.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleImageUpload(prod, e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isDemo) return;
    const formData = new FormData();
    formData.append('image', file);
    formData.append('alt', prod.name);
    setBusy(true);
    try {
      const res = await apiRequest(`/api/v1/admin/products/${encodeURIComponent(prod.id)}/images`, {
        method: 'POST',
        body: formData,
        isFormData: true,
      });
      if (res?.data?.product) {
        setEditingProd(res.data.product);
      }
      showToast('Product image uploaded.', 'success');
      await loadLiveData();
    } catch (err) {
      showToast(err.message || 'Image upload failed (verify Cloudinary configuration).', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleImageDelete(prod, idx) {
    if (isDemo) return;
    setBusy(true);
    try {
      const res = await apiRequest(`/api/v1/admin/products/${encodeURIComponent(prod.id)}/images/${idx}`, {
        method: 'DELETE',
      });
      if (res?.data?.product) {
        setEditingProd(res.data.product);
      }
      showToast('Image removed.', 'info');
      await loadLiveData();
    } catch (err) {
      showToast(err.message || 'Could not remove image.', 'error');
    } finally {
      setBusy(false);
    }
  }

  // Order Status Transitions (with confirmation & Demo stock/refund simulation)
  function requestOrderStatusChange(order, nextStatus) {
    setConfirmState({
      title: `${nextStatus === 'Cancelled' ? 'Cancel' : 'Update'} Order ${order.orderNumber}?`,
      message:
        nextStatus === 'Cancelled'
          ? isDemo
            ? 'This simulated cancellation restores eligible demo stock once and marks paid prepaid orders as simulated Refunded. Unpaid COD orders remain unpaid.'
            : 'Cancelling restores eligible stock once and marks paid prepaid orders as simulated Refunded.'
          : isDemo
          ? `Simulate moving order ${order.orderNumber} from "${order.status}" to "${nextStatus}" inside Demo Mode.`
          : `Move order ${order.orderNumber} from "${order.status}" to "${nextStatus}".`,
      confirmLabel: nextStatus === 'Cancelled' ? 'Cancel Order' : `Move to ${nextStatus}`,
      confirmTone: nextStatus === 'Cancelled' ? 'danger' : 'primary',
      onConfirm: async () => {
        if (isDemo) {
          const { nextState, updatedOrder, error: txError } = applyDemoOrderTransition(
            demoState,
            order.id,
            nextStatus,
            new Date().toISOString()
          );
          if (txError) {
            showToast(txError, 'error');
            setConfirmState(null);
            return;
          }
          setDemoState(nextState);
          if (viewingOrder?.id === order.id && updatedOrder) {
            setViewingOrder(updatedOrder);
          }
          setConfirmState(null);
          showToast('Demo changes applied successfully. No real store records were modified.', 'success');
          return;
        }

        setBusy(true);
        try {
          const res = await apiRequest(`/api/v1/admin/orders/${encodeURIComponent(order.id)}/status`, {
            method: 'PATCH',
            body: { status: nextStatus },
          });
          if (viewingOrder?.id === order.id && res?.data?.order) {
            setViewingOrder({ ...res.data.order, customer: viewingOrder.customer });
          }
          setConfirmState(null);
          showToast(`Order moved to ${nextStatus}.`, 'success');
          await loadLiveData();
        } catch (err) {
          showToast(err.message || 'Could not update order status.', 'error');
        } finally {
          setBusy(false);
        }
      },
    });
  }

  // Customer Details Handler
  async function handleInspectCustomer(cust) {
    setViewingCustomer(cust);
    if (isDemo) {
      setCustomerOrders(demoState.orders.filter((o) => o.userId === cust.id || o.customer?.id === cust.id));
      setLoadingCustOrders(false);
      return;
    }
    setLoadingCustOrders(true);
    setCustomerOrders([]);
    try {
      const res = await apiRequest(`/api/v1/admin/customers/${encodeURIComponent(cust.id)}`);
      setCustomerOrders(res?.data?.orders || []);
    } catch (err) {
      showToast(err.message || 'Could not load customer order history.', 'error');
    } finally {
      setLoadingCustOrders(false);
    }
  }

  // Profile Handlers
  async function handleUpdateProfileName(newName) {
    if (isDemo) {
      setDemoState((prev) => ({
        ...prev,
        adminProfile: { ...prev.adminProfile, name: newName },
      }));
      showToast('Demo profile updated in sandbox state. No real Admin account was changed.', 'success');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/api/v1/auth/me', { method: 'PATCH', body: { name: newName } });
      await refreshUser();
      showToast('Admin profile updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadProfileAvatar(file) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Choose a supported image file (JPEG, PNG, or WebP).', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size must be 5 MB or less.', 'error');
      return;
    }
    if (isDemo) {
      const previewUrl = URL.createObjectURL(file);
      setDemoState((prev) => {
        const oldUrl = prev.adminProfile?.previewAvatarUrl;
        if (oldUrl && oldUrl.startsWith('blob:')) URL.revokeObjectURL(oldUrl);
        return {
          ...prev,
          adminProfile: { ...prev.adminProfile, previewAvatarUrl: previewUrl },
        };
      });
      showToast('Demo profile photo previewed locally (never uploaded to Cloudinary).', 'success');
      return;
    }
    const formData = new FormData();
    formData.append('image', file);
    setBusy(true);
    try {
      await apiRequest('/api/v1/auth/me/avatar', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });
      await refreshUser();
      showToast('Profile photo updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not upload photo (Cloudinary may not be configured).', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveProfileAvatar() {
    if (isDemo) {
      setDemoState((prev) => {
        const oldUrl = prev.adminProfile?.previewAvatarUrl;
        if (oldUrl && oldUrl.startsWith('blob:')) URL.revokeObjectURL(oldUrl);
        return {
          ...prev,
          adminProfile: { ...prev.adminProfile, previewAvatarUrl: '' },
        };
      });
      showToast('Demo profile photo removed.', 'info');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/api/v1/auth/me/avatar', { method: 'DELETE' });
      await refreshUser();
      showToast('Profile photo removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove photo.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePassword(payload, onSuccess) {
    if (isDemo) {
      showToast('Password changes are unavailable in Admin Demo Mode.', 'info');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/api/v1/auth/change-password', { method: 'POST', body: payload });
      onSuccess?.();
      showToast('Password updated. Please sign in again.', 'success');
      await logout();
      navigate('/admin/login');
    } catch (err) {
      showToast(err.message || 'Could not update password.', 'error');
    } finally {
      setBusy(false);
    }
  }

  function selectTab(nextTab) {
    setTab(nextTab);
    setProdEditorOpen(false);
    setEditingProd(null);
    setDrawerOpen(false);
  }

  // Global quick-jump search across modules and already-loaded (mode-scoped) records
  const quickResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    for (const item of NAV_TABS) {
      if (item.label.toLowerCase().includes(q)) {
        results.push({ type: 'Module', label: item.label, sub: 'Jump to section', action: () => selectTab(item.id) });
      }
    }
    for (const p of products) {
      if (`${p.name} ${p.brand || ''} ${p.category?.name || ''}`.toLowerCase().includes(q)) {
        results.push({
          type: 'Product',
          label: p.name,
          sub: p.category?.name || 'Catalog',
          action: () => { selectTab('products'); setViewingProd(p); },
        });
      }
      if (results.length >= 8) break;
    }
    for (const o of orders) {
      if (`${o.orderNumber} ${o.customer?.name || ''}`.toLowerCase().includes(q)) {
        results.push({
          type: 'Order',
          label: o.orderNumber,
          sub: o.customer?.name || o.status,
          action: () => { selectTab('orders'); setViewingOrder(o); },
        });
      }
      if (results.length >= 10) break;
    }
    for (const c of customers) {
      if (`${c.name} ${c.email || ''}`.toLowerCase().includes(q)) {
        results.push({
          type: 'Customer',
          label: c.name,
          sub: c.email || 'Account',
          action: () => { selectTab('customers'); handleInspectCustomer(c); },
        });
      }
      if (results.length >= 12) break;
    }
    return results.slice(0, 7);
  }, [globalQuery, products, orders, customers]);

  const activeNavLabel = prodEditorOpen
    ? editingProd
      ? 'Edit Product'
      : 'Add Product'
    : NAV_TABS.find((t) => t.id === tab)?.label || 'Dashboard';

  const profileName = profile?.name || (isDemo ? 'Demo Evaluator' : 'Admin');
  const profileAvatarUrl = !isDemo ? profile?.avatar?.url || '' : '';
  const profilePreviewUrl = isDemo ? profile?.previewAvatarUrl || '' : '';

  const navItems = (
    <div className="admin-nav-wrap">
      <nav className="admin-nav" aria-label="Admin sections">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="admin-nav-group">
            <span className="admin-nav-group-label">{group.label}</span>
            {group.items.map((t) => {
              const Icon = t.icon;
              const isActive = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={isActive ? 'active' : ''}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => selectTab(t.id)}
                >
                  <Icon size={17} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        ))}
        <div className="admin-nav-divider" />
        <Link to="/shop" onClick={() => setDrawerOpen(false)}>
          <Store size={17} />
          <span>Back to Store</span>
        </Link>
        {isDemo && (
          <button type="button" onClick={() => { handleResetDemo(); setDrawerOpen(false); }}>
            <RefreshCw size={17} />
            <span>Reset Demo Data</span>
          </button>
        )}
      </nav>
      <div className="admin-nav-footer">
        <button type="button" className="admin-exit-btn" onClick={handleExitOrLogout}>
          <LogOut size={17} />
          <span>{isDemo ? 'Exit Demo' : 'Logout'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <BrandWordmark to="/" />
          <p className="field-hint" style={{ marginTop: '0.35rem' }}>
            {isDemo ? 'Admin Demo Sandbox' : `Signed in as ${user?.name || 'Admin'}`}
          </p>
        </div>
        {navItems}
      </aside>

      <div className="admin-main-col">
        <header className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', minWidth: 0 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation menu"
            >
              <Menu size={20} />
            </button>
            <div style={{ minWidth: 0 }}>
              <strong className="admin-topbar-title">
                {isDemo ? `Cartora Admin Demo · ${activeNavLabel}` : `Cartora Admin · ${activeNavLabel}`}
              </strong>
            </div>
          </div>

          <div className="admin-topbar-search">
            <Search size={15} className="admin-topbar-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="input"
              placeholder="Quick jump: module, product, order…"
              value={globalQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
              onChange={(e) => setGlobalQuery(e.target.value)}
              aria-label="Quick search across Admin workspace"
            />
            {searchFocused && globalQuery.trim() && (
              <div className="admin-topbar-search-results" role="listbox">
                {quickResults.length === 0 ? (
                  <p className="field-hint" style={{ padding: '0.6rem 0.75rem' }}>
                    No matches for “{globalQuery.trim()}”.
                  </p>
                ) : (
                  quickResults.map((res, idx) => (
                    <button
                      key={`${res.type}-${res.label}-${idx}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        res.action();
                        setGlobalQuery('');
                        setSearchFocused(false);
                      }}
                    >
                      <span className="status-label status-info">{res.type}</span>
                      <span className="admin-search-res-text">
                        <strong>{res.label}</strong>
                        <span className="field-hint">{res.sub}</span>
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="admin-topbar-actions">
            <Link to="/shop" className="btn btn-ghost btn-sm admin-hide-xs" title="Open Storefront">
              <Store size={15} /> Storefront
            </Link>
            <button
              type="button"
              className="admin-profile-chip"
              onClick={() => selectTab('profile')}
              title="View Admin Profile"
            >
              <UserAvatar
                name={profileName}
                imageUrl={profileAvatarUrl}
                previewUrl={profilePreviewUrl}
                variant="sm"
              />
              <span className="admin-profile-meta admin-hide-xs">
                <strong>{profileName}</strong>
                <span className="field-hint">{isDemo ? 'Demo Sandbox' : 'Admin'}</span>
              </span>
            </button>
          </div>
        </header>

        <main className="admin-content">
          {isDemo && (
            <div className="admin-demo-bar" role="status">
              <div className="admin-demo-bar-text">
                <Info size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <span>
                  Admin Demo Mode — Explore administrative features using isolated sample data. Changes are simulated and do not affect real store records.
                </span>
              </div>
              <div className="admin-demo-bar-actions">
                <button
                  type="button"
                  className={`btn btn-sm ${demoDatasetMode === 'sample' ? 'btn-soft' : 'btn-ghost'}`}
                  onClick={() => handleSwitchDemoDataset('sample')}
                >
                  Sample Data
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${demoDatasetMode === 'empty' ? 'btn-soft' : 'btn-ghost'}`}
                  onClick={() => handleSwitchDemoDataset('empty')}
                >
                  Empty State
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleResetDemo} title="Reset demo sandbox">
                  <RefreshCw size={14} /> Reset
                </button>
                <Link to="/admin/login" className="btn btn-primary btn-sm">
                  Admin Login
                </Link>
              </div>
            </div>
          )}

          {loading ? (
            <div className="metric-grid">
              {[1, 2, 3, 4].map((k) => (
                <div key={k} className="skeleton" style={{ height: '108px', borderRadius: '18px' }} />
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={loadLiveData} />
          ) : (
            <>
              {tab === 'overview' && (
                <OverviewSection
                  isDemo={isDemo}
                  profile={profile}
                  stats={stats}
                  categories={categories}
                  products={products}
                  orders={orders}
                  recentOrders={recentOrders}
                  onNavigateTab={selectTab}
                  onAddProduct={openNewProduct}
                  onAddCategory={openNewCategory}
                  onViewProduct={setViewingProd}
                  onEditProduct={openEditProduct}
                  onUpdateStock={setStockTarget}
                  onInspectOrder={setViewingOrder}
                />
              )}

              {tab === 'products' && (
                prodEditorOpen ? (
                  <AdminProductEditor
                    product={editingProd}
                    categories={categories}
                    isDemo={isDemo}
                    busy={busy}
                    onSave={handleSaveProduct}
                    onUploadImage={handleImageUpload}
                    onDeleteImage={handleImageDelete}
                    onCancel={closeProductEditor}
                  />
                ) : (
                  <ProductsSection
                    isDemo={isDemo}
                    products={products}
                    categories={categories}
                    busy={busy}
                    onAdd={openNewProduct}
                    onView={setViewingProd}
                    onEdit={openEditProduct}
                    onArchiveToggle={requestProductArchiveToggle}
                    onUpdateStock={setStockTarget}
                    serverQuery={!isDemo ? prodQuery : undefined}
                    onServerQueryChange={!isDemo ? (patch) => setProdQuery((q) => ({ ...q, ...patch })) : undefined}
                    pagination={!isDemo ? prodPagination : undefined}
                  />
                )
              )}

              {tab === 'categories' && (
                <CategoriesSection
                  isDemo={isDemo}
                  categories={categories}
                  busy={busy}
                  onAdd={openNewCategory}
                  onView={setViewingCat}
                  onEdit={openEditCategory}
                  onArchiveToggle={requestCategoryArchiveToggle}
                />
              )}

              {tab === 'inventory' && (
                <InventorySection
                  isDemo={isDemo}
                  stats={stats}
                  products={isDemo ? products : liveInvProducts}
                  categories={categories}
                  onUpdateStock={setStockTarget}
                  serverQuery={!isDemo ? invQuery : undefined}
                  onServerQueryChange={!isDemo ? (patch) => setInvQuery((q) => ({ ...q, ...patch })) : undefined}
                  pagination={!isDemo ? invPagination : undefined}
                />
              )}

              {tab === 'orders' && (
                <OrdersSection
                  isDemo={isDemo}
                  stats={stats}
                  orders={orders}
                  busy={busy}
                  onInspectOrder={setViewingOrder}
                  onRequestStatusChange={requestOrderStatusChange}
                  serverQuery={!isDemo ? ordQuery : undefined}
                  onServerQueryChange={!isDemo ? (patch) => setOrdQuery((q) => ({ ...q, ...patch })) : undefined}
                  pagination={!isDemo ? ordPagination : undefined}
                />
              )}

              {tab === 'customers' && (
                <CustomersSection
                  isDemo={isDemo}
                  customers={customers}
                  onInspectCustomer={handleInspectCustomer}
                  serverQuery={!isDemo ? custQuery : undefined}
                  onServerQueryChange={!isDemo ? (patch) => setCustQuery((q) => ({ ...q, ...patch })) : undefined}
                  pagination={!isDemo ? custPagination : undefined}
                />
              )}

              {tab === 'payments' && (
                <PaymentsSection
                  isDemo={isDemo}
                  stats={stats}
                  payments={payments}
                  onInspectPayment={setViewingPayment}
                  serverQuery={!isDemo ? payQuery : undefined}
                  onServerQueryChange={!isDemo ? (patch) => setPayQuery((q) => ({ ...q, ...patch })) : undefined}
                  pagination={!isDemo ? payPagination : undefined}
                />
              )}

              {tab === 'settings' && (
                <SettingsSection
                  isDemo={isDemo}
                  settings={settings}
                  demoDatasetMode={demoDatasetMode}
                  onSwitchEmptyDemo={handleSwitchDemoDataset}
                  onResetDemo={handleResetDemo}
                />
              )}

              {tab === 'profile' && (
                <ProfileSection
                  isDemo={isDemo}
                  profile={profile}
                  busy={busy}
                  onUpdateName={handleUpdateProfileName}
                  onUploadAvatar={handleUploadProfileAvatar}
                  onRemoveAvatar={handleRemoveProfileAvatar}
                  onChangePassword={handleChangePassword}
                  onExitOrLogout={handleExitOrLogout}
                />
              )}
            </>
          )}
        </main>
      </div>

      {drawerOpen && (
        <div className="drawer-backdrop left" onClick={() => setDrawerOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Admin navigation">
            <div className="drawer-header">
              <BrandWordmark to="/" />
              <button type="button" className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close admin menu">
                <X size={18} />
              </button>
            </div>
            <p className="field-hint">{isDemo ? 'Admin Demo Sandbox' : `Signed in as ${user?.name || 'Admin'}`}</p>
            {navItems}
          </div>
        </div>
      )}

      {/* Shared Mode-Aware Modals */}
      <CategoryFormModal
        open={catFormOpen}
        category={editingCat}
        isDemo={isDemo}
        busy={busy}
        onSave={handleSaveCategory}
        onClose={() => setCatFormOpen(false)}
      />

      <CategoryDetailModal
        category={viewingCat}
        products={products}
        isDemo={isDemo}
        onEdit={openEditCategory}
        onClose={() => setViewingCat(null)}
      />

      <ProductDetailModal
        product={viewingProd}
        isDemo={isDemo}
        onEdit={openEditProduct}
        onStock={setStockTarget}
        onClose={() => setViewingProd(null)}
      />

      <StockUpdateModal
        product={stockTarget}
        isDemo={isDemo}
        busy={busy}
        onSave={handleSaveStock}
        onClose={() => setStockTarget(null)}
      />

      <OrderDetailModal
        order={activeViewingOrder}
        isDemo={isDemo}
        busy={busy}
        onRequestStatusChange={requestOrderStatusChange}
        onClose={() => setViewingOrder(null)}
      />

      <CustomerDetailModal
        customer={viewingCustomer}
        orders={customerOrders}
        loadingOrders={loadingCustOrders}
        isDemo={isDemo}
        onInspectOrder={setViewingOrder}
        onClose={() => setViewingCustomer(null)}
      />

      <PaymentDetailModal
        payment={viewingPayment}
        isDemo={isDemo}
        onInspectOrder={setViewingOrder}
        onClose={() => setViewingPayment(null)}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        confirmTone={confirmState?.confirmTone || 'danger'}
        loading={busy}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
