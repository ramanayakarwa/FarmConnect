
const { Pool, types } = require('pg');
const dns = require('dns').promises;

require('dotenv').config();

// Preserve PostgreSQL DATE values as YYYY-MM-DD strings.
types.setTypeParser(types.builtins.DATE, (value) => value);

const isProduction = process.env.NODE_ENV === 'production';

// Check required environment variables without exposing their values.
const requiredEnv = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
];

const missingEnv = requiredEnv.filter(
  (key) => !process.env[key]
);

if (missingEnv.length > 0) {
  console.error('Missing database environment variables:', missingEnv);
}

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,

  // SSL is required for Neon in production.
  ...(isProduction && {
    ssl: {
      rejectUnauthorized: false,
    },
  }),

  connectionTimeoutMillis: 10000,
});

// Check Neon DNS resolution.
async function checkDatabaseDNS() {
  try {
    const result = await dns.lookup(process.env.DB_HOST);

    console.log('Neon DNS lookup successful:', {
      address: result.address,
      family: result.family,
    });
  } catch (error) {
    console.error('Neon DNS lookup failed:', {
      code: error.code,
      message: error.message,
    });
  }
}

// Test PostgreSQL connection.
async function checkDatabaseConnection() {
  let client;

  try {
    client = await pool.connect();

    console.log('PostgreSQL Connected Successfully');

  } catch (error) {
    console.error('PostgreSQL Connection Failed:', {
      name: error.name,
      code: error.code,
      message: error.message,
    });
  } finally {
    if (client) {
      client.release();
    }
  }
}

// Run diagnostics.
if (process.env.DB_HOST) {
  checkDatabaseDNS();
  checkDatabaseConnection();
}

// Export connection pool.
module.exports = pool;
