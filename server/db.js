import 'dotenv/config';
import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. Copy .env.example to .env.');

// Keep PostgreSQL DATE values as calendar-date strings. Converting them to a
// JavaScript Date shifts them through the server timezone and can show the
// previous day in HTML date inputs.
pg.types.setTypeParser(1082, value => value);

const databaseUrl = new URL(process.env.DATABASE_URL);
const isSupabase = databaseUrl.hostname.endsWith('.supabase.co')
  || databaseUrl.hostname.endsWith('.supabase.com');

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX || (isSupabase ? 5 : 10)),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 8_000,
  ssl: isSupabase ? { rejectUnauthorized:false } : undefined
});

pool.on('error', error => console.error('Unexpected PostgreSQL pool error', error));
