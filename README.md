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

Generate and commit a Drizzle migration whenever the schema changes. `npm run db:migrate` applies committed Drizzle migrations, then the PostGIS SQL migrations, without pushing schema changes directly to the database. It also upgrades the known pre-Drizzle schema in place before recording its initial migration; unrecognized or partial schemas are left untouched and reported. Back up production databases before migrating. `npm run db:seed` creates `admin@drunky.dev` with password `AdminPassw0rd!` and demo users.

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
