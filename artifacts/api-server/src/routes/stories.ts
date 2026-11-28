import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, storiesTable, videoFilesTable } from "@workspace/db";
import { randomUUID } from "crypto";
import { buildSeedStories } from "../seed-stories";
import { requireAdmin } from "../middlewares/admin";

const router = Router();

function mapStory(row: typeof storiesTable.$inferSelect) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description,
    content: row.content,
    coverEmoji: row.coverEmoji,
    videoUrl: row.videoUrl ?? undefined,
    videoFile: row.videoFile ?? undefined,
    quizEnabled: row.quizEnabled,
    audioFile: row.audioFile ?? undefined,
    images: (row.images as string[]) ?? [],
    voiceRecordings: (row.voiceRecordings as string[]) ?? [],
    quizQuestions: (row.quizQuestions as object[]) ?? [],
    isFavorite: row.isFavorite,
    readCount: row.readCount,
    rating: row.rating ?? 0,
    ratingCount: row.ratingCount ?? 0,
    createdAt: Number(row.createdAt),
  };
}

router.get("/stories", async (req, res) => {
  try {
    const rows = await db.select().from(storiesTable).orderBy(storiesTable.createdAt);
    if (rows.length === 0) {
      await db.insert(storiesTable).values(buildSeedStories());
      const seeded = await db.select().from(storiesTable).orderBy(storiesTable.createdAt);
      return res.json(seeded.map(mapStory));
    }
    return res.json(rows.map(mapStory));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/stories/reset", requireAdmin, async (req, res) => {
  try {
    await db.delete(storiesTable);
    const freshSeeds = buildSeedStories();
    await db.insert(storiesTable).values(freshSeeds);
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/stories/:id", async (req, res) => {
  try {
    const rows = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    if (!rows[0]) return res.status(404).json({ error: "Ертегі табылмады" });
    return res.json(mapStory(rows[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/stories", requireAdmin, async (req, res) => {
  try {
    const {
      title, category, description, content, coverEmoji,
      videoUrl, videoFile, quizEnabled, audioFile, images, voiceRecordings,
    } = req.body;
    const id = randomUUID();
    const now = Date.now();
    await db.insert(storiesTable).values({
      id,
      title,
      category,
      description,
      content,
      coverEmoji,
      videoUrl: videoUrl ?? null,
      videoFile: videoFile ?? null,
      quizEnabled: quizEnabled ?? false,
      audioFile: audioFile ?? null,
      images: images ?? [],
      voiceRecordings: voiceRecordings ?? [],
      isFavorite: false,
      readCount: 0,
      createdAt: now,
    });
    const rows = await db.select().from(storiesTable).where(eq(storiesTable.id, id));
    return res.status(201).json(mapStory(rows[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/stories/:id", requireAdmin, async (req, res) => {
  try {
    const rows = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    if (!rows[0]) return res.status(404).json({ error: "Ертегі табылмады" });
    const update: Partial<typeof storiesTable.$inferInsert> = {};
    const fields = ["title","category","description","content","coverEmoji","videoUrl","videoFile","quizEnabled","quizQuestions","audioFile","images","voiceRecordings","isFavorite","readCount"] as const;
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        (update as Record<string, unknown>)[field] = req.body[field];
      }
    }
    await db.update(storiesTable).set(update).where(eq(storiesTable.id, req.params.id));
    const updated = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    return res.json(mapStory(updated[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/stories/:id", requireAdmin, async (req, res) => {
  try {
    const rows = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    if (!rows[0]) return res.status(404).json({ error: "Ертегі табылмады" });
    await db.delete(storiesTable).where(eq(storiesTable.id, req.params.id));
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/stories/:id/favorite", async (req, res) => {
  try {
    const rows = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    if (!rows[0]) return res.status(404).json({ error: "Ертегі табылмады" });
    await db.update(storiesTable).set({ isFavorite: !rows[0].isFavorite }).where(eq(storiesTable.id, req.params.id));
    const updated = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    return res.json(mapStory(updated[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/stories/:id/read", async (req, res) => {
  try {
    const rows = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    if (!rows[0]) return res.status(404).json({ error: "Ертегі табылмады" });
    await db.update(storiesTable).set({ readCount: rows[0].readCount + 1 }).where(eq(storiesTable.id, req.params.id));
    const updated = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    return res.json(mapStory(updated[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/stories/:id/rate", async (req, res) => {
  try {
    const { rating } = req.body;
    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Рейтинг 1-5 аралығында болуы керек" });
    }
    const rows = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    if (!rows[0]) return res.status(404).json({ error: "Ертегі табылмады" });
    const prev = rows[0];
    const newCount = (prev.ratingCount ?? 0) + 1;
    const newRating = ((prev.rating ?? 0) * (prev.ratingCount ?? 0) + rating) / newCount;
    await db.update(storiesTable)
      .set({ rating: newRating, ratingCount: newCount })
      .where(eq(storiesTable.id, req.params.id));
    const updated = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    return res.json(mapStory(updated[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/stories/:id/voice-recordings", requireAdmin, async (req, res) => {
  try {
    const rows = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    if (!rows[0]) return res.status(404).json({ error: "Ертегі табылмады" });
    const recordings = [...((rows[0].voiceRecordings as string[]) ?? []), req.body.audioBase64];
    await db.update(storiesTable).set({ voiceRecordings: recordings }).where(eq(storiesTable.id, req.params.id));
    const updated = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    return res.json(mapStory(updated[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/stories/:id/voice-recordings/:index", requireAdmin, async (req, res) => {
  try {
    const rows = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    if (!rows[0]) return res.status(404).json({ error: "Ертегі табылмады" });
    const recordings = [...((rows[0].voiceRecordings as string[]) ?? [])];
    const idx = parseInt(req.params.index, 10);
    if (idx >= 0 && idx < recordings.length) recordings.splice(idx, 1);
    await db.update(storiesTable).set({ voiceRecordings: recordings }).where(eq(storiesTable.id, req.params.id));
    const updated = await db.select().from(storiesTable).where(eq(storiesTable.id, req.params.id));
    return res.json(mapStory(updated[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/videos", requireAdmin, async (req, res) => {
  try {
    const { key, dataBase64 } = req.body;
    await db.insert(videoFilesTable).values({ key, dataBase64 })
      .onConflictDoUpdate({ target: videoFilesTable.key, set: { dataBase64 } });
    return res.json({ key });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/videos/:key", async (req, res) => {
  try {
    const rows = await db.select().from(videoFilesTable).where(eq(videoFilesTable.key, req.params.key));
    if (!rows[0]) return res.status(404).json({ error: "Видео табылмады" });
    return res.json({ dataBase64: rows[0].dataBase64 });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Streaming endpoint — returns binary video directly, supports Range requests for seeking
router.get("/videos/:key/stream", async (req, res): Promise<void> => {
  try {
    const rows = await db.select().from(videoFilesTable).where(eq(videoFilesTable.key, req.params.key));
    if (!rows[0]) {
      res.status(404).json({ error: "Видео табылмады" });
      return;
    }

    const dataBase64: string = rows[0].dataBase64;

    // Extract MIME type and raw base64
    let mimeType = "video/mp4";
    let rawBase64 = dataBase64;
    if (dataBase64.startsWith("data:")) {
      const semi = dataBase64.indexOf(";");
      const comma = dataBase64.indexOf(",");
      mimeType = dataBase64.slice(5, semi);
      rawBase64 = dataBase64.slice(comma + 1);
    }

    const buffer = Buffer.from(rawBase64, "base64");
    const totalSize = buffer.length;

    const rangeHeader = req.headers["range"];

    if (rangeHeader) {
      // Parse "bytes=start-end"
      const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
      const start = parseInt(startStr, 10);
      const end = endStr ? parseInt(endStr, 10) : Math.min(start + 1024 * 1024 - 1, totalSize - 1);
      const chunkSize = end - start + 1;

      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${totalSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunkSize,
        "Content-Type": mimeType,
        "Cache-Control": "public, max-age=3600",
      });
      res.end(buffer.slice(start, end + 1));
    } else {
      res.writeHead(200, {
        "Content-Length": totalSize,
        "Content-Type": mimeType,
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=3600",
      });
      res.end(buffer);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/videos/:key", requireAdmin, async (req, res) => {
  try {
    await db.delete(videoFilesTable).where(eq(videoFilesTable.key, req.params.key));
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
