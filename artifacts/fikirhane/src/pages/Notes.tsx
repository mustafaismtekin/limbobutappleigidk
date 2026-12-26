import { useMemo, useState } from "react";
import { usePublicContent } from "@/lib/usePublicContent";
import { NotebookPen, Plus, Search, Pencil, Trash2, X, Save, Pin } from "lucide-react";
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
  const { items: notes, isAdmin, loading, login, logout, saveItems, error } = usePublicContent<Note>("notes");
  const [query, setQuery] = useState("");
  const [password, setPassword] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");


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

  const startEdit = (note: Note) => {
    setEditingId(note.id);
    setTitle(note.title);
    setBody(note.body);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTitle("");
    setBody("");
  };

  const saveNote = () => {
    if (!title.trim() && !body.trim()) return;
    const now = Date.now();
    if (editingId === "new") {
      void saveItems([{
        id: `note-${now}-${Math.random().toString(36).slice(2, 8)}`,
        title: title.trim() || "Untitled note",
        body: body.trim(),
        pinned: false,
        createdAt: now,
        updatedAt: now,
      }, ...notes]);
    } else if (editingId) {
      void saveItems(notes.map((note) => note.id === editingId
        ? { ...note, title: title.trim() || "Untitled note", body: body.trim(), updatedAt: now }
        : note));
    }
    cancelEdit();
  };

  const deleteNote = (id: string) => {
    if (window.confirm("Delete this note? This cannot be undone.")) {
      void saveItems(notes.filter((note) => note.id !== id));
      if (editingId === id) cancelEdit();
    }
  };

  const togglePin = (id: string) => {
    void saveItems(notes.map((note) => note.id === id
      ? { ...note, pinned: !note.pinned, updatedAt: Date.now() }
      : note));
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-12 md:py-16">
      <div className="mb-10 flex flex-col gap-6 border-b-4 border-foreground pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-3 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-primary">
            <NotebookPen className="h-4 w-4" /> Public notebook
          </p>
          <h1 className="text-5xl font-black tracking-tight md:text-7xl">Notes<span className="text-primary">.</span></h1>
          <p className="mt-4 max-w-xl font-mono text-sm text-muted-foreground">
            Catch ideas before they disappear. Draft thoughts, questions, decisions, and things to explore.
          </p>
        </div>
        {isAdmin ? <div className="flex gap-2 self-start"><Button onClick={startNew} className="gap-2"><Plus className="h-4 w-4" /> New note</Button><Button variant="outline" onClick={logout}>Log out</Button></div> : <form className="flex gap-2 self-start" onSubmit={async (event) => { event.preventDefault(); const ok = await login(password); if (ok) setPassword(""); }}><Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Admin password" aria-label="Admin password" /><Button type="submit">Admin login</Button></form>}
      </div>

      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <div className="mb-8 max-w-xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your notes..." className="pl-11" />
        </div>
      </div>

      {editingId && (
        <Card className="mb-10">
          <CardContent className="space-y-4 p-5 md:p-7">
            <div className="flex items-center justify-between gap-4">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
                {editingId === "new" ? "New note" : "Edit note"}
              </p>
              <Button variant="ghost" size="icon" onClick={cancelEdit} aria-label="Close editor"><X className="h-5 w-5" /></Button>
            </div>
            <Input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give this note a title..." className="text-lg font-bold" />
            <Textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="What's on your mind? Write freely..." className="min-h-48 resize-y font-mono leading-relaxed" />
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="outline" onClick={cancelEdit}>Cancel</Button>
              <Button onClick={saveNote} disabled={!title.trim() && !body.trim()} className="gap-2"><Save className="h-4 w-4" /> Save note</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? <p className="py-12 text-center font-mono text-sm text-muted-foreground">Loading notes…</p> : visibleNotes.length === 0 ? (
        <div className="border-2 border-dashed border-foreground/40 px-6 py-20 text-center">
          <NotebookPen className="mx-auto mb-5 h-10 w-10 text-primary" />
          <h2 className="text-2xl font-black uppercase">{query ? "No matching notes" : "A blank page"}</h2>
          <p className="mx-auto mt-3 max-w-md font-mono text-sm text-muted-foreground">
            {query ? "Try a different search." : "Start with a rough thought. It doesn't need to be perfect or fully formed."}
          </p>
          {!query && isAdmin && <Button onClick={startNew} className="mt-6 gap-2"><Plus className="h-4 w-4" /> Write your first note</Button>}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleNotes.map((note) => (
            <Card key={note.id} className="flex min-h-56 flex-col">
              <CardContent className="flex flex-1 flex-col p-5">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <h2 className="break-words text-xl font-black normal-case tracking-tight">{note.title}</h2>
                  {isAdmin && <button onClick={() => togglePin(note.id)} className={note.pinned ? "text-primary" : "text-muted-foreground hover:text-primary"} aria-label={note.pinned ? "Unpin note" : "Pin note"}>
                    <Pin className="h-4 w-4" />
                  </button>}
                </div>
                <p className="mb-6 flex-1 whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-muted-foreground">{note.body}</p>
                <div className="flex items-center justify-between gap-3 border-t border-foreground/20 pt-4">
                  <span className="font-mono text-[10px] text-muted-foreground">{formatDate(note.updatedAt)}</span>
                  {isAdmin && <div className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={() => startEdit(note)} aria-label="Edit note"><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => deleteNote(note.id)} aria-label="Delete note"><Trash2 className="h-4 w-4" /></Button>
                  </div>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <p className="mt-10 text-center font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        Public notes · shared across devices
      </p>
    </div>
  );
}
