import { useCallback, useEffect, useState } from "react";
type ContentKind = "notes" | "updates";
type ContentResponse = { notes: unknown[]; updates: unknown[]; isAdmin: boolean };
export function usePublicContent<T>(kind: ContentKind) {
  const [items, setItems] = useState<T[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/content", { credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error("Could not load public content.");
      const data = await response.json() as ContentResponse;
      setItems((Array.isArray(data[kind]) ? data[kind] : []) as T[]);
      setIsAdmin(Boolean(data.isAdmin)); setError("");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load content."); }
    finally { setLoading(false); }
  }, [kind]);
  useEffect(() => { void refresh(); }, [refresh]);
  const login = useCallback(async (password: string) => {
    setError("");
    try {
      const response = await fetch("/api/content", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "login", password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Login failed.");
      setIsAdmin(true); return true;
    } catch (err) { setError(err instanceof Error ? err.message : "Login failed."); return false; }
  }, []);
  const logout = useCallback(async () => {
    await fetch("/api/content", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
    setIsAdmin(false);
  }, []);
  const saveItems = useCallback(async (next: T[]) => {
    setError("");
    try {
      const response = await fetch("/api/content", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "save", type: kind, items: next }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save changes.");
      setItems(next);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save changes."); await refresh(); }
  }, [kind, refresh]);
  return { items, isAdmin, loading, login, logout, saveItems, error };
}
