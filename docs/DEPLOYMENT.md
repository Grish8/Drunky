# Deployment

## Neon

1. Create a Neon PostgreSQL database.
2. Set `DATABASE_URL`.
3. Ensure generated Drizzle migration files are committed, then run `npm run db:migrate` and `npm run db:seed`.

## Render API

1. Create a Node web service from this repository.
2. Set root to `backend`.
3. Build with `npm install && npm run build`.
4. Start with `npm start`.
5. Add every environment variable and set `NODE_ENV=production`, `COOKIE_SECURE=true`, and production CORS origins.

## Vercel web

1. Import `apps/web` as a Vite project.
2. Set `VITE_API_URL` and `VITE_SOCKET_URL` to the Render API origin.
3. Build with `npm run build`; output is `dist`.
4. Add SPA rewrites for all client routes.

Use managed object storage in production when Cloudinary credentials are available. Local disk storage is for development only.
