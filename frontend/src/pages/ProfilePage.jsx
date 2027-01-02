import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, LogOut, Plus, Trash2, Edit2 } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AddressForm } from '../components/AddressForm.jsx';
import { ConfirmModal } from '../components/UiStates.jsx';
import { UserAvatar } from '../components/UserAvatar.jsx';
import { safeImageUrl } from '../utils/format.js';

const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [editingAddr, setEditingAddr] = useState(null); // null | 'new' | addressObj
  const [addrBusy, setAddrBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');

  const loadAddresses = useCallback(async () => {
    try {
      const res = await apiRequest('/api/v1/addresses');
      setAddresses(res?.data?.addresses || []);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  useEffect(() => {
    setName(user?.name || '');
  }, [user?.name]);

  async function handleSaveName(e) {
    e.preventDefault();
    if (name.trim().length < 2) return showToast('Enter a valid name.', 'error');
    setSavingName(true);
    try {
      const res = await apiRequest('/api/v1/auth/me', { method: 'PATCH', body: { name: name.trim() } });
      if (res?.data?.user) setUser(res.data.user);
      showToast('Profile name updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingName(false);
    }
  }

  async function handleAvatarUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      showToast('Choose a supported image file (JPEG, PNG, or WebP).', 'error');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      showToast('Image size must be 5 MB or less.', 'error');
      return;
    }
    const formData = new FormData();
    formData.append('image', file);
    setAvatarBusy(true);
    try {
      const res = await apiRequest('/api/v1/auth/me/avatar', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });
      if (res?.data?.user) setUser(res.data.user);
      showToast('Profile photo updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not upload photo (Cloudinary may not be configured).', 'error');
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleAvatarRemove() {
    setAvatarBusy(true);
    try {
      const res = await apiRequest('/api/v1/auth/me/avatar', { method: 'DELETE' });
      if (res?.data?.user) setUser(res.data.user);
      showToast('Profile photo removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove photo.', 'error');
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleSaveAddress(payload) {
    setAddrBusy(true);
    try {
      const isEdit = editingAddr && editingAddr !== 'new';
      const res = isEdit
        ? await apiRequest(`/api/v1/addresses/${encodeURIComponent(editingAddr.id)}`, { method: 'PATCH', body: payload })
        : await apiRequest('/api/v1/addresses', { method: 'POST', body: payload });
      setAddresses(res?.data?.addresses || []);
      setEditingAddr(null);
      showToast(isEdit ? 'Address updated.' : 'Address added.', 'success');
    } finally {
      setAddrBusy(false);
    }
  }

  async function handleDeleteAddress() {
    if (!deleteTarget) return;
    setAddrBusy(true);
    try {
      const res = await apiRequest(`/api/v1/addresses/${encodeURIComponent(deleteTarget.id)}`, { method: 'DELETE' });
      setAddresses(res?.data?.addresses || []);
      setDeleteTarget(null);
      showToast('Address deleted.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not delete address.', 'error');
    } finally {
      setAddrBusy(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwError('');
    if (pwForm.newPassword.length < 8) return setPwError('New password must be 8–72 characters.');
    if (pwForm.newPassword !== pwForm.confirmPassword) return setPwError('Passwords do not match.');
    setPwBusy(true);
    try {
      await apiRequest('/api/v1/auth/change-password', { method: 'POST', body: pwForm });
      showToast('Password changed. Please sign in again.', 'success');
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setPwError(err.message || 'Could not change password.');
    } finally {
      setPwBusy(false);
    }
  }

  async function handleLogout() {
    await logout();
    showToast('Signed out successfully.', 'info');
    navigate('/');
  }

  const avatarUrl = safeImageUrl(user?.avatar?.url);

  return (
    <div className="container page-section">
      <div className="page-title-row">
        <div>
          <h1>Account & Addresses</h1>
          <p>Manage your profile, saved Indian delivery addresses (up to 5), and password.</p>
        </div>
        <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      <div className="split-layout">
        <div className="form-stack">
          <section className="panel-card">
            <h2>Profile Details</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)', flexWrap: 'wrap' }}>
              <UserAvatar name={user?.name} imageUrl={avatarUrl} variant="circle" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <Camera size={15} />
                    {avatarBusy ? 'Uploading…' : avatarUrl ? 'Change Photo' : 'Upload Photo'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleAvatarUpload} disabled={avatarBusy} />
                  </label>
                  {avatarUrl && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={handleAvatarRemove} disabled={avatarBusy}>
                      Remove
                    </button>
                  )}
                </div>
                <span className="field-hint">JPEG, PNG, or WebP · Max 5 MB (requires Cloudinary).</span>
              </div>
            </div>

            <form className="form-stack" onSubmit={handleSaveName}>
              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="prof-name">Full Name</label>
                  <input id="prof-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="prof-email">Email</label>
                  <input id="prof-email" className="input" value={user?.email || ''} disabled />
                </div>
              </div>
              <div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingName}>
                  {savingName ? 'Saving…' : 'Save Name'}
                </button>
              </div>
            </form>
          </section>

          <section className="panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2>Saved Addresses ({addresses.length}/5)</h2>
              {addresses.length < 5 && editingAddr === null && (
                <button type="button" className="btn btn-soft btn-sm" onClick={() => setEditingAddr('new')}>
                  <Plus size={15} /> Add Address
                </button>
              )}
            </div>

            {editingAddr && (
              <div style={{ padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', background: 'var(--bg-page)', border: '1px solid var(--border-subtle)' }}>
                <AddressForm
                  initial={editingAddr === 'new' ? null : editingAddr}
                  onSubmit={handleSaveAddress}
                  onCancel={() => setEditingAddr(null)}
                  busy={addrBusy}
                />
              </div>
            )}

            {addresses.length === 0 && !editingAddr ? (
              <p className="field-hint">No saved delivery addresses yet.</p>
            ) : (
              <div className="inline-list">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    style={{
                      padding: 'var(--space-4)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong>{addr.recipientName}</strong>{' '}
                      <span className="field-hint">· {addr.label}{addr.isDefault ? ' · Default' : ''}</span>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                        {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state} — {addr.pinCode}
                      </p>
                      <span className="field-hint mono">+91 {addr.mobile}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start' }}>
                      <button type="button" className="icon-btn" onClick={() => setEditingAddr(addr)} aria-label="Edit address">
                        <Edit2 size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ color: 'var(--danger-ink)' }}
                        onClick={() => setDeleteTarget(addr)}
                        aria-label="Delete address"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="panel-card">
          <h2>Change Password</h2>
          <p className="field-hint">Updating your password invalidates active sessions and asks you to sign in again.</p>
          {pwError && <div className="notice notice-danger">{pwError}</div>}
          <form className="form-stack" onSubmit={handleChangePassword}>
            <div className="field">
              <label htmlFor="pw-curr">Current Password</label>
              <input
                id="pw-curr"
                type="password"
                className="input"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="pw-new">New Password</label>
              <input
                id="pw-new"
                type="password"
                className="input"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="pw-confirm">Confirm New Password</label>
              <input
                id="pw-confirm"
                type="password"
                className="input"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={pwBusy}>
              {pwBusy ? 'Updating…' : 'Update Password'}
            </button>
          </form>
        </aside>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete this address?"
        message="This removes the saved address from your profile. Existing orders retain their historical delivery snapshot."
        confirmLabel="Delete Address"
        loading={addrBusy}
        onConfirm={handleDeleteAddress}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
