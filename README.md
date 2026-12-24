# Ease Home CRM

Ease Home CRM is a role-based real-estate customer relationship management system. It uses a React frontend, a Node.js/Express API, and Supabase PostgreSQL for persistent storage.

## Technology

- Frontend: React 19, JavaScript, HTML5, CSS3, Vite
- Backend: Node.js, Express 5, JavaScript
- Database: Supabase PostgreSQL 17, accessed through the official PostgreSQL Node.js driver
- Authentication: JWT stored in an HTTP-only cookie
- Password security: bcrypt
- Local infrastructure: Docker Compose

## Local setup

```bash
npm install
npm run db:setup
npm run build
npm start
```

Open [http://localhost:4175](http://localhost:4175).

The local PostgreSQL database is stored in the Docker volume `ease_home_pgdata`. Running `npm run db:seed` loads the development accounts and CRM sample records.

## Progressive Web App

The CRM is installable as a PWA from supported desktop and mobile browsers. It provides a standalone manifest, branded app icon, cached application shell, connection status, install controls, update controls, and dashboard/property shortcuts.

Live CRM data and all `/api/` requests remain network-only. Private records and write operations are never stored in the offline cache.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run the React and Node development servers |
| `npm run build` | Build the React application |
| `npm start` | Run the Node API and serve the built frontend |
| `npm run db:start` | Start local PostgreSQL |
| `npm run db:stop` | Stop local PostgreSQL |
| `npm run db:migrate` | Apply the CRM PostgreSQL schema and migrations |
| `npm run db:seed` | Load the local sample data |
| `npm run db:setup` | Start, migrate, and seed local PostgreSQL |

Full documentation is available in [docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md).

## Default local accounts

The local seed creates Super Admin, Admin, Manager, and Telecaller accounts. Credentials are intended for local development only and must be changed before a production deployment.

## Deployment note

For production, use the Supabase transaction-pooler connection string as `DATABASE_URL`, keep `DB_POOL_MAX` small for serverless workloads, and provide a strong `JWT_SECRET`. Database credentials remain server-side and must never be exposed to React.

If Vercel logs show `ENOTFOUND` for an IPv6-only `db.<project-ref>.supabase.co` address, open the project's **Connect** panel and select **Transaction pooler**. Replace the production `DATABASE_URL` with that URI, including its project-qualified username and port 6543. Alternatively, keep the existing direct URI and set `SUPABASE_POOLER_HOST` to just the displayed shared pooler hostname ending in `.pooler.supabase.com`. This version of the server will adapt the username and port automatically. Redeploy and verify that `/api/health` reports `postgresql`.
