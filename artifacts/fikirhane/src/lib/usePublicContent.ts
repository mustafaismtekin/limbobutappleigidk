import { useCallback, useEffect, useState } from "react";
type ContentKind = "notes" | "updates";
type ContentResponse = { notes: unknown[]; updates: unknown[] };
export function usePublicContent<T>(kind: ContentKind) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/content", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load public content.");
      const data = await response.json() as ContentResponse;
      setItems((Array.isArray(data[kind]) ? data[kind] : []) as T[]);
      setError("");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load content."); }
    finally { setLoading(false); }
  }, [kind]);
  useEffect(() => { void refresh(); }, [refresh]);
  const addItem = useCallback(async (item: Omit<T, "id" | "createdAt" | "updatedAt">) => {
    setError("");
    try {
      const response = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add", type: kind, item }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not publish your entry.");
      setItems((current) => [data.item as T, ...current]);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish your entry.");
      return false;
    }
  }, [kind]);
  const deleteItem = useCallback(async (id: string) => {
    setError("");
    try {
      const response = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", type: kind, id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete the note.");
      setItems((current) => current.filter((item) => (item as { id: string }).id !== id));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the note.");
      return false;
    }
  }, [kind]);
  return { items, loading, addItem, deleteItem, error, refresh };
}
