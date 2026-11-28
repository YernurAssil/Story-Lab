import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Copy .env.example to .env and fill it in.",
  );
}

const connectionString = process.env.DATABASE_URL;

// Hosted Postgres (Neon, Supabase, Render...) requires SSL; a local
// Postgres usually does not. Allow overriding with DATABASE_SSL=true|false.
const isLocal = /@(localhost|127\.0\.0\.1|postgres|db)(:|\/)/.test(connectionString);
const useSsl =
  process.env.DATABASE_SSL !== undefined
    ? process.env.DATABASE_SSL === "true"
    : !isLocal;

export const pool = new pg.Pool({
  connectionString,
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  max: Number(process.env.DATABASE_POOL_MAX ?? 5),
});

export const db = drizzle(pool, { schema });

export * from "./schema";
