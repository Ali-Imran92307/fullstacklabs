// Creates the database named in DB_NAME if it does not exist yet.
require('dotenv').config();
const { Client } = require('pg');

const name = process.env.DB_NAME || 'lab10';

(async () => {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: 'postgres',
  });
  await client.connect();
  const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
  if (rowCount) {
    console.log(`Database "${name}" already exists`);
  } else {
    await client.query(`CREATE DATABASE "${name.replace(/"/g, '""')}"`);
    console.log(`Database "${name}" created`);
  }
  await client.end();
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
