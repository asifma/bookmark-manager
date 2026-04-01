import { useEffect, useRef, useState } from "react";
import type { Bookmark } from "./types";

interface CommandPaletteProps {
  bookmarks: Bookmark[];
  onClose: () => void;
  query: string;
  onQueryChange: (q: string) => void;
}

export default function CommandPalette({
  bookmarks,
  onClose,
  query,
  onQueryChange,
}: CommandPaletteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const q = query.toLowerCase();
  const results = q
    ? bookmarks
        .filter(
          (b) =>
            b.title.toLowerCase().includes(q) ||
            b.description.toLowerCase().includes(q) ||
            b.url.toLowerCase().includes(q) ||
            b.tags.some((t) => t.includes(q)) ||
            b.originalName.toLowerCase().includes(q)
        )
        .slice(0, 8)
    : [];

  // Reset active index when results change
  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const active = listRef.current.children[activeIndex] as HTMLElement | undefined;
      active?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
    } else if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      window.open(results[activeIndex].url, "_blank", "noopener,noreferrer");
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4 cmd-backdrop"
      style={{ backgroundColor: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden cmd-panel"
        style={{
          backgroundColor: "var(--color-card)",
          borderColor: "var(--color-border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search bookmarks..."
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent outline-none text-base"
            style={{ color: "var(--color-text)" }}
          />
          <kbd
            className="px-2 py-0.5 rounded text-[11px] font-medium border"
            style={{
              borderColor: "var(--color-border)",
              color: "var(--color-muted)",
            }}
          >
            ESC
          </kbd>
        </div>

        {/* Results */}
        {q && (
          <div className="max-h-[50vh] overflow-y-auto">
            {results.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm" style={{ color: "var(--color-muted)" }}>
                No bookmarks found for "{query}"
              </div>
            ) : (
              <ul className="py-2" ref={listRef}>
                {results.map((b, i) => {
                  const domain = new URL(b.url).hostname;
                  return (
                    <li key={b.id}>
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center gap-3 px-5 py-3 transition-colors no-underline ${i === activeIndex ? "cmd-item-active" : ""}`}
                        style={{ color: "var(--color-text)" }}
                        onMouseEnter={() => setActiveIndex(i)}
                      >
                        <img
                          src={b.favicon}
                          alt=""
                          className="w-6 h-6 rounded flex-shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = "none";
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">{b.title}</div>
                          <div className="text-xs truncate" style={{ color: "var(--color-muted)" }}>
                            {domain}
                            <span className="mx-1.5 opacity-40">·</span>
                            {b.category}
                          </div>
                        </div>
                        <span className="text-xs flex-shrink-0" style={{ color: "var(--color-muted)" }}>↗</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* Hint footer */}
        {!q && (
          <div className="px-5 py-6 text-center text-sm" style={{ color: "var(--color-muted)" }}>
            Start typing to search across all bookmarks
          </div>
        )}

        {/* Keyboard hints */}
        {q && results.length > 0 && (
          <div
            className="flex items-center justify-center gap-4 px-5 py-2.5 border-t text-[11px]"
            style={{ borderColor: "var(--color-border)", color: "var(--color-muted)" }}
          >
            <span><kbd className="px-1 py-0.5 rounded border text-[10px]" style={{ borderColor: "var(--color-border)" }}>↑↓</kbd> navigate</span>
            <span><kbd className="px-1 py-0.5 rounded border text-[10px]" style={{ borderColor: "var(--color-border)" }}>↵</kbd> open</span>
            <span><kbd className="px-1 py-0.5 rounded border text-[10px]" style={{ borderColor: "var(--color-border)" }}>esc</kbd> close</span>
          </div>
        )}
      </div>
    </div>
  );
}
