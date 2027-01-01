import { list, put } from "@vercel/blob";

type Content = { notes: any[]; updates: any[] };
declare const fetch: (url: string, init?: { cache?: string }) => Promise<{ ok: boolean; json(): Promise<unknown> }>;
declare const console: { error(...values: unknown[]): void };
const DATA_PATH = "wise-owl/content.json";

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
  await put(DATA_PATH, JSON.stringify(content), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json; charset=utf-8",
  });
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  try {
    if (req.method === "GET") return res.status(200).json(await readContent());
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    if ((body.type !== "notes" && body.type !== "updates") || (body.action !== "add" && body.action !== "delete")) {
      return res.status(400).json({ error: "Invalid request." });
    }
    const kind = body.type as "notes" | "updates";
    if (body.action === "delete") {
      if (typeof body.id !== "string" || !body.id) return res.status(400).json({ error: "A note ID is required." });
      const current = await readContent();
      const exists = current[kind].some((entry: any) => entry.id === body.id);
      if (!exists) return res.status(404).json({ error: "Note not found." });
      await saveContent({ ...current, [kind]: current[kind].filter((entry: any) => entry.id !== body.id) });
      return res.status(200).json({ deleted: true });
    }
    const item = body.item;
    if (!item || typeof item !== "object" || typeof item.title !== "string" || typeof item.body !== "string") {
      return res.status(400).json({ error: "A title and text are required." });
    }
    const title = item.title.trim();
    const text = item.body.trim();
    if (!title || !text || title.length > 160 || text.length > 10000) {
      return res.status(400).json({ error: "Title or text is empty or too long." });
    }

    const current = await readContent();
    const now = Date.now();
    const entry = {
      id: `${body.type}-${now}-${Math.random().toString(36).slice(2, 9)}`,
      title,
      body: text,
      createdAt: now,
      updatedAt: now,
      ...(kind === "notes" ? { pinned: false } : {}),
    };
    await saveContent({ ...current, [kind]: [entry, ...current[kind]] });
    return res.status(201).json({ item: entry });
  } catch (error) {
    console.error("Content API error:", error);
    return res.status(500).json({ error: "Could not process content request." });
  }
}
