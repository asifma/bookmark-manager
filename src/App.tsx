import { useState, useEffect, useMemo, useCallback } from "react";
import type { BookmarksData } from "./types";
import type { Theme, ViewMode } from "./types";
import SearchBar from "./SearchBar";
import CategoryGroup from "./CategoryGroup";
import CommandPalette from "./CommandPalette";

function applyTheme(theme: Theme) {
  const html = document.documentElement;
  html.setAttribute("data-theme", theme);
  // Keep .dark class for Tailwind dark variant compat
  html.classList.toggle("dark", theme !== "light");
}

export default function App() {
  const [data, setData] = useState<BookmarksData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("bm-theme") as Theme | null;
      if (saved && ["light", "dark", "cyberpunk", "sunset"].includes(saved)) return saved;
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "light";
  });
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("bm-view") as ViewMode) || "grid";
    }
    return "grid";
  });

  useEffect(() => {
    localStorage.setItem("bm-view", viewMode);
  }, [viewMode]);

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem("bm-theme", theme);
  }, [theme]);

  // Keyboard shortcuts: "/" to open command palette, Escape to close lightbox/palette
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        setCmdQuery("");
        setCmdOpen(true);
      }
      if (e.key === "Escape") {
        if (cmdOpen) setCmdOpen(false);
        else setLightbox(null);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [cmdOpen]);

  const handleScreenshotClick = useCallback((src: string, title: string) => {
    setLightbox({ src, title });
  }, []);

  useEffect(() => {
    // Try inline data first (for file:// standalone mode), then fetch
    if ((window as any).__BOOKMARKS_DATA__) {
      setData((window as any).__BOOKMARKS_DATA__);
      return;
    }
    fetch("./bookmarks.json")
      .then((r) => {
        if (!r.ok) throw new Error("bookmarks.json not found. Run `npm run sync` first.");
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  const allTags = useMemo(() => {
    if (!data) return [];
    const tagCounts = new Map<string, number>();
    let unavailableCount = 0;
    for (const b of data.bookmarks) {
      for (const tag of b.tags) {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      }
      if (b.fetchFailed || b.screenshotFailed) unavailableCount++;
    }
    const tags = [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag)
      .slice(0, 20);
    if (unavailableCount > 0) tags.push("unavailable");
    return tags;
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.toLowerCase();
    return data.bookmarks.filter((b) => {
      if (selectedTag === "unavailable") {
        if (!(b.fetchFailed || b.screenshotFailed)) return false;
      } else if (selectedTag && !b.tags.includes(selectedTag)) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.url.toLowerCase().includes(q) ||
        b.tags.some((t) => t.includes(q)) ||
        b.originalName.toLowerCase().includes(q)
      );
    });
  }, [data, query, selectedTag]);

  const grouped = useMemo(() => {
    const groups = new Map<string, typeof filtered>();
    for (const b of filtered) {
      const list = groups.get(b.category) || [];
      list.push(b);
      groups.set(b.category, list);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div
          className="rounded-xl p-8 text-center max-w-md border"
          style={{
            backgroundColor: "var(--color-card)",
            borderColor: "var(--color-border)",
          }}
        >
          <div className="text-4xl mb-4">📭</div>
          <h2 className="text-lg font-semibold mb-2">No bookmarks yet</h2>
          <p className="text-sm" style={{ color: "var(--color-muted)" }}>
            Run <code className="px-1.5 py-0.5 rounded text-xs" style={{ backgroundColor: "var(--color-tag-bg)" }}>npm run sync</code> to import your Chrome bookmarks.
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg" style={{ color: "var(--color-muted)" }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SearchBar
        query={query}
        onQueryChange={setQuery}
        selectedTag={selectedTag}
        allTags={allTags}
        onTagSelect={setSelectedTag}
        theme={theme}
        onThemeChange={setTheme}
        totalCount={data.bookmarks.length}
        filteredCount={filtered.length}
        onOpenCommandPalette={() => { setCmdQuery(""); setCmdOpen(true); }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      <main className="max-w-6xl mx-auto px-6 py-8">
        {grouped.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-4xl mb-4">🔍</div>
            <p style={{ color: "var(--color-muted)" }}>No bookmarks match your search.</p>
          </div>
        ) : (
          grouped.map(([category, bookmarks]) => (
            <CategoryGroup key={category} category={category} bookmarks={bookmarks} onScreenshotClick={handleScreenshotClick} viewMode={viewMode} />
          ))
        )}

        {data.lastSynced && (
          <footer className="text-center py-8 text-xs" style={{ color: "var(--color-muted)" }}>
            <div>Last synced: {new Date(data.lastSynced).toLocaleString()}
            <span className="ml-3 opacity-50">Press <kbd className="px-1.5 py-0.5 rounded border text-[10px]" style={{ borderColor: "var(--color-border)" }}>/</kbd> to search</span></div>
            <div className="mt-2 opacity-50">Developed by <a href="https://mithawala.com" target="_blank" rel="noopener noreferrer" className="hover:underline" style={{ color: "var(--color-accent)" }}>Asif Mithawala</a></div>
          </footer>
        )}
      </main>

      {/* Command Palette */}
      {cmdOpen && data && (
        <CommandPalette
          bookmarks={data.bookmarks}
          onClose={() => setCmdOpen(false)}
          query={cmdQuery}
          onQueryChange={setCmdQuery}
        />
      )}

      {/* Screenshot Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-8 cursor-pointer"
          style={{ backgroundColor: "rgba(0,0,0,0.8)" }}
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-w-5xl max-h-[90vh] w-full">
            <button
              onClick={() => setLightbox(null)}
              className="absolute -top-10 right-0 text-white text-2xl hover:opacity-80 cursor-pointer"
            >
              ✕
            </button>
            <p className="text-white text-sm mb-2 opacity-80">{lightbox.title}</p>
            <img
              src={lightbox.src}
              alt={lightbox.title}
              className="w-full h-auto max-h-[80vh] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
