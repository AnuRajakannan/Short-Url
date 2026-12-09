# Shortly — URL shortener

Node.js + Express + PostgreSQL (Prisma) API, React + Vite frontend.

```
backend/    Express API (accounts, URL management, public redirects)
frontend/   React SPA
```

## Run locally

```bash
# 1. Backend
cd backend
cp .env.example .env          # set DATABASE_URL
npm install
npm run db:migrate            # create/upgrade tables
npm run dev                   # http://localhost:3000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env          # VITE_API_BASE_URL=http://localhost:3000
npm install
npm run dev                   # http://localhost:5173
```

Set `JWT_ACCESS_SECRET` in `backend/.env` (>= 32 random characters, see `.env.example`).
Open the app and **create an account**: every URL belongs to a user.

### URLs created before accounts existed
They keep redirecting but belong to nobody. After registering, assign them:

```bash
cd backend && npm run claim-legacy -- you@example.com
```

## API

### Authentication: JWT access token + rotating refresh token

| Token | Lifetime | Where it lives | Used for |
|---|---|---|---|
| **Access token** (JWT, HS256) | 15 min | JSON response body; the SPA keeps it **in memory** and sends `Authorization: Bearer <token>` | every API call except redirects |
| **Refresh token** (random 256-bit, only its hash is stored) | 7 days idle, 30 days absolute | `httpOnly` cookie, `Path=/auth`, `SameSite=Lax`, `Secure` in production | `POST /auth/refresh` only |

- **Rotation:** every refresh retires the used token and issues a new one in the same *family* (one family per login).
- **Reuse detection:** presenting an already-used token (outside a 10 s grace window for multi-tab races) means it was
  stolen, so the whole family is revoked and both parties must log in again.
- **Logout** revokes the family. Access tokens are stateless, so one already issued stays valid until it expires (max 15 min).
- The SPA refreshes silently: a `401` triggers one `POST /auth/refresh` (shared by parallel requests), then replays the request.
  On page load it calls `/auth/refresh` to restore the session from the cookie.

Errors are always `{ "message", "code", "requestId", "errors"? }`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | – | Create account + log in → `{ user, accessToken, tokenType, expiresIn }` + refresh cookie |
| POST | `/auth/login` | – | Same response; failed attempts are rate limited |
| POST | `/auth/refresh` | refresh cookie | Rotate refresh token, get a new access token |
| POST | `/auth/logout` | refresh cookie | Revoke this login (204) |
| GET | `/auth/me` | Bearer | Current user |
| POST | `/shorten` | Bearer | `{ url, shortCode? }` → 201 |
| GET | `/shorten?page&limit&search` | Bearer | Your URLs, newest first |
| GET | `/shorten/:shortCode` | Bearer | Details |
| GET | `/shorten/:shortCode/stats` | Bearer | `accessCount`, `lastAccessedAt`, dates |
| PUT | `/shorten/:shortCode` | Bearer | `{ url }` |
| DELETE | `/shorten/:shortCode` | Bearer | 204 |
| GET | `/:shortCode` | – | 302 redirect, counts the click (not for `HEAD`) |
| GET | `/health`, `/ready` | – | Liveness / readiness (database ping) |

Someone else's URL always answers 404 (indistinguishable from a missing one).
Reserved short codes: `shorten`, `auth`, `health`, `ready`.

## Tests

```bash
cd backend
npm test                      # unit tests, no database needed
TEST_DATABASE_URL="postgresql://USER:PASS@localhost:5432/url_shortener_test" \
  npm run test:integration    # real API + database; wipes that database!
```

`TEST_DATABASE_URL` must name a database ending in `_test` (the runner refuses anything else).
CI (`.github/workflows/ci.yml`) runs both plus the frontend lint/build and Docker builds.

## Deploy

1. Provision PostgreSQL. Apply migrations on every release: `npm run db:deploy` (in `backend/`).
2. Backend environment (see `backend/.env.example`). **Required in production:**
   `NODE_ENV=production`, `DATABASE_URL`, `JWT_ACCESS_SECRET`, `BASE_URL` (public API origin), `FRONTEND_URL` (app origin),
   and `TRUST_PROXY=1` when behind a load balancer.
3. Frontend: build with `VITE_API_BASE_URL=<public API origin>` and serve `dist/` with SPA fallback.
4. Serve everything over **HTTPS**. The refresh cookie is `Secure` in production. Put the app and API on the
   same site (e.g. `app.example.com` + `api.example.com`) so the `SameSite=Lax` refresh cookie is sent; for
   different sites set `COOKIE_SAMESITE=none`.
5. Probes: liveness `/health`, readiness `/ready`.

`docker-compose.yml` builds the full stack (Postgres, migrations, API, web). Copy
`.env.compose.example` to `.env`, fill it in, `docker compose up -d --build`, and put a TLS proxy in front.

## Known limits
- No password reset or email verification (no email service is wired up).
- No account deletion / password change endpoints.
- Rate limiting is per process, in memory. Running several API instances needs a shared store (e.g. Redis).
