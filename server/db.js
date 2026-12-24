import 'dotenv/config';
import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. Copy .env.example to .env.');

// Keep PostgreSQL DATE values as calendar-date strings. Converting them to a
// JavaScript Date shifts them through the server timezone and can show the
// previous day in HTML date inputs.
pg.types.setTypeParser(1082, value => value);

const databaseUrl = new URL(process.env.DATABASE_URL);
// Allow an existing direct URL to use Supavisor without re-entering its password.
const directHost = /^db\.([a-z0-9]+)\.supabase\.co$/.exec(databaseUrl.hostname);
const poolerHost = process.env.SUPABASE_POOLER_HOST?.trim();
if (directHost && poolerHost) {
  if (!/^[a-z0-9-]+\.pooler\.supabase\.com$/i.test(poolerHost)) {
    throw new Error('SUPABASE_POOLER_HOST must be the shared transaction pooler hostname only');
  }
  databaseUrl.hostname = poolerHost;
  databaseUrl.port = '6543';
  databaseUrl.username = `${databaseUrl.username}.${directHost[1]}`;
}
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
