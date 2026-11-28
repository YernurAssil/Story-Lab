import { db, storiesTable } from "@workspace/db";
import { eq, inArray, sql } from "drizzle-orm";
import { buildSeedStories, TALE_AUDIO, TALE_IMAGES } from "./seed-stories";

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

const IMAGES_MARKER = "kazakh_tale_images_v1";

// Runs once per database: gives the Kazakh tales their cover picture if they
// have no pictures yet.
export async function applyTaleImagesOnce() {
  const done = await db.execute(sql`SELECT 1 FROM app_meta WHERE key = ${IMAGES_MARKER}`);
  if (done.rows.length > 0) return;

  const rows = await db
    .select({ id: storiesTable.id, title: storiesTable.title, images: storiesTable.images })
    .from(storiesTable);
  for (const row of rows) {
    const image = TALE_IMAGES[row.title];
    if (image && (!row.images || row.images.length === 0)) {
      await db.update(storiesTable).set({ images: [image] }).where(eq(storiesTable.id, row.id));
    }
  }

  await db.execute(sql`INSERT INTO app_meta (key, value) VALUES (${IMAGES_MARKER}, 'done')`);
}

const AUDIO_MARKER = "kazakh_tale_audio_v1";

// Runs once per database: gives the Kazakh tales their narration if they
// have no audio yet.
export async function applyTaleAudioOnce() {
  const done = await db.execute(sql`SELECT 1 FROM app_meta WHERE key = ${AUDIO_MARKER}`);
  if (done.rows.length > 0) return;

  const rows = await db
    .select({ id: storiesTable.id, title: storiesTable.title, audioFile: storiesTable.audioFile })
    .from(storiesTable);
  for (const row of rows) {
    const audio = TALE_AUDIO[row.title];
    if (audio && !row.audioFile) {
      await db.update(storiesTable).set({ audioFile: audio }).where(eq(storiesTable.id, row.id));
    }
  }

  await db.execute(sql`INSERT INTO app_meta (key, value) VALUES (${AUDIO_MARKER}, 'done')`);
}
