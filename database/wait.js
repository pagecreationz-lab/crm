import 'dotenv/config';
import pg from 'pg';

for (let attempt = 1; attempt <= 30; attempt += 1) {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    await client.end();
    console.log('PostgreSQL is ready.');
    process.exit(0);
  } catch {
    await client.end().catch(() => {});
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}
throw new Error('PostgreSQL did not become ready in time.');
