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

// pg-connection-string treats sslmode=require as certificate verification,
// which conflicts with Supabase's pooler certificate chain.  Strip URL-level
// SSL flags and use the explicit Supabase TLS policy below instead.
if (isSupabase) {
  databaseUrl.searchParams.delete('sslmode');
  databaseUrl.searchParams.delete('uselibpqcompat');
}

export const pool = new pg.Pool({
  connectionString: databaseUrl.toString(),
  max: Number(process.env.DB_POOL_MAX || (isSupabase ? 5 : 10)),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 8_000,
  ssl: isSupabase ? { rejectUnauthorized:false } : undefined
});

pool.on('error', error => console.error('Unexpected PostgreSQL pool error', error));
