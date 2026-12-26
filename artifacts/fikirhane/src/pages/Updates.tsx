import { useMemo, useState } from "react";
import { usePublicContent } from "@/lib/usePublicContent";
import { Radio, Plus, Pencil, Trash2, X, Search, CalendarDays } from "lucide-react";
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
  const { items: updates, isAdmin, loading, login, logout, saveItems, error } = usePublicContent<UpdateEntry>("updates");
  const [query, setQuery] = useState("");
  const [password, setPassword] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");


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

  const startEdit = (entry: UpdateEntry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setBody(entry.body);
  };

  const closeEditor = () => {
    setEditingId(null);
    setTitle("");
    setBody("");
  };

  const saveUpdate = () => {
    if (!title.trim() || !body.trim()) return;
    const now = Date.now();

    if (editingId === "new") {
      void saveItems([{
        id: `update-${now}-${Math.random().toString(36).slice(2, 8)}`,
        title: title.trim(),
        body: body.trim(),
        createdAt: now,
        updatedAt: now,
      }, ...updates]);
    } else if (editingId) {
      void saveItems(updates.map((entry) => entry.id === editingId
        ? { ...entry, title: title.trim(), body: body.trim(), updatedAt: now }
        : entry));
    }

    closeEditor();
  };

  const deleteUpdate = (id: string) => {
    if (window.confirm("Delete this update? This cannot be undone.")) {
      void saveItems(updates.filter((entry) => entry.id !== id));
      if (editingId === id) closeEditor();
    }
  };

  return (
    <div className="container mx-auto max-w-5xl px-4 py-12 md:py-16">
      <div className="mb-10 flex flex-col gap-6 border-b-4 border-foreground pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-3 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-primary">
            <Radio className="h-4 w-4" /> Project journal
          </p>
          <h1 className="text-5xl font-black tracking-tight md:text-7xl">Updates<span className="text-primary">.</span></h1>
          <p className="mt-4 max-w-xl font-mono text-sm text-muted-foreground">
            Keep a running record of what you are building, learning, deciding, and changing.
          </p>
        </div>
        {isAdmin ? <div className="flex gap-2 self-start"><Button onClick={startNew} className="gap-2"><Plus className="h-4 w-4" /> Write an update</Button><Button variant="outline" onClick={logout}>Log out</Button></div> : <form className="flex gap-2 self-start" onSubmit={async (event) => { event.preventDefault(); const ok = await login(password); if (ok) setPassword(""); }}><Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Admin password" aria-label="Admin password" /><Button type="submit">Admin login</Button></form>}
      </div>

      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <div className="mb-8 max-w-xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search updates..." className="pl-11" />
        </div>
      </div>

      {editingId && (
        <Card className="mb-10">
          <CardContent className="space-y-4 p-5 md:p-7">
            <div className="flex items-center justify-between gap-4">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
                {editingId === "new" ? "New update" : "Edit update"}
              </p>
              <Button variant="ghost" size="icon" onClick={closeEditor} aria-label="Close editor">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <Input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What changed? Give it a title..." className="text-lg font-bold" />
            <Textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="Share progress, decisions, experiments, questions, or next steps..." className="min-h-40" />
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
            {query ? "Try another search term." : "Write your first update to keep track of progress, ideas, decisions, and lessons."}
          </p>
          {!query && isAdmin && <Button onClick={startNew} className="mt-6 gap-2"><Plus className="h-4 w-4" /> Write your first update</Button>}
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
                  {isAdmin && <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => startEdit(entry)} aria-label="Edit update">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteUpdate(entry.id)} aria-label="Delete update">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>}
                </div>
                <p className="whitespace-pre-wrap text-sm leading-7 text-foreground/80">{entry.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <p className="mt-10 border-t border-foreground/20 pt-4 font-mono text-xs text-muted-foreground">
        Public project log · shared across devices
      </p>
    </div>
  );
}
