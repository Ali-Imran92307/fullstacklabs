# Lab Task 12 - Atelier React Store

The store loads and publishes products through Lab 12's NestJS API. Product
images and stock are saved in PostgreSQL. Filters and the cart run in React.
Checkout saves orders and deducts stock. Payment, shipping and newsletter
registration are not implemented.

## Run locally

First follow the [backend setup](../backend/README.md#setup) and keep the API
running. In a second terminal, from `labTask12/frontend`, run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To use a different API address, set
`VITE_API_URL=http://localhost:3000/api` in `labTask12/frontend/.env.local` with the
desired host and port, then restart Vite. To create a production build, run
`npm run build`.
