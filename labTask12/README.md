# Lab Task 12 — Atelier store

The React storefront uses the NestJS products API and a separate PostgreSQL
database named `lab12`. The original lab folders are independent.

## Start the backend

From the repository root in PowerShell, run the following once.

```powershell
cd labTask12/backend
npm ci
Copy-Item .env.example .env
```

Set `DB_USER` and `DB_PASSWORD` in `backend/.env` to your local PostgreSQL
credentials. With PostgreSQL running, continue in the same terminal.

```powershell
npm run db:create
npm run start:dev
```

Check [the product list](http://localhost:3000/api/products). An empty
database starts with six products.

## Start the frontend

In a second terminal from the repository root, run

```powershell
cd labTask12/frontend
npm ci
npm run dev
```

Open the URL printed by Vite. Publish a product and refresh the page to
verify that the product was saved. Cart quantities are limited by stock.
Checkout and newsletter signup are local demos.
