export function formatINR(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(num) ? 0 : 2,
  }).format(num);
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

export function validateMobile(mobile) {
  return /^[6-9]\d{9}$/.test(String(mobile || '').trim());
}

export function validatePinCode(pin) {
  return /^[1-9]\d{5}$/.test(String(pin || '').trim());
}

export function safeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {
    return '';
  }
  return '';
}

export function getStockTone(stock) {
  const num = Number(stock) || 0;
  if (num <= 0) return { label: 'Out of Stock', tone: 'danger' };
  if (num <= 5) return { label: `Low Stock (${num} left)`, tone: 'warning' };
  return { label: 'In Stock', tone: 'success' };
}

export function getOrderStatusTone(status) {
  switch (status) {
    case 'Delivered':
      return 'success';
    case 'Cancelled':
      return 'danger';
    case 'Pending':
    case 'Processing':
      return 'warning';
    default:
      return 'info';
  }
}

export function getPaymentStatusTone(status) {
  switch (status) {
    case 'Paid':
      return 'success';
    case 'Failed':
      return 'danger';
    case 'Refunded':
      return 'refund';
    default:
      return 'warning';
  }
}

export const ORDER_STATUS_SEQUENCE = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export const CUSTOMER_CANCELLABLE_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
];

export const ADMIN_ALLOWED_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Packed', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Out for Delivery'],
  'Out for Delivery': ['Delivered'],
  Delivered: [],
  Cancelled: [],
};
