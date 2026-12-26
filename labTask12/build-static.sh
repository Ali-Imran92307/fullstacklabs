#!/bin/sh
set -eu
if [ -n "${VITE_API_URL:-}" ]; then
  cd frontend
  npm ci --include=dev
  VITE_PUBLIC_DEMO=false VITE_STATIC_CATALOG=false npm run build -- --base=./
  exit 0
fi
cd backend
npm ci --include=dev
npm run build
cd ../frontend
npm ci --include=dev
VITE_PUBLIC_DEMO=true VITE_STATIC_CATALOG=true npm run build -- --base=./
node --input-type=commonjs <<'JS'
const fs = require('node:fs');
const { SEED_PRODUCTS } = require('../backend/dist/products/products.service.js');
const catalog = SEED_PRODUCTS.map((product, index) => ({ id: index + 1, ...product }));
fs.writeFileSync('dist/products.json', JSON.stringify(catalog));
JS
