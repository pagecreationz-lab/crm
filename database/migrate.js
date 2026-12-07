import 'dotenv/config';
import fs from 'node:fs/promises';
import { pool } from '../server/db.js';

const sql = await fs.readFile(new URL('./schema.sql', import.meta.url), 'utf8');
await pool.query(sql);
console.log('Database schema applied.');
await pool.end();
