# Ease Home CRM

Ease Home CRM is a role-based real-estate customer relationship management system. It uses a React frontend, a Node.js/Express API, and MongoDB for persistent storage.

## Technology

- Frontend: React 19, JavaScript, HTML5, CSS3, Vite
- Backend: Node.js, Express 5, JavaScript
- Database: MongoDB 8 with the official MongoDB Node.js driver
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

The local database is stored in the Docker volume `ease_home_mongodb_data`. Running `npm run db:seed` replaces the sample records for the default organization.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run the React and Node development servers |
| `npm run build` | Build the React application |
| `npm start` | Run the Node API and serve the built frontend |
| `npm run db:start` | Start MongoDB |
| `npm run db:stop` | Stop MongoDB |
| `npm run db:init` | Create MongoDB indexes |
| `npm run db:seed` | Load the local sample data |
| `npm run db:setup` | Start, initialize, and seed MongoDB |

Full documentation is available in [docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md).

## Default local accounts

The local seed creates Super Admin, Admin, Manager, and Telecaller accounts. Credentials are intended for local development only and must be changed before a production deployment.

## Deployment note

This working copy has not been pushed to Git or deployed. For production, provide `MONGODB_URI`, `MONGODB_DB`, and a strong `JWT_SECRET` in the hosting environment.
