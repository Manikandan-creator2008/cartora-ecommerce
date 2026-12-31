import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, Info } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { EmptyState, ErrorState, ProductGridSkeleton } from '../components/UiStates.jsx';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [isStaticPreview, setIsStaticPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const sort = searchParams.get('sort') || 'default';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const page = Number(searchParams.get('page')) || 1;
  const searchParam = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(searchParam);

  useEffect(() => {
    setSearchInput(searchParam);
  }, [searchParam]);

  const updateParam = useCallback(
    (updates) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([k, v]) => {
        if (v === '' || v === null || v === undefined || v === false) next.delete(k);
        else next.set(k, String(v));
      });
      if (!('page' in updates)) next.delete('page');
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== searchParam.trim()) {
        updateParam({ search: searchInput.trim() });
      }
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput, searchParam, updateParam]);

  useEffect(() => {
    let active = true;
    async function loadMeta() {
      try {
        const [catRes, brandRes] = await Promise.all([
          apiRequest('/api/v1/categories'),
          apiRequest('/api/v1/products/brands'),
        ]);
        if (!active) return;
        setCategories(catRes?.data?.categories || []);
        setBrands(brandRes?.data?.brands || []);
      } catch {
        // Non-blocking
      }
    }
    loadMeta();
    return () => {
      active = false;
    };
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (category) qs.set('category', category);
      if (brand) qs.set('brand', brand);
      if (searchParam) qs.set('search', searchParam);
      if (sort && sort !== 'default') qs.set('sort', sort);
      if (minPrice) qs.set('minPrice', minPrice);
      if (maxPrice) qs.set('maxPrice', maxPrice);
      if (inStock) qs.set('inStock', 'true');
      qs.set('page', String(page));
      qs.set('limit', '12');

      const res = await apiRequest(`/api/v1/products?${qs.toString()}`);
      setProducts(res?.data?.products || []);
      setPagination(res?.pagination || { page: 1, totalPages: 1, total: res?.data?.products?.length || 0 });
      setIsStaticPreview(Boolean(res?.data?.isStaticPreview));
    } catch (err) {
      setError(err.message || 'Could not load products.');
    } finally {
      setLoading(false);
    }
  }, [category, brand, searchParam, sort, minPrice, maxPrice, inStock, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function clearFilters() {
    setSearchInput('');
    setSearchParams({}, { replace: true });
    setDrawerOpen(false);
  }

  const hasActiveFilters = Boolean(category || brand || searchParam || minPrice || maxPrice || inStock || sort !== 'default');

  const filterContent = (
    <>
      <div className="filter-group">
        <h4>Categories</h4>
        <div className="filter-option-list">
          <button
            type="button"
            className={`filter-chip-btn ${!category ? 'active' : ''}`}
            onClick={() => updateParam({ category: '' })}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.id || c.name}
              type="button"
              className={`filter-chip-btn ${category === c.name ? 'active' : ''}`}
              onClick={() => updateParam({ category: c.name })}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h4>Brand</h4>
        <select
          className="select"
          value={brand}
          onChange={(e) => updateParam({ brand: e.target.value })}
          aria-label="Filter by brand"
        >
          <option value="">All Brands</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <h4>Price range (₹)</h4>
        <div className="form-grid-2" style={{ gap: '0.5rem' }}>
          <input
            type="number"
            min="0"
            placeholder="Min"
            className="input"
            value={minPrice}
            onChange={(e) => updateParam({ minPrice: e.target.value })}
            aria-label="Minimum price"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            className="input"
            value={maxPrice}
            onChange={(e) => updateParam({ maxPrice: e.target.value })}
            aria-label="Maximum price"
          />
        </div>
      </div>

      <div className="filter-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 500 }}>
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateParam({ inStock: e.target.checked })}
          />
          In stock only
        </label>
      </div>

      {hasActiveFilters && (
        <button type="button" className="btn btn-secondary btn-sm btn-block" onClick={clearFilters}>
          Clear all filters
        </button>
      )}
    </>
  );

  return (
    <div className="container page-section">
      <div className="page-title-row">
        <div>
          <h1>{category || 'All Products'}</h1>
          <p className="tabular">
            {loading ? 'Loading catalog…' : `${pagination.total} product${pagination.total === 1 ? '' : 's'} available in INR (₹)`}
          </p>
        </div>
      </div>

      {isStaticPreview && (
        <div className="notice notice-info" style={{ marginBottom: 'var(--space-5)' }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            Viewing the read-only static preview catalog. Guest cart works locally; connect MongoDB Atlas to enable Customer sign-in and simulated order placement.
          </span>
        </div>
      )}

      <div className="catalog-toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="search"
            className="input"
            placeholder="Search products or brands…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search products"
          />
        </div>

        <select
          className="select"
          style={{ width: 'auto', minWidth: '185px' }}
          value={sort}
          onChange={(e) => updateParam({ sort: e.target.value })}
          aria-label="Sort products"
        >
          <option value="default">Sort: Recommended</option>
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="name_asc">Name: A to Z</option>
          <option value="name_desc">Name: Z to A</option>
        </select>

        <button
          type="button"
          className="btn btn-secondary mobile-filter-trigger"
          onClick={() => setDrawerOpen(true)}
        >
          <SlidersHorizontal size={16} />
          Filters
        </button>
      </div>

      <div className="catalog-layout">
        <aside className="filters-sidebar" aria-label="Product filters">
          {filterContent}
        </aside>

        <div>
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadProducts} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching products"
              description="Try clearing a filter or adjusting your search terms to see more items."
              action={
                <button type="button" className="btn btn-primary" onClick={clearFilters}>
                  Reset filters
                </button>
              }
            />
          ) : (
            <>
              <div className="product-grid">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="pagination-row">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => updateParam({ page: page - 1 })}
                  >
                    Previous
                  </button>
                  <span className="tabular" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => updateParam({ page: page + 1 })}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {drawerOpen && (
        <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Filter products">
            <div className="drawer-header">
              <h3>Filters</h3>
              <button type="button" className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close filters">
                <X size={18} />
              </button>
            </div>
            <div className="form-stack">{filterContent}</div>
            <button type="button" className="btn btn-primary btn-block" onClick={() => setDrawerOpen(false)}>
              Show results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
