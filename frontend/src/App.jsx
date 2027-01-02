import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { StorefrontLayout } from './components/Layout.jsx';
import { AdminRoute, CustomerRoute } from './components/ProtectedRoute.jsx';
import LandingPage from './pages/LandingPage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import CartPage from './pages/CartPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import DemoPaymentPage from './pages/DemoPaymentPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import OrderDetailPage from './pages/OrderDetailPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import {
  AdminLoginPage,
  AdminSignupPage,
  CustomerLoginPage,
  CustomerSignupPage,
  ForgotPasswordPage,
} from './pages/AuthPages.jsx';
import { NotFoundPage, UnauthorizedPage } from './pages/StatusPages.jsx';

function WithStorefront({ children }) {
  return <StorefrontLayout>{children}</StorefrontLayout>;
}

export default function App() {
  return (
    <Routes>
      {/* Public entry gateway */}
      <Route path="/" element={<LandingPage />} />

      {/* Public storefront & exploration */}
      <Route path="/shop" element={<WithStorefront><CatalogPage /></WithStorefront>} />
      <Route path="/products/:id" element={<WithStorefront><ProductDetailPage /></WithStorefront>} />
      <Route path="/cart" element={<WithStorefront><CartPage /></WithStorefront>} />

      {/* Authentication routes */}
      <Route path="/signup" element={<CustomerSignupPage />} />
      <Route path="/login" element={<CustomerLoginPage />} />
      <Route path="/admin/signup" element={<AdminSignupPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Protected Customer routes */}
      <Route path="/wishlist" element={<CustomerRoute><WithStorefront><WishlistPage /></WithStorefront></CustomerRoute>} />
      <Route path="/checkout" element={<CustomerRoute><WithStorefront><CheckoutPage /></WithStorefront></CustomerRoute>} />
      <Route path="/payment/:id" element={<CustomerRoute><WithStorefront><DemoPaymentPage /></WithStorefront></CustomerRoute>} />
      <Route path="/orders" element={<CustomerRoute><WithStorefront><OrdersPage /></WithStorefront></CustomerRoute>} />
      <Route path="/orders/:id" element={<CustomerRoute><WithStorefront><OrderDetailPage /></WithStorefront></CustomerRoute>} />
      <Route path="/profile" element={<CustomerRoute><WithStorefront><ProfilePage /></WithStorefront></CustomerRoute>} />

      {/* Strictly separated Admin routes */}
      <Route path="/admin-demo" element={<AdminDashboardPage mode="demo" />} />
      <Route path="/admin" element={<AdminRoute><AdminDashboardPage mode="live" /></AdminRoute>} />

      {/* Status routes */}
      <Route path="/unauthorized" element={<WithStorefront><UnauthorizedPage /></WithStorefront>} />
      <Route path="*" element={<WithStorefront><NotFoundPage /></WithStorefront>} />
    </Routes>
  );
}
