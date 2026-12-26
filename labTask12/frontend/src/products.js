const apiUrl = import.meta.env?.VITE_API_URL || 'http://localhost:3000/api';

export async function requestProducts(options) {
  let response;
  try {
    const url = import.meta.env?.VITE_STATIC_CATALOG === 'true'
      ? './products.json'
      : `${apiUrl.replace(/\/$/, '')}/products`;
    response = await fetch(url, options);
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Cannot reach the store. Check that the Lab 12 API is running.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const message = Array.isArray(data?.message) ? data.message.join(' ') : data?.message;
    throw new Error(message || 'The store could not complete this request.');
  }
  return data;
}
