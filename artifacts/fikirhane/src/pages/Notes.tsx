import { useEffect, useMemo, useRef, useState } from "react";
import { usePublicContent } from "@/lib/usePublicContent";
import { Plus, Search, X, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

type Note = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
};

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
}

export default function Notes() {
  const { items: notes, loading, addItem, deleteItem, error } = usePublicContent<Note>("notes");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [notice, setNotice] = useState(false);
  const [tapProgress, setTapProgress] = useState<{ id: string; count: number } | null>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapTarget = useRef<string | null>(null);
  const tapCount = useRef(0);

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



  const visibleNotes = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return [...notes]
      .filter((note) => !normalized || `${note.title} ${note.body}`.toLowerCase().includes(normalized))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, query]);

  const startNew = () => {
    setEditingId("new");
    setTitle("");
    setBody("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTitle("");
    setBody("");
  };

  const handleNoteTap = async (id: string) => {\n    if (tapTarget.current !== id) { tapTarget.current = id; tapCount.current = 0; }\n    tapCount.current += 1;\n    const count = tapCount.current;\n    setTapProgress({ id, count });\n    if (tapTimer.current) clearTimeout(tapTimer.current);\n    if (count >= 10) {\n      if (tapTimer.current) clearTimeout(tapTimer.current);\n      tapTimer.current = null;\n      tapTarget.current = null;\n      tapCount.current = 0;\n      setTapProgress(null);\n      await deleteItem(id);\n      return;\n    }\n    tapTimer.current = setTimeout(() => {\n      tapTarget.current = null;\n      tapCount.current = 0;\n      setTapProgress(null);\n      tapTimer.current = null;\n    }, 1000);\n  };\n\n  const saveNote = async () => {
    if (!title.trim() && !body.trim()) return;
    const ok = await addItem({
      title: title.trim() || "Untitled note",
      body: body.trim(),
      pinned: false,
    } as Omit<Note, "id" | "createdAt" | "updatedAt">);
    if (ok) { cancelEdit(); setNotice(true); }
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-12 md:py-16">
      <div className="mb-10 border-b-4 border-foreground pb-8"><h1 className="text-5xl font-normal tracking-tight md:text-7xl" style={{ fontFamily: "Georgia, serif", color: "#a33b32", textTransform: "none" }}>Notes</h1></div>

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
            <div className="flex items-center justify-between gap-4"><Button variant="ghost" size="icon" onClick={cancelEdit} aria-label="Close editor"><X className="h-5 w-5" /></Button>
            </div>
            <Input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="" className="text-lg font-bold" />
            <Textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="" className="min-h-48 resize-y font-mono leading-relaxed" />
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="outline" onClick={cancelEdit}>Cancel</Button>
              <Button onClick={saveNote} disabled={!title.trim() && !body.trim()} className="gap-2"><Save className="h-4 w-4" /> Save note</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? <p className="py-12 text-center font-mono text-sm text-muted-foreground">Loading notes…</p> : visibleNotes.length === 0 ? null : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleNotes.map((note) => (
            <Card key={note.id} onClick={() => void handleNoteTap(note.id)} className="flex min-h-56 cursor-pointer flex-col select-none" role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); void handleNoteTap(note.id); } }}>
              <CardContent className="flex flex-1 flex-col p-5">
                <h2 className="mb-4 break-words text-xl font-black normal-case tracking-tight">{note.title}</h2>\n                {tapProgress?.id === note.id && <span className="mb-3 font-mono text-xs font-bold text-[#a33b32]">{tapProgress.count}/10</span>}
                <p className="mb-6 flex-1 whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-muted-foreground">{note.body}</p>
                <div className="flex items-center justify-between gap-3 border-t border-foreground/20 pt-4">
                  <span className="font-mono text-[10px] text-muted-foreground">{formatDate(note.updatedAt)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {notice && <div role="status" className="fixed right-5 top-5 z-50 rounded-full bg-red-600 px-4 py-2 font-mono text-xs font-bold text-white shadow-lg">NEW NOTE</div>}
      {showAdd && !editingId && <Button onClick={startNew} size="icon" aria-label="Add note" className="fixed bottom-6 left-6 z-40 h-14 w-14 rounded-full bg-[#a33b32] text-white shadow-xl hover:bg-[#862e27]"><Plus className="h-6 w-6" /></Button>}
    </div>
  );
}
