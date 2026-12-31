import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert, Info, ArrowLeft } from 'lucide-react';
import { AuthLayout } from '../components/Layout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { apiRequest } from '../services/api.js';
import { validateEmail } from '../utils/format.js';

function DbNotice({ dbAvailable }) {
  if (dbAvailable) return null;
  return (
    <div className="notice notice-warning">
      <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
      <span>
        MongoDB Atlas (<span className="mono">MONGODB_URI</span>) is not connected in this preview. Live account sign-up and sign-in require a configured database. You can still use{' '}
        <Link to="/shop" style={{ textDecoration: 'underline', fontWeight: 600 }}>Explore as Customer</Link> or{' '}
        <Link to="/admin-demo" style={{ textDecoration: 'underline', fontWeight: 600 }}>Explore as Admin</Link>.
      </span>
    </div>
  );
}

function SignupView({ role }) {
  const isAdminRole = role === 'Admin';
  const { registerCustomer, registerAdmin, dbAvailable } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Enter your full name.');
    if (!validateEmail(form.email)) return setError('Enter a valid email address.');
    if (form.password.length < 8) return setError('Password must be 8–72 characters long.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');

    setBusy(true);
    try {
      const res = isAdminRole
        ? await registerAdmin(form)
        : await registerCustomer(form);
      showToast(res?.message || 'Account created. Please sign in.', 'success');
      // Never auto-login after signup (Final Decision 03).
      navigate(isAdminRole ? '/admin/login' : '/login', {
        replace: true,
        state: { registeredEmail: form.email.trim().toLowerCase() },
      });
    } catch (err) {
      setError(err.message || 'Could not create account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <div>
          <h1>{isAdminRole ? 'Admin Sign Up' : 'Create Customer Account'}</h1>
          <p className="auth-subtitle">
            {isAdminRole
              ? 'Register an administrator account to manage catalog, inventory, and orders.'
              : 'Sign up to save your cart, wishlist, delivery addresses, and simulated orders.'}
          </p>
        </div>

        <DbNotice dbAvailable={dbAvailable} />

        {isAdminRole && (
          <div className="notice notice-info">
            <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              Public admin registration is enabled for internship project evaluation.
            </span>
          </div>
        )}

        {error && <div className="notice notice-danger" role="alert">{error}</div>}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="signup-name">Full Name</label>
            <input
              id="signup-name"
              type="text"
              className="input"
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Aarav Mehta"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="signup-email">Email Address</label>
            <input
              id="signup-email"
              type="email"
              className="input"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="signup-password">Password</label>
            <input
              id="signup-password"
              type="password"
              className="input"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="8–72 characters"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="signup-confirm">Confirm Password</label>
            <input
              id="signup-confirm"
              type="password"
              className="input"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Re-enter password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? 'Creating account…' : isAdminRole ? 'Create Admin Account' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account?{' '}
          <Link to={isAdminRole ? '/admin/login' : '/login'}>
            {isAdminRole ? 'Admin Login' : 'Customer Login'}
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}

function LoginView({ role }) {
  const isAdminRole = role === 'Admin';
  const { login, dbAvailable } = useAuth();
  const { mergeGuestCartOnCustomerLogin, refreshCart, refreshWishlist } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!validateEmail(email) || !password) {
      return setError('Enter a valid email and password.');
    }

    setBusy(true);
    try {
      const signedIn = await login({ email, password, expectedRole: role });
      if (signedIn?.role === 'Customer') {
        const mergeResult = await mergeGuestCartOnCustomerLogin();
        if (mergeResult?.adjustments?.length > 0) {
          showToast(mergeResult.adjustments[0], 'info', 5000);
        } else if (mergeResult?.merged) {
          showToast('Your guest cart items were moved to your account.', 'success');
        }
        await Promise.all([refreshCart(), refreshWishlist()]);
        const dest = location.state?.from && !location.state.from.startsWith('/admin')
          ? location.state.from
          : '/shop';
        navigate(dest, { replace: true });
      } else {
        // Admin accounts NEVER merge with guest cart.
        showToast('Signed in to Admin dashboard.', 'success');
        navigate('/admin', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <div>
          <h1>{isAdminRole ? 'Admin Login' : 'Customer Login'}</h1>
          <p className="auth-subtitle">
            {isAdminRole
              ? 'Sign in with your administrator credentials. Session stays active until browser closes or you sign out.'
              : 'Welcome back. Your session stays active securely in this browser session.'}
          </p>
        </div>

        <DbNotice dbAvailable={dbAvailable} />

        {location.state?.registeredEmail && (
          <div className="notice notice-success">
            Account created successfully. Sign in below to continue.
          </div>
        )}

        {error && <div className="notice notice-danger" role="alert">{error}</div>}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              className="input"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="login-password">Password</label>
              <Link to="/forgot-password" style={{ fontSize: '0.84rem', color: 'var(--accent)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              className="input"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? 'Signing in…' : isAdminRole ? 'Sign In as Admin' : 'Sign In'}
          </button>
        </form>

        <div className="auth-footer">
          {isAdminRole ? (
            <>
              Need an Admin account? <Link to="/admin/signup">Admin Sign Up</Link>
              <div style={{ marginTop: '0.4rem' }}>
                Just previewing? <Link to="/admin-demo">Explore as Admin (Read-Only)</Link>
              </div>
            </>
          ) : (
            <>
              New to Cartora? <Link to="/signup">Create Customer Account</Link>
              <div style={{ marginTop: '0.4rem' }}>
                Administrator? <Link to="/admin/login">Admin Login</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}

export function CustomerSignupPage() {
  return <SignupView role="Customer" />;
}

export function AdminSignupPage() {
  return <SignupView role="Admin" />;
}

export function CustomerLoginPage() {
  return <LoginView role="Customer" />;
}

export function AdminLoginPage() {
  return <LoginView role="Admin" />;
}

export function ForgotPasswordPage() {
  const { dbAvailable } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New password
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function requestOtp(e) {
    if (e) e.preventDefault();
    setError('');
    setInfo('');
    if (!validateEmail(email)) return setError('Enter a valid email address.');
    setBusy(true);
    try {
      const res = await apiRequest('/api/v1/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim().toLowerCase() },
      });
      setInfo(res?.message || 'If an account exists, a 6-digit verification code has been sent.');
      setCooldown(res?.data?.resendCooldownSeconds || 60);
      setStep(2);
    } catch (err) {
      setError(err.message || 'Could not send verification code.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otp.trim())) return setError('Enter the 6-digit verification code.');
    setBusy(true);
    try {
      const res = await apiRequest('/api/v1/auth/verify-otp', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), otp: otp.trim() },
      });
      setResetToken(res?.data?.resetToken || '');
      setInfo('Code verified. Set your new password below.');
      setStep(3);
    } catch (err) {
      setError(err.message || 'Invalid or expired verification code.');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(e) {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) return setError('Password must be 8–72 characters long.');
    if (newPassword !== confirmPassword) return setError('Passwords do not match.');
    setBusy(true);
    try {
      const res = await apiRequest('/api/v1/auth/reset-password', {
        method: 'POST',
        body: {
          email: email.trim().toLowerCase(),
          resetToken,
          newPassword,
          confirmPassword,
        },
      });
      showToast('Password updated. Please sign in with your new password.', 'success');
      navigate(res?.data?.redirectTo || '/login', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <div>
          <h1>Reset Password</h1>
          <p className="auth-subtitle">
            {step === 1 && 'Enter your account email to receive a 6-digit verification code via Brevo.'}
            {step === 2 && 'Enter the 6-digit verification code sent to your email. Codes expire after 10 minutes.'}
            {step === 3 && 'Choose a new password for your Cartora account.'}
          </p>
        </div>

        <DbNotice dbAvailable={dbAvailable} />
        {info && <div className="notice notice-info">{info}</div>}
        {error && <div className="notice notice-danger" role="alert">{error}</div>}

        {step === 1 && (
          <form className="form-stack" onSubmit={requestOtp}>
            <div className="field">
              <label htmlFor="fp-email">Email Address</label>
              <input
                id="fp-email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy ? 'Sending code…' : 'Send Verification Code'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form className="form-stack" onSubmit={verifyOtp}>
            <div className="field">
              <label htmlFor="fp-otp">6-Digit Verification Code</label>
              <input
                id="fp-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="input mono"
                style={{ letterSpacing: '0.25em', textAlign: 'center', fontSize: '1.2rem' }}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy ? 'Verifying…' : 'Verify Code'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm btn-block"
              disabled={cooldown > 0 || busy}
              onClick={() => requestOtp(null)}
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend verification code'}
            </button>
          </form>
        )}

        {step === 3 && (
          <form className="form-stack" onSubmit={resetPassword}>
            <div className="field">
              <label htmlFor="fp-new-pw">New Password</label>
              <input
                id="fp-new-pw"
                type="password"
                className="input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="8–72 characters"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="fp-confirm-pw">Confirm New Password</label>
              <input
                id="fp-confirm-pw"
                type="password"
                className="input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy ? 'Updating password…' : 'Update Password'}
            </button>
          </form>
        )}

        <div className="auth-footer">
          <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <ArrowLeft size={14} /> Back to Login
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
