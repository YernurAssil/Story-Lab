import app from "./app";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { applyKazakhTalesOnce, applyTaleAudioOnce, applyTaleImagesOnce } from "./seed-sync";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

// Creates the tables on a fresh database and adds any columns that older
// databases (for example one exported from Replit) may be missing.
async function runMigrations() {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS stories (
        id               TEXT PRIMARY KEY,
        title            TEXT NOT NULL,
        category         TEXT NOT NULL,
        description      TEXT NOT NULL,
        content          TEXT NOT NULL,
        cover_emoji      TEXT NOT NULL,
        video_url        TEXT,
        video_file       TEXT,
        quiz_enabled     BOOLEAN NOT NULL DEFAULT false,
        quiz_questions   JSONB NOT NULL DEFAULT '[]'::jsonb,
        audio_file       TEXT,
        images           JSONB NOT NULL DEFAULT '[]'::jsonb,
        voice_recordings JSONB NOT NULL DEFAULT '[]'::jsonb,
        is_favorite      BOOLEAN NOT NULL DEFAULT false,
        read_count       INTEGER NOT NULL DEFAULT 0,
        rating           REAL NOT NULL DEFAULT 0,
        rating_count     INTEGER NOT NULL DEFAULT 0,
        created_at       BIGINT NOT NULL
      )
    `);
    await db.execute(sql`
      ALTER TABLE stories
        ADD COLUMN IF NOT EXISTS video_url        TEXT,
        ADD COLUMN IF NOT EXISTS video_file       TEXT,
        ADD COLUMN IF NOT EXISTS quiz_enabled     BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS quiz_questions   JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS audio_file       TEXT,
        ADD COLUMN IF NOT EXISTS images           JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS voice_recordings JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS is_favorite      BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS read_count       INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS rating           REAL NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS rating_count     INTEGER NOT NULL DEFAULT 0
    `);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS video_files (
        key         TEXT PRIMARY KEY,
        data_base64 TEXT NOT NULL
      )
    `);
    await applyKazakhTalesOnce();
    await applyTaleImagesOnce();
    await applyTaleAudioOnce();
    console.log("DB migrations OK");
  } catch (err) {
    console.error("DB migration error:", err);
  }
}

runMigrations().then(() => {
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on port ${port}`);
  });
});
