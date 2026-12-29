import { Link, useLocation } from "wouter";
import { Button } from "./ui/button";
import { Megaphone, NotebookPen, Radio } from "lucide-react";

export function Navbar() {
  const [location] = useLocation();

  const linkClass = (path: string) =>
    `hover:text-primary transition-colors ${location === path ? "text-primary" : ""}`;

  return (
    <nav className="sticky top-0 z-50 w-full border-b-2 border-foreground bg-background">
      <div className="container mx-auto min-h-16 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold uppercase tracking-tighter">
          <span>consumerthing</span>
        </Link>

        <div className="flex flex-wrap items-center gap-4 md:gap-6 font-mono text-xs md:text-sm font-bold uppercase">
          <Link href="/brands" className={linkClass("/brands")}>Brands</Link>
          <Link
            href="/notes"
            className={`inline-flex items-center gap-1.5 rounded-md border border-[#a33b32] bg-black px-3 py-2 text-white transition-colors hover:bg-[#a33b32] ${location === "/notes" ? "ring-2 ring-[#a33b32] ring-offset-2 ring-offset-background" : ""}`}
          >
            <NotebookPen className="h-4 w-4 text-[#d66a60]" /> Notes
          </Link>
          <Link
            href="/updates"
            className={`inline-flex items-center gap-1.5 rounded-md border border-[#28665b] bg-black px-3 py-2 text-white transition-colors hover:bg-[#28665b] ${location === "/updates" ? "ring-2 ring-[#28665b] ring-offset-2 ring-offset-background" : ""}`}
          >
            <Radio className="h-4 w-4 text-[#66aa9d]" /> Updates
          </Link>
          <Link href="/submit" className="hidden sm:block">
            <Button size="sm" className="gap-2 bg-foreground text-background hover:bg-foreground">
              <Megaphone className="h-4 w-4" />
              Pitch Idea
            </Button>
          </Link>
        </div>
      </div>
    </nav>
  );
}
