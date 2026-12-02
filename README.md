# TSTPPM — IT Portfolio Project Management

Internal web app for IT portfolio planning and issue tracking (JIRA-style workflows + Gantt, calendar, and delivery dashboards).

**Stack:** Next.js (App Router) + TypeScript + Prisma + PostgreSQL  
**Auth (stubs):** email/password + Google Authenticator MFA (TOTP)  
**Deploy:** Docker Compose locally and on a private Linux cloud host

## Prerequisites

- Node.js 22+
- Docker + Docker Compose
- `openssl` (to generate secrets)

## Quick start (Docker Compose)

```bash
cp .env.example .env
# Set AUTH_SECRET to a long random value, e.g.:
#   openssl rand -base64 48

docker compose up --build
```

App: http://localhost:3000  
Postgres: `localhost:5432` (user/db/password from `.env`)

On first start the app container runs `prisma migrate deploy`, then serves Next.js on port 3000.

### Dev profile (hot reload)

```bash
docker compose --profile dev up postgres app-dev
```

## Local Node (without building the app image)

```bash
cp .env.example .env
docker compose up -d postgres
npm ci
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `AUTH_SECRET` | yes | HMAC key for signed session cookies |
| `PASSWORD_PEPPER` | no | Extra secret mixed into password hashes |
| `APP_NAME` | no | Shown in TOTP issuer label (default `TSTPPM`) |
| `APP_URL` | no | Public base URL |
| `POSTGRES_*` | Compose | Credentials for the Postgres service |

See `.env.example` for defaults. `.env` is gitignored.

## Auth stubs

API placeholders (secure patterns; wire UI next):

| Method | Path | Notes |
| --- | --- | --- |
| `POST` | `/api/auth/register` | email + password (≥10 chars) |
| `POST` | `/api/auth/login` | returns `mfaRequired` when TOTP enrolled |
| `POST` | `/api/auth/mfa/setup` | returns `otpauthUrl` + secret for Google Authenticator |
| `POST` | `/api/auth/mfa/verify` | verify 6-digit code; complete login / enable MFA |
| `POST` | `/api/auth/logout` | clear session cookie |

Sessions are httpOnly signed cookies (`AUTH_SECRET`). Encrypt TOTP secrets at rest before production.

## App shell routes

Shared nav:

`/portfolio` · `/projects` · `/products` · `/organisations` · `/stakeholders` · `/issues` · `/board` · `/gantt` · `/calendar` · `/dashboards` · `/login`

### Organisations, products & stakeholders

CRUD for organisations (with multi type tags), products, configurable project types, and PMI/PMBOK-style project stakeholder registers:

| UI | API |
| --- | --- |
| `/organisations`, `/organisations/new`, `/organisations/[id]/edit`, `/organisations/tags` | `GET/POST /api/organisations`, `GET/PATCH/DELETE /api/organisations/[id]`, `GET/POST /api/organisation-tags`, `PATCH/DELETE /api/organisation-tags/[id]` |
| `/products`, `/products/new`, `/products/[id]/edit` | `GET/POST /api/products`, `GET/PATCH/DELETE /api/products/[id]` |
| `/project-types` | `GET/POST /api/project-types`, `GET/PATCH/DELETE /api/project-types/[id]` |
| `/stakeholders`, `/stakeholders/new`, `/stakeholders/[id]/edit` | `GET/POST /api/stakeholders`, `GET/PATCH/DELETE /api/stakeholders/[id]` |
| `/projects` (create/list), `/projects/[projectId]/edit`, `/projects/[projectId]/stakeholders` (register) | `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/[projectId]`, `GET/POST /api/projects/[projectId]/stakeholders`, `PATCH/DELETE …/stakeholders/[id]` |

**Project types (seeded, configurable):** Internal / Customer (main → organisation) · Product Development (main → product). Add more under `/project-types`.

**Organisation tags (seeded):** Internal, Customer, Vendor, Partner, Regulatory — multiple tags per org.

**Stakeholder register (PMBOK):** classification (internal/external), power/interest grid, engagement levels (unaware → leading), current vs desired engagement, strategy notes. Defaults seed TS Technologies + sample product `TSTPPM`.

Migrations (Docker `prisma migrate deploy` on app start):

- `prisma/migrations/20261202070000_organisations_stakeholders`
- `prisma/migrations/20261202100000_project_types_products_pmi_stakeholders`

## Production notes (private Linux cloud)

1. Provision a host with Docker Engine + Compose.
2. Copy the repo (or CI artifact), set a strong `AUTH_SECRET` / DB password in `.env` (or a secrets manager mounted as env).
3. Prefer binding Postgres to an internal network only; do not publish `5432` publicly.
4. Put a reverse proxy (nginx/Caddy/Traefik) in front of the app for TLS termination.
5. Run: `docker compose up -d --build`
6. Back up the `postgres_data` volume; run migrations via the app image (`prisma migrate deploy` on start).
7. Rotate `AUTH_SECRET` / `PASSWORD_PEPPER` carefully — changing the pepper invalidates existing password hashes.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
| `npm run db:generate` | `prisma generate` |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:deploy` | `prisma migrate deploy` |

## License

Private / internal use.
