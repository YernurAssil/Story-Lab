import { createHash, timingSafeEqual } from "crypto";
import type { RequestHandler } from "express";

// Only someone who knows the admin password can add, edit or delete stories
// and upload media. ADMIN_PASSWORD (set on Render) overrides the built-in
// default. In local development (no NODE_ENV=production) everything is open.
const DEFAULT_ADMIN_PASSWORD = "StoryLab2026";

function adminPassword(): string | undefined {
  const value = process.env.ADMIN_PASSWORD?.trim();
  if (value) return value;
  return process.env.NODE_ENV === "production" ? DEFAULT_ADMIN_PASSWORD : undefined;
}

export function isAdminRequired(): boolean {
  return adminPassword() !== undefined;
}

export function checkAdminPassword(candidate: unknown): boolean {
  const expected = adminPassword();
  if (!expected) return true;
  if (typeof candidate !== "string" || candidate.length === 0) return false;
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const requireAdmin: RequestHandler<any> = (req, res, next) => {
  if (checkAdminPassword(req.header("x-admin-password"))) {
    next();
    return;
  }
  res.status(401).json({ error: "Әкімші ретінде кіріңіз" });
};
