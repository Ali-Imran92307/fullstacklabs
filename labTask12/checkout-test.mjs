// Only runs against the isolated hosted-mode container in CI.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const api = 'http://127.0.0.1:8082/api/';
const post = (path, body) => fetch(api + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
const order = (items, checkoutId = randomUUID()) => post('orders', { checkoutId, items });
const product = await post('products', { name: 'CI notebook', category: 'paper', price: 3.15, stock: 3 });
assert.equal(product.status, 201);
const { id } = await product.json();
const stock = async () => (await (await fetch(api + 'products/' + id)).json()).stock;
assert.equal(await stock(), 3);
assert.equal((await fetch(api + 'products/' + id, { method: 'DELETE' })).status, 403);
assert.equal((await order([])).status, 400);
assert.equal((await order([{ id, quantity: 1, price: 0 }])).status, 400);
assert.equal((await order([{ id, quantity: 4 }, { id: 1, quantity: 1 }])).status, 409);
assert.equal(await stock(), 3);
const key = randomUUID();
const submit = () => order([{ id, quantity: 2 }], key);
const [first, second] = await Promise.all([submit(), submit()]);
assert.equal(first.status, 201);
assert.equal(second.status, 201);
const receipt = await first.json();
assert.equal(receipt.totalCents, 630);
assert.equal(receipt.id, (await second.json()).id);
assert.equal(await stock(), 1);
const buyLast = () => order([{ id, quantity: 1 }]);
const results = await Promise.all([buyLast(), buyLast()]);
assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
assert.equal(await stock(), 0);
