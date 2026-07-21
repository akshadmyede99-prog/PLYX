import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import dotenv from 'dotenv';

// Ensure env variables are loaded (useful if this file is imported early)
dotenv.config();

// Create a database connection pool using node-postgres (pg)
// We pass our DATABASE_URL (which contains the PgBouncer pooled Neon connection)
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  // Recommended production pool settings
  max: 10,                 // Maximum number of active connections in the pool
  idleTimeoutMillis: 30000, // Close idle connections after 30 seconds
  connectionTimeoutMillis: 10000, // Timeout connection attempts after 10 seconds (handles Neon cold starts)
});

// Catch unexpected errors on idle database connections (critical to prevent process crashes)
pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
});

// Wrap our node-postgres connection pool in the Prisma PostgreSQL adapter.
// This allows Prisma to use standard JavaScript database drivers rather than its old Rust engine.
const adapter = new PrismaPg(pool);

// Instantiate the Prisma Client with our database driver adapter.
// In development mode, we log queries, warnings, and errors to help with debugging.
const prisma = new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

export default prisma;
