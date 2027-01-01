const TOKEN_KEY = 'nt_token';
const API_BASE = import.meta.env.VITE_API_BASE || '';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearToken() {
  setToken('');
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return url.startsWith('/') ? url : `/${url}`;
}

function extractErrorMessage(data, statusText) {
  if (!data) return statusText || 'Request failed';
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;
  if (data.message) return data.message;
  if (Array.isArray(data.non_field_errors) && data.non_field_errors.length) {
    return data.non_field_errors[0];
  }
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val.length) return `${firstKey}: ${val[0]}`;
    if (typeof val === 'string') return `${firstKey}: ${val}`;
  }
  return statusText || 'Request failed';
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === false) return;
    if (Array.isArray(value)) {
      if (value.length > 0) sp.set(key, value.join(','));
    } else {
      sp.set(key, String(value));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export async function request(path, options = {}) {
  const { method = 'GET', body, params, headers = {}, skipAuth = false } = options;
  const url = `${API_BASE}${path}${params ? buildQuery(params) : ''}`;

  const reqHeaders = { ...headers };
  const token = getToken();
  if (token && !skipAuth) {
    reqHeaders.Authorization = `Token ${token}`;
  }

  let finalBody = body;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body && !isFormData && typeof body === 'object') {
    if (!reqHeaders['Content-Type']) {
      reqHeaders['Content-Type'] = 'application/json';
    }
    finalBody = JSON.stringify(body);
  }

  const response = await fetch(url, {
    method,
    headers: reqHeaders,
    body: finalBody,
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = text ? { detail: text } : null;
  }

  if (!response.ok) {
    const err = new Error(extractErrorMessage(data, response.statusText));
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const authApi = {
  register: (payload) => request('/api/auth/register/', { method: 'POST', body: payload, skipAuth: true }),
  login: (payload) => request('/api/auth/login/', { method: 'POST', body: payload, skipAuth: true }),
  me: () => request('/api/auth/me/'),
};

export const productsApi = {
  list: (params = {}) => request('/api/products/', { params }),
  get: (slugOrId) => request(`/api/products/${encodeURIComponent(slugOrId)}/`),
  getReviews: (slugOrId) => request(`/api/products/${encodeURIComponent(slugOrId)}/reviews/`),
  addReview: (slugOrId, payload) =>
    request(`/api/products/${encodeURIComponent(slugOrId)}/reviews/`, { method: 'POST', body: payload }),
};

export const wishlistApi = {
  list: () => request('/api/wishlist/'),
  toggle: (productId) => request('/api/wishlist/toggle/', { method: 'POST', body: { product_id: productId } }),
};

export const cartApi = {
  get: () => request('/api/cart/'),
  sync: (items, mode = 'merge') =>
    request('/api/cart/sync/', { method: 'POST', body: { items, mode } }),
  clear: () => request('/api/cart/', { method: 'DELETE' }),
  validate: (items) =>
    request('/api/cart/validate/', { method: 'POST', body: { items } }),
};

export const eventsApi = {
  latest: () => request('/api/events/latest/'),
  getStreamUrl: () => `${API_BASE}/api/events/stream/`,
};

export const couponsApi = {
  validate: (code, subtotal) =>
    request('/api/coupons/validate/', { method: 'POST', body: { code, subtotal } }),
};

export const ordersApi = {
  list: () => request('/api/orders/'),
  create: (payload) => request('/api/orders/', { method: 'POST', body: payload }),
  track: (orderNumber) => request(`/api/orders/track/${encodeURIComponent(orderNumber)}/`),
};

export const supportApi = {
  sendContact: (payload) => request('/api/contact/', { method: 'POST', body: payload }),
  subscribeNewsletter: (email) => request('/api/newsletter/', { method: 'POST', body: { email } }),
};

export const adminApi = {
  getStats: () => request('/api/admin/stats/'),
  listProducts: (params = {}) => request('/api/admin/products/', { params }),
  createProduct: (payload) => request('/api/admin/products/', { method: 'POST', body: payload }),
  getProduct: (id) => request(`/api/admin/products/${id}/`),
  updateProduct: (id, payload) => request(`/api/admin/products/${id}/`, { method: 'PATCH', body: payload }),
  deleteProduct: (id) => request(`/api/admin/products/${id}/`, { method: 'DELETE' }),
  restockProduct: (id, payload) =>
    request(`/api/admin/products/${id}/restock/`, { method: 'POST', body: payload }),
  exportProductsCsv: async () => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/api/admin/products/export-csv/`, {
      headers: token ? { Authorization: `Token ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error('Failed to export inventory CSV');
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nt-footwear-inventory.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
  listOrders: (params = {}) => request('/api/admin/orders/', { params }),
  updateOrderStatus: (id, status) =>
    request(`/api/admin/orders/${id}/`, { method: 'PATCH', body: { status } }),
  listCustomers: () => request('/api/admin/customers/'),
  listCoupons: () => request('/api/admin/coupons/'),
  createCoupon: (payload) => request('/api/admin/coupons/', { method: 'POST', body: payload }),
  updateCoupon: (id, payload) => request(`/api/admin/coupons/${id}/`, { method: 'PATCH', body: payload }),
  deleteCoupon: (id) => request(`/api/admin/coupons/${id}/`, { method: 'DELETE' }),
};

export const healthCheck = () => request('/api/health/');

const api = {
  request,
  get: (path, params) => request(path, { params }),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
  auth: authApi,
  products: productsApi,
  wishlist: wishlistApi,
  cart: cartApi,
  events: eventsApi,
  coupons: couponsApi,
  orders: ordersApi,
  support: supportApi,
  admin: adminApi,
  healthCheck,
};

export default api;
