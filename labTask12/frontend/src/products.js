const apiUrl = import.meta.env?.VITE_API_URL || 'http://localhost:3000/api';

export const requestProducts = options => request('products', options);
export const placeOrder = (checkoutId, items) => request('orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ checkoutId, items }),
});

export async function request(resource, options = {}) {
  let response;
  const token = sessionStorage.getItem('atelier-session');
  const headers = new Headers(options.headers);
  if (token && (resource !== 'products' || options.method)) {
    headers.set('Authorization', 'Bearer ' + token);
  }
  try {
    const url = import.meta.env?.VITE_STATIC_CATALOG === 'true'
      ? './products.json'
      : `${apiUrl.replace(/\/$/, '')}/${resource}`;
    response = await fetch(url, { ...options, headers });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Cannot reach the store. Check your connection and try again.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    if (response.status === 401 && token && token === sessionStorage.getItem('atelier-session')) {
      sessionStorage.removeItem('atelier-session');
      window.dispatchEvent(new Event('session-expired'));
    }
    const message = Array.isArray(data?.message) ? data.message.join(' ') : data?.message;
    throw new Error(message || 'The store could not complete this request.');
  }
  return data;
}
