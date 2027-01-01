# Cartora — Everyday Shopping, Simplified

**Thiranex Full Stack Development Internship — Task 3**  
A clean, multi-category demo e-commerce web application built with a white/light and soft-purple theme, Indian Rupee (`₹`) pricing, zero extra checkout charges, and strictly separated Customer, Guest, Live Admin, and Read-Only Admin Demo modes.

## Key Features
- **Public Landing Page (Clean Entry Gateway):**
  - Balanced Customer and Admin access cards with 6 clear entry options: `Customer Login` | `Admin Login`, `Customer Sign Up` | `Admin Sign Up`, `Explore as Customer` | `Explore as Admin`.
  - Features the reusable original Cartora SVG logo and favicon, tagline, welcome message, and minimal footer with no product previews on `/`.
  - Includes a secondary note: *Public admin registration is enabled for internship project evaluation.*
- **Catalog & Product Experience:** 6 categories (`Dairy & Groceries`, `Fruits`, `Beverages`, `Clothing`, `Footwear`, `Books`) with 24 initial demo products, search, category/brand/price/stock filters, sorting, pagination (12/page), and detailed product views.
- **Cart & Wishlist:** Guest cart persists in `localStorage` and merges automatically on `Customer` login only (never `Admin`). Quantity `0` removes items. Wishlist is Customer-only and retains saved items after adding to cart.
- **Addresses & Simulated Checkout:** Embedded Indian delivery addresses (up to 5, 1 default, 10-digit mobile, 6-digit PIN). Checkout displays strictly simulated demo payment options (`COD`, `Simulated UPI`, `Simulated Card`) with zero extra charges (`payableTotal === subtotal`), idempotent order creation, retryable failed prepaid payments, atomic stock deduction, and single-time stock restore on eligible cancellation.
- **Order Tracking:** Canonical 8-status progression (`Pending → Confirmed → Processing → Packed → Shipped → Out for Delivery → Delivered` + `Cancelled`).
- **Admin Dashboard:** Live Admin CRUD for categories (with archive guard), products (with optional Cloudinary image uploads, max 4 images / 5 MB each), order status transitions, and read-only customer overview.
- **Password Recovery:** Brevo REST API Forgot-Password 6-digit OTP flow (10-minute expiry, 60-second resend cooldown, max 5 attempts, SHA-256 hashed).

## Tech Stack
- **Frontend (`frontend/`):** React, Vite, JavaScript/JSX, Plain CSS3, React Router (Vercel-ready via `frontend/vercel.json`)
- **Backend (`backend/`):** Node.js, Express.js, Mongoose, MongoDB Atlas, JWT (`HttpOnly` browser-session cookies), `bcryptjs`, CSRF double-submit verification, `helmet`, `express-rate-limit`, `multer`, Cloudinary, Brevo REST API (Render-ready)
- **Database Collections (6 exact models):** `User`, `Category`, `Product`, `Cart`, `Wishlist`, `Order`

## Project Structure
```text
├── backend/
│   ├── config/          # env, db (MongoDB Atlas), cloudinary
│   ├── middleware/      # auth/CSRF cookies, rate limits, error handler
│   ├── models/          # User, Category, Product, Cart, Wishlist, Order
│   ├── routes/          # /api/v1/{auth,categories,products,cart,wishlist,addresses,orders,admin}
│   ├── scripts/seed.js  # Idempotent seed for 6 categories + 24 products
│   ├── utils/           # apiResponse, validators, brevo, catalogData
│   └── server.js        # Express entry mounting Vite middleware in dev / dist in prod
├── frontend/
│   ├── src/
│   │   ├── components/  # Layout, ProductCard, ProductVisual, AddressForm, UiStates, ProtectedRoute
│   │   ├── context/     # AuthContext, CartContext, ToastContext
│   │   ├── pages/       # Landing, Catalog, PDP, Cart, Wishlist, Checkout, Orders, Profile, Auth, Admin
│   │   ├── services/    # api.js, adminDemoData.js
│   │   ├── styles/      # tokens.css, global.css, pages.css
│   │   └── utils/       # format.js
│   ├── index.html
│   ├── vercel.json
│   └── vite.config.js
└── .env.example
```

## Environment Variables
Copy `.env.example` to `.env` (never commit real secrets):
- `PORT` (default `3000`)
- `CLIENT_ORIGIN` (comma-separated allowed origins for CORS)
- `MONGODB_URI` (MongoDB Atlas connection string — when unset, catalog routes serve a read-only static preview dataset)
- `JWT_SECRET`, `JWT_EXPIRES_IN` (default `8h`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`
- `VITE_API_BASE_URL` (optional; leave empty when serving frontend and backend from the same origin, or set to your Render backend URL on Vercel)

## Local Setup & Scripts
```bash
npm install
npm run seed   # Seeds 6 categories and 24 products when MONGODB_URI is configured
npm run dev    # Starts Express + Vite middleware on http://localhost:3000
npm run build  # Builds frontend/dist
npm run start  # Serves API and built frontend/dist in production
```

## Deployment Notes
- **Backend (Render):** Use repository root (`.`) as Root Directory (single shared `package.json` and `bun.lock`), Build Command `bun install --frozen-lockfile` (or `npm install` — dependency versions are compatible with both), Start Command `npm start`, Health Check Path `/health`, and configure backend environment variables (`NODE_ENV`, `CLIENT_ORIGIN`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, Cloudinary, Brevo). Omit `npm run build` / `bun run build` on Render when serving API-only separately from Vercel.
- **Frontend (Vercel):** Use repository root (`.`) as Root Directory (uses root `vercel.json`, `package.json`, `bun.lock`, and shared `src/assets/`), Install Command `bun install --frozen-lockfile`, Build Command `bun run build`, Output Directory `frontend/dist`, and set `VITE_API_BASE_URL` to your deployed Render backend URL (no trailing slash). Root `vercel.json` handles SPA routing rewrites.

## Demo Disclaimers & Known Limitations
- **Payments are strictly simulated:** No real payment gateway, card number, CVV, UPI PIN, or money transfer exists. `Refunded` is a simulated demo status only.
- **Public Admin Sign Up:** Public admin registration is enabled for internship project evaluation. In production, Admin accounts must be invite-only or provisioned out-of-band.
- **External Integrations:** MongoDB Atlas, Cloudinary image uploads, and Brevo Forgot-Password OTP emails activate only when valid credentials are configured in the backend environment.
- **OTP Scope:** Brevo OTP is used exclusively for Forgot Password recovery — not for signup, login, or checkout.
- **Auth Cookie Policy:** Uses a browser-session `HttpOnly` cookie (no `Max-Age`/`Expires`, no `Remember Me`, no JWT in `localStorage`/`sessionStorage`).

## Testing Checklist
- [ ] Landing page loads all 6 entry options cleanly across mobile and desktop.
- [ ] Guest browsing, search, category/brand/price filters, sorting, pagination, and guest cart work.
- [ ] Customer signup redirects to login (no auto-login); login merges guest cart.
- [ ] Admin signup/login isolates Admin from guest cart and protects `/api/v1/admin/*`.
- [ ] `/admin-demo` displays sample data with mutations disabled and zero real customer access.
- [ ] Simulated UPI/Card failure retains retryable order without deducting stock; retry succeeds once.
- [ ] Cancelling an eligible paid order restores stock once and records simulated `Refunded`.
- [ ] Forgot-password OTP sends via Brevo when configured, enforces 60s cooldown & 5-attempt cap, and invalidates old sessions on reset.
