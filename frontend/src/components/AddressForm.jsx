import React, { useState } from 'react';
import { validateMobile, validatePinCode } from '../utils/format.js';

const EMPTY = {
  recipientName: '',
  mobile: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pinCode: '',
  label: 'Home',
  isDefault: false,
};

export function AddressForm({ initial = null, onSubmit, onCancel, submitLabel = 'Save Address', busy = false }) {
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    ...(initial || {}),
  }));
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.recipientName.trim()) return setError('Enter recipient full name.');
    if (!validateMobile(form.mobile)) return setError('Enter a valid 10-digit Indian mobile number.');
    if (!form.line1.trim()) return setError('Enter address line 1.');
    if (!form.city.trim()) return setError('Enter city.');
    if (!form.state.trim()) return setError('Enter state.');
    if (!validatePinCode(form.pinCode)) return setError('Enter a valid 6-digit Indian PIN code.');

    try {
      await onSubmit({
        recipientName: form.recipientName.trim(),
        mobile: form.mobile.trim(),
        line1: form.line1.trim(),
        line2: form.line2.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pinCode: form.pinCode.trim(),
        label: form.label,
        isDefault: Boolean(form.isDefault),
      });
    } catch (err) {
      setError(err.message || 'Could not save address.');
    }
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      {error && <div className="notice notice-danger" role="alert">{error}</div>}

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="addr-name">Recipient Full Name</label>
          <input
            id="addr-name"
            className="input"
            value={form.recipientName}
            onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="addr-mobile">Mobile Number (10-digit)</label>
          <input
            id="addr-mobile"
            className="input"
            inputMode="numeric"
            maxLength={10}
            value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })}
            placeholder="9876543210"
            required
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="addr-line1">Address Line 1</label>
        <input
          id="addr-line1"
          className="input"
          value={form.line1}
          onChange={(e) => setForm({ ...form, line1: e.target.value })}
          placeholder="House / Flat No., Street"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="addr-line2">Address Line 2 (Optional)</label>
        <input
          id="addr-line2"
          className="input"
          value={form.line2}
          onChange={(e) => setForm({ ...form, line2: e.target.value })}
          placeholder="Landmark or Area"
        />
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="addr-city">City</label>
          <input
            id="addr-city"
            className="input"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="addr-state">State</label>
          <input
            id="addr-state"
            className="input"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="addr-pin">PIN Code (6-digit)</label>
          <input
            id="addr-pin"
            className="input"
            inputMode="numeric"
            maxLength={6}
            value={form.pinCode}
            onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
            placeholder="560001"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="addr-label">Label</label>
          <select
            id="addr-label"
            className="select"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
          >
            <option value="Home">Home</option>
            <option value="Work">Work</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
        <input
          type="checkbox"
          checked={Boolean(form.isDefault)}
          onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
        />
        Set as default delivery address
      </label>

      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
