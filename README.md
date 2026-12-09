# URL Shortener

Full-stack URL shortener with user accounts, link management and click stats.

- **Backend** (`backend/`): Node.js 22+, Express 5, Prisma 7 + PostgreSQL, JWT auth (short-lived access token + rotating refresh-token cookie), rate limiting, Helmet, Zod validation.
- **Frontend** (`frontend/`): React + Vite + Tailwind.

## Quick start (local dev)

Requirements: Node >= 22.18, PostgreSQL.

### 1. Backend

```bash
cd backend
cp .env.example .env      # set DATABASE_URL and JWT_ACCESS_SECRET
npm install
npm run db:generate
npm run db:migrate
npm run dev               # http://localhost:3000
```

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### 2. Frontend

```bash
cd frontend
echo 'VITE_API_BASE_URL=http://localhost:3000' > .env
npm install
npm run dev               # http://localhost:5173
```

`FRONTEND_URL` in `backend/.env` must include the frontend origin (`http://localhost:5173`), or CORS / CSRF origin checks reject requests.

## Configuration

All backend settings live in `backend/.env`; see [backend/.env.example](backend/.env.example) for the full list. The server refuses to start if required values are missing or invalid.

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default 3000) |
| `DATABASE_URL` | PostgreSQL connection string (URL-encode special characters in the password) |
| `BASE_URL` | Public origin used to build short links |
| `FRONTEND_URL` | Comma-separated allowed browser origins |
| `JWT_ACCESS_SECRET` | HS256 secret, 32+ chars |
| `TRUST_PROXY` | Proxy hops when behind a load balancer |

## API

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | no | Create account |
| POST | `/auth/login` | no | Log in, sets refresh cookie |
| POST | `/auth/refresh` | cookie | Rotate refresh token, get new access token |
| POST | `/auth/logout` | cookie | Log out |
| GET | `/auth/me` | yes | Current user |
| POST | `/shorten` | yes | Create short URL |
| GET | `/shorten` | yes | List your URLs |
| GET | `/shorten/:shortCode` | yes | Get one URL |
| GET | `/shorten/:shortCode/stats` | yes | Click stats |
| PUT | `/shorten/:shortCode` | yes | Update URL |
| DELETE | `/shorten/:shortCode` | yes | Delete URL |
| GET | `/:shortCode` | no | Redirect to the original URL |
| GET | `/health`, `/ready` | no | Liveness / readiness |

## Scripts (backend)

| Command | Description |
| --- | --- |
| `npm run dev` | Start with nodemon |
| `npm start` | Start in production mode |
| `npm test` | Unit tests |
| `npm run test:integration` | Integration tests (needs `TEST_DATABASE_URL`, DB name must end in `_test`) |
| `npm run db:migrate` | Create/apply migrations (dev) |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:studio` | Prisma Studio |

## Docker (production-style)

`docker-compose.yml` runs Postgres, migrations, the API and the static frontend.

```bash
cp .env.compose.example .env   # edit values
docker compose up -d --build
```

Put a TLS-terminating reverse proxy in front. Production cookies are `Secure`, so HTTPS is required, and the app and API should share a registrable domain.

## Troubleshooting

- **"Cannot reach the server" / `refresh` returns 404 in dev:** another process is probably bound to the same port (commonly 3000). Check with `lsof -nP -i :3000`, then stop it or change `PORT` and `VITE_API_BASE_URL`.
