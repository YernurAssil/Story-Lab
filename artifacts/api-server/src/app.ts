import express, { type Express } from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import router from "./routes";

const app: Express = express();

// Videos and images are sent as base64 JSON, so requests can be large.
// Keep this below the host's RAM (free hosts usually give ~512 MB).
const bodyLimit = process.env.BODY_LIMIT ?? "100mb";

app.use(cors());
app.use(express.json({ limit: bodyLimit }));
app.use(express.urlencoded({ extended: true, limit: bodyLimit }));

app.use("/api", router);

if (process.env.NODE_ENV === "production") {
  const candidates = [
    process.env.STATIC_DIR,
    path.resolve(process.cwd(), "artifacts/ertegi-lab/dist/public"),
    path.resolve(__dirname, "../../ertegi-lab/dist/public"),
  ].filter((p): p is string => Boolean(p));
  const staticDir =
    candidates.find((p) => fs.existsSync(path.join(p, "index.html"))) ??
    candidates[0];

  app.use(express.static(staticDir));
  app.get("/{*path}", (_req, res) => {
    res.sendFile(path.join(staticDir, "index.html"));
  });
}

export default app;
