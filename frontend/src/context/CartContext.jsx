import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const GUEST_CART_KEY = 'cartora_guest_cart';

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Store ONLY { productId, quantity } — never prices, tokens, or PII.
    return parsed
      .filter((i) => typeof i?.productId === 'string' && Number.isInteger(Number(i?.quantity)) && Number(i.quantity) > 0)
      .map((i) => ({ productId: i.productId, quantity: Number(i.quantity) }));
  } catch {
    return [];
  }
}

function writeGuestCart(items) {
  try {
    const sanitized = items
      .filter((i) => typeof i?.productId === 'string' && Number.isInteger(Number(i?.quantity)) && Number(i.quantity) > 0)
      .map((i) => ({ productId: i.productId, quantity: Number(i.quantity) }));
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully.
  }
}

function clearGuestCart() {
  try {
    localStorage.removeItem(GUEST_CART_KEY);
  } catch {
    // Ignore storage errors.
  }
}

const EMPTY_CART = { items: [], subtotal: 0, payableTotal: 0, badgeCount: 0, hasIssues: false };

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, loading: authLoading, isCustomer } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());

  const hydrateGuestCart = useCallback(async (rawEntries) => {
    const entries = rawEntries ?? readGuestCart();
    if (entries.length === 0) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }

    setCartLoading(true);
    try {
      const results = await Promise.all(
        entries.map(async (entry) => {
          try {
            const res = await apiRequest(`/api/v1/products/${encodeURIComponent(entry.productId)}`);
            const p = res?.data?.product;
            if (!p) return null;
            const available = p.isActive !== false && p.stock >= entry.quantity && p.stock > 0;
            const issue =
              p.stock <= 0
                ? 'This product is out of stock.'
                : entry.quantity > p.stock
                ? `Only ${p.stock} available. Please adjust quantity.`
                : '';
            return {
              productId: p.id,
              name: p.name,
              brand: p.brand || '',
              categoryName: p.category?.name || '',
              unit: p.unit || '1 unit',
              primaryImage: p.primaryImage || p.images?.[0]?.url || '',
              illustrationKey: p.illustrationKey || '',
              unitPrice: p.price,
              quantity: entry.quantity,
              lineTotal: Number((p.price * entry.quantity).toFixed(2)),
              stock: p.stock,
              stockStatus: p.stockStatus,
              available,
              issue,
              isStaticPreview: Boolean(p.isStaticPreview),
            };
          } catch {
            return {
              productId: entry.productId,
              name: 'Unavailable product',
              brand: '',
              unit: '',
              primaryImage: '',
              illustrationKey: '',
              unitPrice: 0,
              quantity: entry.quantity,
              lineTotal: 0,
              stock: 0,
              available: false,
              issue: 'This product is no longer available.',
            };
          }
        })
      );

      const items = results.filter(Boolean);
      let subtotal = 0;
      let badgeCount = 0;
      let hasIssues = false;

      for (const item of items) {
        if (item.available) {
          subtotal += item.lineTotal;
          badgeCount += item.quantity;
        } else {
          hasIssues = true;
        }
      }

      const payload = {
        items,
        subtotal: Number(subtotal.toFixed(2)),
        payableTotal: Number(subtotal.toFixed(2)),
        badgeCount,
        hasIssues,
      };
      setCart(payload);
      return payload;
    } finally {
      setCartLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (isCustomer) {
      setCartLoading(true);
      try {
        const res = await apiRequest('/api/v1/cart');
        setCart(res?.data || EMPTY_CART);
        return res?.data || EMPTY_CART;
      } catch {
        setCart(EMPTY_CART);
        return EMPTY_CART;
      } finally {
        setCartLoading(false);
      }
    }
    if (!user) {
      return hydrateGuestCart();
    }
    // Admin does not hold a shopping cart.
    setCart(EMPTY_CART);
    return EMPTY_CART;
  }, [isCustomer, user, hydrateGuestCart]);

  const refreshWishlist = useCallback(async () => {
    if (!isCustomer) {
      setWishlistItems([]);
      setWishlistIds(new Set());
      return [];
    }
    try {
      const res = await apiRequest('/api/v1/wishlist');
      const items = res?.data?.items || [];
      setWishlistItems(items);
      setWishlistIds(new Set(items.map((i) => i.id)));
      return items;
    } catch {
      setWishlistItems([]);
      setWishlistIds(new Set());
      return [];
    }
  }, [isCustomer]);

  useEffect(() => {
    if (authLoading) return;
    refreshCart();
    refreshWishlist();
  }, [authLoading, user?.id, user?.role, refreshCart, refreshWishlist]);

  const mergeGuestCartOnCustomerLogin = useCallback(async () => {
    const guestItems = readGuestCart();
    if (guestItems.length === 0) return { merged: false, adjustments: [] };
    try {
      const res = await apiRequest('/api/v1/cart/merge', {
        method: 'POST',
        body: { items: guestItems },
      });
      // Clear localStorage ONLY after server confirms merge success.
      clearGuestCart();
      setCart({
        items: res?.data?.items || [],
        subtotal: res?.data?.subtotal || 0,
        payableTotal: res?.data?.payableTotal || 0,
        badgeCount: res?.data?.badgeCount || 0,
        hasIssues: Boolean(res?.data?.hasIssues),
      });
      return { merged: true, adjustments: res?.data?.adjustments || [] };
    } catch {
      return { merged: false, adjustments: [] };
    }
  }, []);

  const addToCart = useCallback(
    async (product, quantity = 1) => {
      const qty = Number(quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        throw new Error('Enter a valid whole-number quantity.');
      }
      if (isCustomer) {
        const res = await apiRequest('/api/v1/cart/items', {
          method: 'POST',
          body: { productId: product.id, quantity: qty },
        });
        setCart(res?.data || EMPTY_CART);
        return res?.data;
      }
      if (user?.role === 'Admin') {
        throw new Error('Admin accounts cannot add items to a shopping cart.');
      }
      // Guest cart stored in localStorage (product IDs + quantities only).
      const current = readGuestCart();
      const idx = current.findIndex((i) => i.productId === product.id);
      const nextQty = idx >= 0 ? current[idx].quantity + qty : qty;
      if (product.stock <= 0) {
        throw new Error('This product is out of stock.');
      }
      if (nextQty > product.stock) {
        throw new Error(`Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available.`);
      }
      if (idx >= 0) current[idx].quantity = nextQty;
      else current.push({ productId: product.id, quantity: nextQty });
      writeGuestCart(current);
      return hydrateGuestCart(current);
    },
    [isCustomer, user?.role, hydrateGuestCart]
  );

  const updateCartQuantity = useCallback(
    async (productId, quantity) => {
      const qty = Number(quantity);
      if (!Number.isInteger(qty) || qty < 0) {
        throw new Error('Enter a valid quantity.');
      }
      if (isCustomer) {
        const res = await apiRequest(`/api/v1/cart/items/${encodeURIComponent(productId)}`, {
          method: 'PATCH',
          body: { quantity: qty },
        });
        setCart(res?.data || EMPTY_CART);
        return res?.data;
      }
      const current = readGuestCart();
      if (qty > 0) {
        const hydratedItem = cart.items.find((i) => i.productId === productId);
        if (hydratedItem && hydratedItem.stock >= 0 && qty > hydratedItem.stock) {
          throw new Error(`Only ${hydratedItem.stock} unit${hydratedItem.stock === 1 ? '' : 's'} available.`);
        }
      }
      const next =
        qty === 0
          ? current.filter((i) => i.productId !== productId)
          : current.map((i) => (i.productId === productId ? { productId, quantity: qty } : i));
      writeGuestCart(next);
      return hydrateGuestCart(next);
    },
    [isCustomer, cart.items, hydrateGuestCart]
  );

  const removeFromCart = useCallback(
    async (productId) => {
      if (isCustomer) {
        const res = await apiRequest(`/api/v1/cart/items/${encodeURIComponent(productId)}`, {
          method: 'DELETE',
        });
        setCart(res?.data || EMPTY_CART);
        return res?.data;
      }
      const next = readGuestCart().filter((i) => i.productId !== productId);
      writeGuestCart(next);
      return hydrateGuestCart(next);
    },
    [isCustomer, hydrateGuestCart]
  );

  const toggleWishlist = useCallback(
    async (productId) => {
      if (!isCustomer) {
        return { requiresAuth: true };
      }
      const isSaved = wishlistIds.has(productId);
      const res = await apiRequest(`/api/v1/wishlist/${encodeURIComponent(productId)}`, {
        method: isSaved ? 'DELETE' : 'POST',
      });
      const items = res?.data?.items || [];
      setWishlistItems(items);
      setWishlistIds(new Set(items.map((i) => i.id)));
      return { saved: !isSaved, items };
    },
    [isCustomer, wishlistIds]
  );

  const addWishlistItemToCart = useCallback(async (productId) => {
    const res = await apiRequest(`/api/v1/wishlist/${encodeURIComponent(productId)}/add-to-cart`, {
      method: 'POST',
    });
    if (res?.data?.cart) {
      setCart(res.data.cart);
    }
    return res?.data;
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        cartLoading,
        wishlistItems,
        wishlistIds,
        refreshCart,
        refreshWishlist,
        mergeGuestCartOnCustomerLogin,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        toggleWishlist,
        addWishlistItemToCart,
        getGuestCartCount: () => readGuestCart().reduce((acc, i) => acc + i.quantity, 0),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
