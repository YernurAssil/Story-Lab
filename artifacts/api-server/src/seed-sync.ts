import { db, storiesTable } from "@workspace/db";
import { inArray, sql } from "drizzle-orm";
import { buildSeedStories } from "./seed-stories";

// Demo stories from the original Replit version that are not Kazakh tales
// (or are replaced by better versions in seed-stories.ts).
const OLD_DEMO_TITLES = [
  "Алтын Балық",
  "Батыр Ер Тостик",
  "Сиқырлы Орман",
  "Маша мен Аю",
  "Пеппа Шошқа",
];

const MARKER = "kazakh_tales_v1";

// Runs once per database: removes the old demo stories and adds the Kazakh
// tales that are missing (matched by title). Stories people created are kept.
export async function applyKazakhTalesOnce() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)
  `);
  const done = await db.execute(sql`SELECT 1 FROM app_meta WHERE key = ${MARKER}`);
  if (done.rows.length > 0) return;

  const existing = await db.select({ title: storiesTable.title }).from(storiesTable);
  // An empty database is seeded by GET /stories, so nothing to do here.
  if (existing.length > 0) {
    await db.delete(storiesTable).where(inArray(storiesTable.title, OLD_DEMO_TITLES));
    const have = new Set(existing.map((r) => r.title));
    const missing = buildSeedStories().filter((s) => !have.has(s.title));
    if (missing.length > 0) await db.insert(storiesTable).values(missing);
    console.log(`Kazakh tales: removed old demos, added ${missing.length}`);
  }

  await db.execute(sql`INSERT INTO app_meta (key, value) VALUES (${MARKER}, 'done')`);
}
