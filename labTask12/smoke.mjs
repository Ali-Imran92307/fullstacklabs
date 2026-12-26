import assert from 'node:assert/strict';

const base = 'http://127.0.0.1:8080';
const url = base + '/api/products';
const html = await (await fetch(base)).text();
assert.match(html, /Atelier/);
const asset = html.match(/src="(\/assets\/[^"]+\.js)"/)[1];
const js = await (await fetch(base + asset)).text();
assert.ok(js.includes('/api') && !js.includes('localhost:3000'));
const catalog = await (await fetch(url)).json();
assert.equal(catalog.length, 6);

const product = {name: 'CI notebook', price: 5.25, category: 'paper', stock: 3};
const send = (path, method, data) => fetch(url + path, {
  method, headers: {'Content-Type':'application/json'}, body: JSON.stringify(data)
});
assert.equal((await send('', 'POST', {...product, stock: -1})).status, 400);
const response = await send('', 'POST', product);
assert.equal(response.status, 201);
const path = '/' + (await response.json()).id;
assert.equal((await send(path, 'PUT', {stock: 2})).status, 200);
const saved = await (await fetch(url + path)).json();
assert.equal(saved.stock, 2);
assert.equal(saved.price, product.price);
assert.equal((await send(path, 'DELETE')).status, 200);
assert.equal((await fetch(url + path)).status, 404);
console.log('Storefront, proxy, catalog, validation and product CRUD passed.');
