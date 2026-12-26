# Lab Task 12 — Atelier store

The React storefront uses the NestJS products API and a separate PostgreSQL
database named `lab12`. The original lab folders are independent.

## Live lab demo

[Open the demo on GitHub Pages](https://ali-imran92307.github.io/fullstacklabs/).
After Docker verification succeeds on main, Pages publishes the React build.
Guests can browse and build a cart. Sign up with an email address and a
password of 10–128 characters to check out and open **My orders**. Sessions
expire after 24 hours. Log out from the account page.

## Admin setup

Register an account you control. In PostgreSQL, verify its UUID in the
`accounts` table. Set the server variable `ADMIN_USER_ID` to that UUID and
redeploy the API. With Compose, set it in `labTask12/.env` and recreate the
backend. Sign in again to open **Admin dashboard**. Never grant access
based solely on an email address because signup does not verify email ownership.

Only the administrator can create, edit and delete products and read
`GET /api/orders`. Signed-in shoppers use `GET /api/orders/mine`. Existing
guest orders stay visible only to the administrator. Deleting a product
preserves its name and price in earlier orders.

## Connect Pages to hosted PostgreSQL

Deploy `labTask12/backend` as a Docker service with `PUBLIC_DEMO=true` and
`DATABASE_URL` referencing the PostgreSQL service's private connection URL.
Use `/api/products` as the health check. Keep database credentials on the server.
Set the GitHub Actions repository variable `ATELIER_API_URL` to the public
HTTPS backend URL ending in `/api`, then run Atelier CI/CD on main.
Pages checks the live catalog and CORS before publishing. With the variable
set, product requests go directly to the API. Clearing it and rerunning
the workflow restores the static snapshot.

## Optional Render demo

For a standalone, read-only demo use a free Docker web service with root
directory `labTask12` and Dockerfile `./Dockerfile`. Leave `DB_HOST` unset.
The container starts a private PostgreSQL instance on a Unix socket and seeds
a disposable catalog on every start. No persistent data is stored in this mode.

### Optional managed database

[Deploy the blueprint](https://dashboard.render.com/blueprint/new?repo=https://github.com/Ali-Imran92307/fullstacklabs)
using the free web and database plans. Render builds the combined Dockerfile
from the same revision after CI checks pass. The public demo restricts the API
to reads. Check the assigned HTTPS URL and its `/api/products` response.
The [free database expires after 30 days](https://render.com/docs/free).

## Deploy with Docker Compose

Run these commands from the repository root with Docker and Compose v2 installed.
Set a unique, random `DB_PASSWORD` in the new file before starting the stack.

```powershell
cd labTask12
Copy-Item .env.example .env
notepad .env
docker compose up -d --build --wait
docker compose ps
```

Open [Atelier](http://localhost:8080). Nginx proxies `/api/` to NestJS.
Only the storefront port is published and it binds to loopback. Run
`docker compose down` to stop the stack. The catalog volume keeps product
data between runs. Changing the file does not rotate an existing DB password.

## CI/CD

[GitHub Actions](../.github/workflows/atelier.yml) builds both images on
Lab 12 pull requests and main pushes. It deploys a temporary Compose stack,
checks the storefront bundle, API proxy, validation and product CRUD, then
checks the public demo and removes the test volume. Run `node smoke.mjs` only
against a fresh test stack. Main runs save all three application images as
a three-day workflow artifact. Extract the ZIP and run `docker load -i atelier.tar.gz`.
Set `IMAGE_PREFIX=ghcr.io/ali-imran92307/fullstacklabs-atelier` and `TAG` to the
full commit SHA in the Compose environment to run with `docker compose up --no-build`.
The workflow also attempts GHCR publication, required for the optional SSH rollout.
Use Actions → Atelier CI/CD → Run workflow on main to repeat a release.

### Persistent deployment

1. Prepare a Linux x86-64 host with Docker Compose v2 and a dedicated SSH
   account with Docker access. Create `~/atelier/.env` with mode 600 and
   set `DB_PASSWORD` using a random hex value. Keep this file on the server.
2. Configure GitHub's production environment with secrets `ATELIER_SERVER`
   (user@hostname), `ATELIER_SSH_KEY` (private deployment key), and
   `ATELIER_KNOWN_HOSTS` (independently verified SSH host key line).
   Restrict deployments to main. Set the repository Actions variable
   `ATELIER_DEPLOY` to `true` and run the workflow.
3. Verify on the host with `curl -f http://127.0.0.1:8080/api/products`.
   Keep this lab private. Product writes are unauthenticated. Before public
   access, add authorization, TLS, database backups and versioned migrations
   in place of TypeORM schema synchronization.

The deployment script records the last healthy SHA in `~/atelier/current`
and retries that release if the new stack fails health checks. Rollback
restores application images only. It cannot reverse database changes.

## Start the backend without Docker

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
Checkout posts a UUID and item IDs with quantities to `POST /api/orders`.
PostgreSQL stores the order with a timestamp, item snapshots and a total in
USD cents. Stock decreases in the same transaction. Retrying an unchanged
cart with the same UUID returns the original order. No payments are taken,
shipping is not arranged, and newsletter signup is a demo.
