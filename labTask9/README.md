# Lab Task 9: NestJS request pipeline

Install dependencies and run the API from this directory:

```sh
npm install
npm run start:dev
```

The API is available at `http://localhost:3000/api/products` and supports
product listing/filtering, lookup, creation, updates, and deletion.

The request flow is middleware (request ID and logging), guard (request
context check), interceptor (timing and response headers), pipes (DTO
validation and positive product IDs), controller, and service. The global
exception filter formats both Nest HTTP errors and unexpected errors.
