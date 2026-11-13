// Updated ecommerce API example for labTask8.
// The production-style NestJS version is in src/products.
const http = require('node:http');
const { URL } = require('node:url');

const products = [
  { id: 1, name: 'Cedar incense holder', category: 'home', price: 34, stock: 20 },
  { id: 2, name: 'Linen market tote', category: 'wear', price: 42, stock: 20 },
];
let nextId = 3;

const send = (res, status, body) => {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(status === 204 ? undefined : JSON.stringify(body));
};

const readBody = async (req) => {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > 65536) {
      const error = new Error('Request body is too large');
      error.status = 413;
      throw error;
    }
  }
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const error = new Error('Invalid JSON');
    error.status = 400;
    throw error;
  }
};

function validateProduct(product) {
  if (typeof product.name !== 'string' || !product.name.trim()) return 'name is required';
  if (!['home', 'wear', 'paper'].includes(product.category)) {
    return 'category must be home, wear, or paper';
  }
  if (!Number.isFinite(product.price) || product.price <= 0) {
    return 'price must be a positive number';
  }
  if (!Number.isInteger(product.stock) || product.stock < 0) {
    return 'stock must be a non-negative integer';
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  try {
    const url = new URL(req.url, 'http://localhost');
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] !== 'products' || parts.length > 2 ||
        (parts[1] && !/^\d+$/.test(parts[1]))) {
      return send(res, 404, { error: 'Endpoint not found' });
    }
    const id = parts[1] ? Number(parts[1]) : null;
    const index = id === null ? -1 : products.findIndex((product) => product.id === id);

    if (req.method === 'GET') {
      if (id !== null && index < 0) return send(res, 404, { error: 'Product not found' });
      const category = url.searchParams.get('category');
      const result = id === null
        ? products.filter((product) => !category || product.category === category)
        : products[index];
      return send(res, 200, result);
    }
    if (!['POST', 'PUT', 'DELETE'].includes(req.method)) {
      return send(res, 405, { error: 'Method not allowed' });
    }
    if (req.method !== 'POST' && index < 0) {
      return send(res, 404, { error: 'Product not found' });
    }
    if (req.method === 'DELETE') {
      products.splice(index, 1);
      return send(res, 200, { message: 'Product deleted' });
    }
    const body = await readBody(req);
    const candidate = req.method === 'PUT'
      ? { ...products[index], ...body }
      : { ...body, stock: body.stock ?? 0 };
    const validationError = validateProduct(candidate);
    if (validationError) return send(res, 400, { error: validationError });
    if (req.method === 'POST') {
      const created = { id: nextId++, ...candidate };
      products.push(created);
      return send(res, 201, created);
    }
    products[index] = { ...candidate, id };
    return send(res, 200, products[index]);
  } catch (error) {
    console.error(error);
    return send(res, error.status || 500, {
      error: error.status ? error.message : 'Server error',
    });
  }
});

server.listen(3007, () => {
  console.log('Product API: http://localhost:3007/products');
});
