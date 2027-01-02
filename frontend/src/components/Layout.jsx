import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, ShoppingCart, X, User, LogOut } from 'lucide-react';
import { CartoraLogoMark } from './CartoraLogo.jsx';
import { UserAvatar } from './UserAvatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function BrandWordmark({ to = '/' }) {
  return (
    <Link to={to} className="brand-link" aria-label="Cartora Home">
      <CartoraLogoMark size={34} variant="nav" />
      <span>Cartora</span>
    </Link>
  );
}

export function StorefrontLayout({ children }) {
  const { user, isCustomer, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    setMenuOpen(false);
    showToast('Signed out successfully.', 'info');
    navigate('/');
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <BrandWordmark to="/" />

          <nav className="header-nav" aria-label="Primary navigation">
            <NavLink to="/shop">Shop</NavLink>
            <NavLink to="/shop?category=Dairy+%26+Groceries">Groceries</NavLink>
            {isCustomer && <NavLink to="/wishlist">Wishlist</NavLink>}
            {isCustomer && <NavLink to="/orders">Orders</NavLink>}
            {isCustomer && (
              <NavLink to="/profile" className="header-account-chip">
                <UserAvatar name={user?.name} imageUrl={user?.avatar?.url} variant="xs" />
                <span>Account</span>
              </NavLink>
            )}
            {isAdmin && <NavLink to="/admin">Dashboard</NavLink>}
            {!user && <NavLink to="/admin-demo">Admin Demo</NavLink>}
            {!user && <NavLink to="/login">Sign In</NavLink>}
          </nav>

          <div className="header-actions">
            {!isAdmin && (
              <Link to="/cart" className="header-icon-link" aria-label={`Shopping cart with ${cart.badgeCount} items`}>
                <ShoppingCart size={18} />
                <span>Cart</span>
                {cart.badgeCount > 0 && <span className="cart-count">{cart.badgeCount}</span>}
              </Link>
            )}
            {isAdmin && (
              <Link to="/admin" className="btn btn-primary btn-sm">
                Admin Panel
              </Link>
            )}
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="drawer-backdrop" onClick={() => setMenuOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Navigation menu">
            <div className="drawer-header">
              <BrandWordmark to="/" />
              <button type="button" className="icon-btn" onClick={() => setMenuOpen(false)} aria-label="Close menu">
                <X size={18} />
              </button>
            </div>
            <div className="drawer-links">
              <NavLink to="/" onClick={() => setMenuOpen(false)}>Home</NavLink>
              <NavLink to="/shop" onClick={() => setMenuOpen(false)}>Shop All</NavLink>
              {!isAdmin && <NavLink to="/cart" onClick={() => setMenuOpen(false)}>Cart ({cart.badgeCount})</NavLink>}
              {isCustomer && (
                <>
                  <NavLink to="/wishlist" onClick={() => setMenuOpen(false)}>Wishlist</NavLink>
                  <NavLink to="/orders" onClick={() => setMenuOpen(false)}>My Orders</NavLink>
                  <NavLink to="/profile" onClick={() => setMenuOpen(false)}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                      {user?.avatar?.url ? (
                        <UserAvatar name={user?.name} imageUrl={user?.avatar?.url} variant="xs" />
                      ) : (
                        <User size={16} />
                      )}
                      Profile & Addresses
                    </span>
                  </NavLink>
                </>
              )}
              {isAdmin && <NavLink to="/admin" onClick={() => setMenuOpen(false)}>Admin Dashboard</NavLink>}
              {!user && (
                <>
                  <NavLink to="/login" onClick={() => setMenuOpen(false)}>Customer Login</NavLink>
                  <NavLink to="/signup" onClick={() => setMenuOpen(false)}>Customer Sign Up</NavLink>
                  <NavLink to="/admin/login" onClick={() => setMenuOpen(false)}>Admin Login</NavLink>
                  <NavLink to="/admin/signup" onClick={() => setMenuOpen(false)}>Admin Sign Up</NavLink>
                  <NavLink to="/admin-demo" onClick={() => setMenuOpen(false)}>Explore as Admin</NavLink>
                </>
              )}
              {user && (
                <button type="button" onClick={handleLogout}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--danger-ink)' }}>
                    <LogOut size={16} /> Sign Out
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <main className="app-main">{children}</main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-col">
              <BrandWordmark to="/" />
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.75rem', maxWidth: '34ch' }}>
                Everyday Shopping, Simplified. Browse six curated categories with clear INR pricing and zero extra checkout charges.
              </p>
            </div>
            <div className="footer-col">
              <h4>Categories</h4>
              <ul>
                <li><Link to="/shop?category=Dairy+%26+Groceries">Dairy & Groceries</Link></li>
                <li><Link to="/shop?category=Fruits">Fruits</Link></li>
                <li><Link to="/shop?category=Beverages">Beverages</Link></li>
                <li><Link to="/shop?category=Clothing">Clothing</Link></li>
                <li><Link to="/shop?category=Footwear">Footwear</Link></li>
                <li><Link to="/shop?category=Books">Books</Link></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Customer Access</h4>
              <ul>
                <li><Link to="/shop">Explore as Customer</Link></li>
                <li><Link to="/cart">Shopping Cart</Link></li>
                <li><Link to="/login">Customer Login</Link></li>
                <li><Link to="/signup">Customer Sign Up</Link></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Admin Access</h4>
              <ul>
                <li><Link to="/admin/login">Admin Login</Link></li>
                <li><Link to="/admin/signup">Admin Sign Up</Link></li>
                <li><Link to="/admin-demo">Explore as Admin</Link></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <span>Cartora · Demo E-Commerce Web Application (Thiranex Full Stack Task 3)</span>
            <span>All payments and orders are strictly simulated for demonstration.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AuthLayout({ children }) {
  return (
    <div className="auth-shell">
      <header className="site-header">
        <div className="container header-inner">
          <BrandWordmark to="/" />
          <div className="header-actions">
            <Link to="/shop" className="btn btn-ghost btn-sm">
              Browse Store
            </Link>
          </div>
        </div>
      </header>
      <main className="auth-main">{children}</main>
    </div>
  );
}
