# Lab Task 12: NestJS + PostgreSQL

Lab 9's request pipeline, with products stored in PostgreSQL through TypeORM
instead of an in-memory array.

## Setup

1. Have PostgreSQL running locally (default port 5432).
2. Copy `.env.example` to `.env` and set `DB_USER` / `DB_PASSWORD` for your
   Postgres install. Without a `.env`, the defaults in `.env.example` are used.
3. Install, create the database, and run:

```sh
npm install
npm run db:create
npm run start:dev
```

On first start TypeORM creates the `products` table from the entity
(`DB_SYNC=true`) and the service seeds six starter products if the table is empty.
Existing catalogs keep their rows. If schema sync is disabled, add the nullable
column with `ALTER TABLE products ADD COLUMN IF NOT EXISTS image text;`.

## API

Register or sign in with JSON email and password fields at `POST /api/auth/signup`
or `POST /api/auth/login`. Use the returned token in the Authorization header
as a Bearer token. `GET /api/auth/me` returns the current user and
`POST /api/auth/logout` revokes the session. Only the account configured by
`ADMIN_USER_ID` can write products and view the complete order list.

Base URL: `http://localhost:3000/api/products`

| Method | Path                       | Database operation         |
| ------ | -------------------------- | -------------------------- |
| GET    | `/products?category=paper` | `SELECT` (optional filter) |
| GET    | `/products/:id`            | `SELECT ... WHERE id`      |
| POST   | `/products`                | `INSERT`                   |
| PUT    | `/products/:id`            | `UPDATE`                   |
| DELETE | `/products/:id`            | `DELETE`                   |

## Structure

- `src/database/database.module.ts`: TypeORM Postgres connection, read from env vars.
- `src/products/product.entity.ts`: `products` table (id, name, category enum,
  numeric price, stock, optional HTTP(S) image URL, created/updated timestamps).
- `src/products/products.service.ts`: CRUD through `Repository<Product>`.

The request flow is unchanged from lab 9: middleware (request ID and logging),
guard (request context check), interceptor (timing and response headers), pipes
(DTO validation and positive product IDs), controller, and service. The global
exception filter formats both Nest HTTP errors and unexpected errors.
