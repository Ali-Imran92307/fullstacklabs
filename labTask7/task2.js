// Persistent API for labTask3/EcommerceWebsite.
// Start with: node task2.js
// Data is stored in ecommerce-data.json and survives server restarts.
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { URL } = require('node:url');

const dataFile = path.join(__dirname, 'ecommerce-data.json');
const seed = {
  products: [
    { id: 1, name: 'Cedar incense holder', category: 'home', price: 34, stock: 20, image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=700&q=80' },
    { id: 2, name: 'Linen market tote', category: 'wear', price: 42, stock: 20, image: 'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?auto=format&fit=crop&w=700&q=80' },
    { id: 3, name: 'Sienna ceramic mug', category: 'home', price: 28, stock: 20, image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=700&q=80' },
    { id: 4, name: 'The Sunday notebook', category: 'paper', price: 18, stock: 20, image: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=700&q=80' },
  ],
  users: [],
  carts: {},
  orders: [],
  subscribers: [],
  counters: { products: 5, users: 1, orders: 1 },
};

let database;
let writeQueue = Promise.resolve();

async function loadDatabase() {
  try {
    database = JSON.parse(await fs.readFile(dataFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    database = structuredClone(seed);
    await saveDatabase();
  }
}

function saveDatabase() {
  writeQueue = writeQueue.then(() =>
    fs.writeFile(dataFile, JSON.stringify(database, null, 2), 'utf8'));
  return writeQueue;
}

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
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
}

function requiredString(value, field) {
  return typeof value === 'string' && value.trim()
    ? null
    : `${field} is required`;
}

function findById(resource, id) {
  return database[resource].find((item) => item.id === id);
}

function productInput(data) {
  const nameError = requiredString(data.name, 'name');
  if (nameError) return nameError;
  if (!['home', 'wear', 'paper'].includes(data.category)) {
    return 'category must be home, wear, or paper';
  }
  if (!Number.isFinite(data.price) || data.price <= 0) {
    return 'price must be a positive number';
  }
  if (data.stock !== undefined &&
      (!Number.isInteger(data.stock) || data.stock < 0)) {
    return 'stock must be a non-negative integer';
  }
  return null;
}

function userInput(data) {
  const nameError = requiredString(data.name, 'name');
  if (nameError) return nameError;
  const emailError = requiredString(data.email, 'email');
  if (emailError) return emailError;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) return 'email is invalid';
  if (typeof data.password !== 'string' || data.password.length < 8) {
    return 'password must be at least 8 characters';
  }
  return null;
}

function publicUser(user) {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

function cartItems(userId) {
  return (database.carts[userId] || []).map((line) => {
    const product = findById('products', line.productId);
    return product
      ? { ...line, product, lineTotal: Number((product.price * line.quantity).toFixed(2)) }
      : line;
  });
}

async function handle(req, res) {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url, 'http://localhost');
  const parts = url.pathname.split('/').filter(Boolean);
  const [resource, value, action] = parts;

  if (req.method === 'GET' && resource === 'products') {
    const category = url.searchParams.get('category');
    const products = category
      ? database.products.filter((product) => product.category === category)
      : database.products;
    if (value) {
      const product = findById('products', Number(value));
      return product
        ? send(res, 200, product)
        : send(res, 404, { error: 'Product not found' });
    }
    return send(res, 200, products);
  }

  if (resource === 'products' && ['POST', 'PUT', 'DELETE'].includes(req.method)) {
    const id = Number(value);
    const product = value ? findById('products', id) : null;
    if (req.method !== 'POST' && !product) return send(res, 404, { error: 'Product not found' });
    if (req.method === 'DELETE') {
      database.products = database.products.filter((item) => item.id !== id);
      await saveDatabase();
      return send(res, 200, { message: 'Product deleted' });
    }
    const body = await readBody(req);
    const record = req.method === 'PUT' ? { ...product, ...body } : body;
    const validationError = productInput(record);
    if (validationError) return send(res, 400, { error: validationError });
    if (req.method === 'POST') {
      const created = { id: database.counters.products++, stock: 0, ...body };
      database.products.push(created);
      await saveDatabase();
      return send(res, 201, created);
    }
    Object.assign(product, body);
    await saveDatabase();
    return send(res, 200, product);
  }

  if (req.method === 'POST' && resource === 'users' && ['signup', 'login'].includes(value)) {
    const body = await readBody(req);
    const existing = database.users.find((user) => user.email === body.email);
    if (value === 'login') {
      if (!existing || existing.passwordHash !== crypto.createHash('sha256').update(body.password || '').digest('hex')) {
        return send(res, 401, { error: 'Invalid email or password' });
      }
      return send(res, 200, { user: publicUser(existing), token: crypto.randomUUID() });
    }
    const validationError = userInput(body);
    if (validationError) return send(res, 400, { error: validationError });
    if (existing) return send(res, 409, { error: 'Email is already registered' });
    const user = {
      id: database.counters.users++,
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      passwordHash: crypto.createHash('sha256').update(body.password).digest('hex'),
    };
    database.users.push(user);
    await saveDatabase();
    return send(res, 201, { user: publicUser(user), token: crypto.randomUUID() });
  }

  if (resource === 'cart' && value) {
    const userId = value;
    if (req.method === 'GET') return send(res, 200, cartItems(userId));
    if (req.method === 'POST') {
      const body = await readBody(req);
      const product = findById('products', Number(body.productId));
      if (!product || !Number.isInteger(body.quantity) || body.quantity < 1) {
        return send(res, 400, { error: 'productId and a positive integer quantity are required' });
      }
      const cart = database.carts[userId] || [];
      const line = cart.find((item) => item.productId === product.id);
      if (line) line.quantity += body.quantity;
      else cart.push({ productId: product.id, quantity: body.quantity });
      database.carts[userId] = cart;
      await saveDatabase();
      return send(res, 201, cartItems(userId));
    }
    if (req.method === 'DELETE') {
      database.carts[userId] = [];
      await saveDatabase();
      return send(res, 200, { message: 'Cart cleared' });
    }
  }

  if (req.method === 'POST' && resource === 'orders') {
    const body = await readBody(req);
    const emailError = requiredString(body.customerEmail, 'customerEmail');
    const addressError = requiredString(body.address, 'address');
    if (emailError || addressError) {
      return send(res, 400, { error: emailError || addressError });
    }
    const items = body.items || database.carts[body.customerEmail] || [];
    if (!Array.isArray(items) || !items.length) return send(res, 400, { error: 'At least one item is required' });
    const orderItems = items.map((item) => {
      const product = findById('products', Number(item.productId));
      if (!product || !Number.isInteger(item.quantity) || item.quantity < 1) return null;
      return { productId: product.id, name: product.name, price: product.price, quantity: item.quantity };
    });
    if (orderItems.includes(null)) return send(res, 400, { error: 'Order contains an invalid product or quantity' });
    const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const order = {
      id: database.counters.orders++,
      customerEmail: body.customerEmail,
      address: body.address,
      items: orderItems,
      total: Number(total.toFixed(2)),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    database.orders.push(order);
    delete database.carts[body.customerEmail];
    await saveDatabase();
    return send(res, 201, order);
  }

  if (req.method === 'GET' && resource === 'orders') {
    const orders = url.searchParams.get('customerEmail')
      ? database.orders.filter((order) => order.customerEmail === url.searchParams.get('customerEmail'))
      : database.orders;
    return send(res, 200, orders);
  }

  if (req.method === 'POST' && resource === 'newsletter') {
    const body = await readBody(req);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email || '')) return send(res, 400, { error: 'A valid email is required' });
    if (!database.subscribers.includes(body.email)) database.subscribers.push(body.email);
    await saveDatabase();
    return send(res, 201, { message: 'Subscribed successfully' });
  }

  return send(res, 404, { error: 'Endpoint not found' });
}

const server = http.createServer(async (req, res) => {
  try {
    await handle(req, res);
  } catch (error) {
    if (error.status) return send(res, error.status, { error: error.message });
    console.error(error);
    send(res, 500, { error: 'Server error' });
  }
});

loadDatabase()
  .then(() => server.listen(3005, () => {
    console.log('E-commerce API: http://localhost:3005/products');
  }))
  .catch((error) => {
    console.error('Could not load persistent data:', error);
    process.exitCode = 1;
  });