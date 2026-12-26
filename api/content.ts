import { createHmac, timingSafeEqual } from "node:crypto";
import { list, put } from "@vercel/blob";

type Content = { notes: unknown[]; updates: unknown[] };
const DATA_PATH = "wise-owl/content.json";
const COOKIE = "wise_owl_admin";
const MAX_AGE = 60 * 60 * 24 * 7;
function secret() { return process.env.CONTENT_ADMIN_PASSWORD || ""; }
function signature(expiry: string) { return createHmac("sha256", secret()).update(expiry).digest("hex"); }
function isAdmin(req: any) {
  const raw = String(req.headers.cookie || "").split(";").map((v: string) => v.trim()).find((v: string) => v.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!raw || !secret()) return false;
  const [expiry, supplied] = raw.split(".");
  if (!expiry || !supplied || Number(expiry) <= Math.floor(Date.now() / 1000)) return false;
  const a = Buffer.from(supplied), b = Buffer.from(signature(expiry));
  return a.length === b.length && timingSafeEqual(a, b);
}
function setCookie(res: any, value: string, maxAge: number) {
  res.setHeader("Set-Cookie", `${COOKIE}=${value}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`);
}
async function readContent(): Promise<Content> {
  const { blobs } = await list({ prefix: DATA_PATH, limit: 10 });
  const blob = blobs.find((item: any) => item.pathname === DATA_PATH);
  if (!blob) return { notes: [], updates: [] };
  const response = await fetch(blob.url, { cache: "no-store" });
  if (!response.ok) throw new Error("Could not read shared content");
  const data = await response.json() as Partial<Content>;
  return { notes: Array.isArray(data.notes) ? data.notes : [], updates: Array.isArray(data.updates) ? data.updates : [] };
}
async function saveContent(content: Content) {
  await put(DATA_PATH, JSON.stringify(content), { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json; charset=utf-8" });
}
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  try {
    if (req.method === "GET") return res.status(200).json({ ...(await readContent()), isAdmin: isAdmin(req) });
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    if (body.action === "login") {
      const configured = secret();
      if (!configured) return res.status(503).json({ error: "Admin password is not configured yet." });
      const supplied = Buffer.from(String(body.password || "")), expected = Buffer.from(configured);
      if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return res.status(401).json({ error: "Incorrect password." });
      const expiry = String(Math.floor(Date.now() / 1000) + MAX_AGE);
      setCookie(res, expiry + "." + signature(expiry), MAX_AGE);
      return res.status(200).json({ ok: true });
    }
    if (body.action === "logout") { setCookie(res, "", 0); return res.status(200).json({ ok: true }); }
    if (body.action === "save") {
      if (!isAdmin(req)) return res.status(401).json({ error: "Admin login required." });
      if (body.type !== "notes" && body.type !== "updates") return res.status(400).json({ error: "Invalid content type." });
      if (!Array.isArray(body.items)) return res.status(400).json({ error: "Invalid items." });
      const current = await readContent();
      await saveContent({ ...current, [body.type]: body.items } as Content);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: "Invalid action." });
  } catch (error) {
    console.error("Content API error:", error);
    return res.status(500).json({ error: "Could not process content request." });
  }
}
