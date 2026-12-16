# Drunky

Drunky is a location-based social drinking and meetup PWA monorepo.

## Prerequisites

- Node.js 18+
- npm 10+
- Neon PostgreSQL with PostGIS enabled

## Setup

```bash
npm install
cp .env.example .env
```

Set `DATABASE_URL` and the JWT secrets before starting the API.

## Database

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

The migration creates PostGIS, pgcrypto, generated geography columns, and spatial indexes. `npm run db:seed` creates `admin@drunky.dev` with password `AdminPassw0rd!` and demo users.

## Development

```bash
npm run dev:api
npm run dev:web
```

Web: http://localhost:5173  
API: http://localhost:4000

## Production build

```bash
npm run build
```

Deploy the web app from `apps/web/dist`, the API build from `backend/dist`, and configure Neon/PostGIS storage and environment variables.

# Drunky
matching and socializing nearest people to have fun.
