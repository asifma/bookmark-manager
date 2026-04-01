import { useState, useRef, useEffect } from "react";
import type { Theme, ViewMode } from "./types";
import { THEMES } from "./types";

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  selectedTag: string | null;
  allTags: string[];
  onTagSelect: (tag: string | null) => void;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  totalCount: number;
  filteredCount: number;
  onOpenCommandPalette: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export default function SearchBar({
  query,
  onQueryChange,
  selectedTag,
  allTags,
  onTagSelect,
  theme,
  onThemeChange,
  totalCount,
  filteredCount,
  onOpenCommandPalette,
  viewMode,
  onViewModeChange,
}: SearchBarProps) {
  const [themeOpen, setThemeOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setThemeOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const currentTheme = THEMES.find((t) => t.value === theme)!;

  return (
    <header
      className="sticky top-0 z-10 backdrop-blur-md border-b px-6 py-4"
      style={{
        backgroundColor: "var(--color-header-bg)",
        borderColor: "var(--color-border)",
      }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Top row: branding + actions */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div
              className="logo-icon w-9 h-9 rounded-xl flex items-center justify-center text-lg font-bold shadow-sm"
              style={{ backgroundColor: "var(--color-accent)", color: "#fff" }}
            >
              ⚡
            </div>
            <div>
              <h1 className="logo-text text-lg font-extrabold tracking-tight leading-tight" style={{ color: "var(--color-text)" }}>
                Bookmark<span style={{ color: "var(--color-accent)" }}>s</span> Manager
              </h1>
              <p className="text-[11px] leading-tight" style={{ color: "var(--color-muted)" }}>
                {filteredCount === totalCount
                  ? `${totalCount} saved`
                  : `${filteredCount} of ${totalCount}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View mode toggle */}
            <div
              className="flex rounded-lg border overflow-hidden"
              style={{ borderColor: "var(--color-border)" }}
            >
              <button
                onClick={() => onViewModeChange("grid")}
                className="px-2.5 py-2 transition-colors cursor-pointer"
                style={{
                  backgroundColor: viewMode === "grid" ? "var(--color-accent)" : "var(--color-card)",
                  color: viewMode === "grid" ? "#fff" : "var(--color-muted)",
                }}
                title="Grid view"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
                </svg>
              </button>
              <button
                onClick={() => onViewModeChange("list")}
                className="px-2.5 py-2 transition-colors cursor-pointer"
                style={{
                  backgroundColor: viewMode === "list" ? "var(--color-accent)" : "var(--color-card)",
                  color: viewMode === "list" ? "#fff" : "var(--color-muted)",
                }}
                title="List view"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" />
                  <line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" />
                  <line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
                </svg>
              </button>
            </div>

            {/* Search trigger */}
            <button
              onClick={onOpenCommandPalette}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors cursor-pointer"
              style={{
                backgroundColor: "var(--color-card)",
                borderColor: "var(--color-border)",
                color: "var(--color-muted)",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <span className="hidden sm:inline">Search</span>
              <kbd
                className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-medium border"
                style={{ borderColor: "var(--color-border)" }}
              >
                /
              </kbd>
            </button>

            {/* Theme dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setThemeOpen(!themeOpen)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm transition-colors cursor-pointer"
                style={{
                  backgroundColor: "var(--color-card)",
                  borderColor: "var(--color-border)",
                  color: "var(--color-text)",
                }}
              >
                <span>{currentTheme.icon}</span>
                <span className="hidden sm:inline">{currentTheme.label}</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: themeOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {themeOpen && (
                <div
                  className="absolute right-0 mt-2 w-40 rounded-xl border shadow-lg overflow-hidden z-20"
                  style={{
                    backgroundColor: "var(--color-card)",
                    borderColor: "var(--color-border)",
                  }}
                >
                  {THEMES.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => {
                        onThemeChange(t.value);
                        setThemeOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left transition-colors cursor-pointer"
                      style={{
                        backgroundColor: theme === t.value ? "var(--color-tag-bg)" : "transparent",
                        color: "var(--color-text)",
                      }}
                      onMouseEnter={(e) => {
                        if (theme !== t.value) e.currentTarget.style.backgroundColor = "var(--color-tag-bg)";
                      }}
                      onMouseLeave={(e) => {
                        if (theme !== t.value) e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      <span>{t.icon}</span>
                      <span>{t.label}</span>
                      {theme === t.value && (
                        <svg className="ml-auto" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Inline search + tag filters */}
        <div className="flex gap-3 items-center flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <span className="absolute left-3 top-1/2 -translate-y-1/2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Filter bookmarks..."
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border outline-none transition-colors text-sm"
              style={{
                backgroundColor: "var(--color-card)",
                borderColor: "var(--color-border)",
                color: "var(--color-text)",
              }}
            />
          </div>

          {allTags.length > 0 && (
            <div className="flex gap-1.5 flex-wrap">
              <button
                onClick={() => onTagSelect(null)}
                className="px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: selectedTag === null ? "var(--color-accent)" : "var(--color-tag-bg)",
                  color: selectedTag === null ? "#fff" : "var(--color-tag-text)",
                }}
              >
                All
              </button>
              {allTags.map((tag) => {
                const isUnavailable = tag === "unavailable";
                const isActive = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    onClick={() => onTagSelect(isActive ? null : tag)}
                    className="px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isActive
                        ? (isUnavailable ? "#ef4444" : "var(--color-accent)")
                        : (isUnavailable ? "rgba(239,68,68,0.15)" : "var(--color-tag-bg)"),
                      color: isActive
                        ? "#fff"
                        : (isUnavailable ? "#ef4444" : "var(--color-tag-text)"),
                    }}
                  >
                    {isUnavailable ? "Unavailable" : `#${tag}`}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
