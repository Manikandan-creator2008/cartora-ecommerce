import React from 'react';
import { Link } from 'react-router-dom';
import { Info, LogIn, Search, ShoppingCart, UserPlus } from 'lucide-react';
import { AdminRoleIcon, CartoraLogoMark, CustomerRoleIcon } from '../components/CartoraLogo.jsx';

export default function LandingPage() {
  return (
    <div className="gateway-shell">
      {/* Subtle decorative corner arcs mirroring the reference composition */}
      <div className="gateway-bg-arcs" aria-hidden="true">
        <span className="gateway-arc arc-tl" />
        <span className="gateway-arc arc-tr" />
        <span className="gateway-arc arc-bl" />
        <span className="gateway-arc arc-br" />
      </div>

      <main className="gateway-main">
        <div className="gateway-container">
          <div className="gateway-brand">
            <CartoraLogoMark size={108} variant="hero" decorative={false} className="gateway-logo" />
            <h1 className="gateway-title">
              <span className="gateway-title-cart">Cart</span>
              <span className="gateway-title-ora">ora</span>
            </h1>
            <div className="gateway-tagline-row">
              <span className="gateway-rule short" aria-hidden="true" />
              <p className="gateway-tagline">Everyday Shopping, Simplified.</p>
              <span className="gateway-rule short right" aria-hidden="true" />
            </div>
          </div>

          <div className="gateway-welcome-row">
            <span className="gateway-rule" aria-hidden="true" />
            <h2 className="gateway-welcome-title">Welcome to Cartora!</h2>
            <span className="gateway-rule right" aria-hidden="true" />
          </div>

          <section className="gateway-cards" aria-label="Customer and Admin access options">
            {/* Customer Card */}
            <div className="gateway-card">
              <div className="gateway-card-icon-wrap">
                <CustomerRoleIcon size={58} />
              </div>
              <h3 className="gateway-card-title">Customer</h3>

              <div className="gateway-actions">
                <Link to="/login" className="gateway-pill primary-customer" aria-label="Customer Login">
                  <LogIn size={18} />
                  <span>Login</span>
                </Link>
                <Link to="/signup" className="gateway-pill outline-customer" aria-label="Customer Sign Up">
                  <UserPlus size={18} />
                  <span>Sign Up</span>
                </Link>
                <Link to="/shop" className="gateway-pill subtle">
                  <Search size={18} />
                  <span>Explore as Customer</span>
                </Link>
              </div>
            </div>

            {/* Admin Card */}
            <div className="gateway-card admin-card">
              <div className="gateway-card-icon-wrap">
                <AdminRoleIcon size={58} />
              </div>
              <h3 className="gateway-card-title">Admin</h3>

              <div className="gateway-actions">
                <Link to="/admin/login" className="gateway-pill primary-admin" aria-label="Admin Login">
                  <LogIn size={18} />
                  <span>Login</span>
                </Link>
                <Link to="/admin/signup" className="gateway-pill outline-admin" aria-label="Admin Sign Up">
                  <UserPlus size={18} />
                  <span>Sign Up</span>
                </Link>
                <Link to="/admin-demo" className="gateway-pill subtle">
                  <Search size={18} />
                  <span>Explore as Admin</span>
                </Link>
              </div>
            </div>
          </section>

          <div className="gateway-eval-pill" role="note">
            <span className="gateway-eval-icon" aria-hidden="true">
              <Info size={14} strokeWidth={2.6} />
            </span>
            <span>Public admin registration is enabled for internship project evaluation.</span>
          </div>
        </div>
      </main>

      <footer className="gateway-footer">
        <div className="gateway-footer-divider" aria-hidden="true">
          <span className="gateway-rule" />
          <ShoppingCart size={18} className="gateway-footer-cart" />
          <span className="gateway-rule right" />
        </div>
        <p className="gateway-footer-copy">© Cartora · Internship Project</p>
      </footer>
    </div>
  );
}
