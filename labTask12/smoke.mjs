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

const account = await fetch(base + '/api/auth/signup', {
  method: 'POST', headers: {'Content-Type':'application/json'},
  body: JSON.stringify({ email: 'admin@example.test', password: process.env.DB_PASSWORD }),
});
assert.equal(account.status, 201);
const { user } = await account.json();
assert.equal(user.role, 'customer');
const { writeFileSync } = await import('node:fs');
writeFileSync('/tmp/atelier-test-admin', user.id);
console.log('Storefront, proxy, catalog and registration passed.');
