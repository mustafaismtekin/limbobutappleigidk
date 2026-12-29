import { useEffect, useMemo, useState } from "react";
import { usePublicContent } from "@/lib/usePublicContent";
import { Radio, Plus, X, Search, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

type UpdateEntry = {
  id: string;
  title: string;
  body: string;
  createdAt: number;
  updatedAt: number;
};

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(timestamp);
}

export default function Updates() {
  const { items: updates, loading, addItem, error } = usePublicContent<UpdateEntry>("updates");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [notice, setNotice] = useState(false);

  useEffect(() => {
    const checkBottom = () => setShowAdd(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24);
    window.addEventListener("scroll", checkBottom, { passive: true });
    checkBottom();
    return () => window.removeEventListener("scroll", checkBottom);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(false), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);



  const visibleUpdates = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return [...updates]
      .filter((entry) => !normalized || `${entry.title} ${entry.body}`.toLowerCase().includes(normalized))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [updates, query]);

  const startNew = () => {
    setEditingId("new");
    setTitle("");
    setBody("");
  };

  const closeEditor = () => {
    setEditingId(null);
    setTitle("");
    setBody("");
  };

  const saveUpdate = async () => {
    if (!title.trim() || !body.trim()) return;
    const ok = await addItem({ title: title.trim(), body: body.trim() } as Omit<UpdateEntry, "id" | "createdAt" | "updatedAt">);
    if (ok) { closeEditor(); setNotice(true); }
  };

  return (
    <div className="container mx-auto max-w-5xl px-4 py-12 md:py-16">
      <div className="mb-10 border-b-4 border-foreground pb-8"><h1 className="text-5xl font-normal tracking-tight md:text-7xl" style={{ fontFamily: "Georgia, serif", color: "#28665b", textTransform: "none" }}>Updates</h1></div>

      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <div className="mb-8 max-w-xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="" className="pl-11" />
        </div>
      </div>

      {editingId && (
        <Card className="mb-10">
          <CardContent className="space-y-4 p-5 md:p-7">
            <div className="flex items-center justify-between gap-4">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
                
              </p>
              <Button variant="ghost" size="icon" onClick={closeEditor} aria-label="Close editor">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <Input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="" className="text-lg font-bold" />
            <Textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="" className="min-h-40" />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={closeEditor}>Cancel</Button>
              <Button onClick={saveUpdate} disabled={!title.trim() || !body.trim()} className="gap-2">
                <Plus className="h-4 w-4" /> Save update
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? <p className="py-12 text-center font-mono text-sm text-muted-foreground">Loading updates…</p> : visibleUpdates.length === 0 ? (
        <div className="border-2 border-dashed border-foreground/30 px-6 py-16 text-center">
          <CalendarDays className="mx-auto mb-4 h-8 w-8 text-muted-foreground" />
          <h2 className="text-2xl font-black">{query ? "No matching updates" : "Your project story starts here."}</h2>
          <p className="mx-auto mt-2 max-w-md font-mono text-sm text-muted-foreground">
            {query ? "Try another search term." : ""}
          </p>
          {!query && <Button onClick={startNew} className="mt-6 gap-2"><Plus className="h-4 w-4" /> </Button>}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleUpdates.map((entry) => (
            <Card key={entry.id}>
              <CardContent className="p-5 md:p-7">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                      {formatDate(entry.createdAt)}
                      {entry.updatedAt !== entry.createdAt && " · Edited"}
                    </p>
                    <h2 className="text-2xl font-black tracking-tight">{entry.title}</h2>
                  </div>

                </div>
                <p className="whitespace-pre-wrap text-sm leading-7 text-foreground/80">{entry.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {notice && <div role="status" className="fixed right-5 top-5 z-50 rounded-full bg-red-600 px-4 py-2 font-mono text-xs font-bold text-white shadow-lg">NEW UPDATE</div>}
      {showAdd && !editingId && <Button onClick={startNew} size="icon" aria-label="Add update" className="fixed bottom-6 left-6 z-40 h-14 w-14 rounded-full bg-[#28665b] text-white shadow-xl hover:bg-[#205247]"><Plus className="h-6 w-6" /></Button>}
    </div>
  );
}
