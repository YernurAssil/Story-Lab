# Ertegi Lab

Kazakh-language interactive fairy-tale library. pnpm monorepo:

- `artifacts/ertegi-lab`: React + Vite frontend
- `artifacts/api-server`: Express 5 API (serves the built frontend in production)
- `lib/db`: Drizzle ORM + PostgreSQL (`pg` driver, works with any Postgres)
- `lib/api-spec`, `lib/api-zod`, `lib/api-client-react`: OpenAPI spec and generated code

Deployment and setup guide (in Kazakh): [DEPLOY.kk.md](./DEPLOY.kk.md)

## Run locally

Requires Node 22+, pnpm 10 (`corepack enable`), and a Postgres database.

```sh
cp .env.example .env        # then set DATABASE_URL
pnpm install
pnpm dev                    # API on :8080, site on http://localhost:5173
```

Tables are created automatically when the API starts. Set `ADMIN_PASSWORD` to require a password for adding, editing and deleting stories.

## Production

```sh
pnpm run build:app          # builds frontend + API bundle
pnpm start                  # serves everything on $PORT
```

Or build the `Dockerfile`. `render.yaml` deploys it to Render's free plan.

Other commands: `pnpm run typecheck`, `pnpm --filter @workspace/api-spec run codegen`.
