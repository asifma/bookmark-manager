import { useState } from "react";
import type { Bookmark, ViewMode } from "./types";
import BookmarkCard from "./BookmarkCard";
import BookmarkListItem from "./BookmarkListItem";

interface CategoryGroupProps {
  category: string;
  bookmarks: Bookmark[];
  onScreenshotClick: (src: string, title: string) => void;
  viewMode: ViewMode;
}

export default function CategoryGroup({ category, bookmarks, onScreenshotClick, viewMode }: CategoryGroupProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section className="mb-8">
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center gap-2 mb-4 group cursor-pointer"
      >
        <span className="text-lg transition-transform" style={{ display: "inline-block", transform: collapsed ? "rotate(-90deg)" : "rotate(0)" }}>
          ▼
        </span>
        <h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>
          {category}
        </h2>
        <span
          className="text-sm font-normal"
          style={{ color: "var(--color-muted)" }}
        >
          ({bookmarks.length})
        </span>
      </button>

      {!collapsed && viewMode === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {bookmarks.map((bookmark, i) => (
            <BookmarkCard key={bookmark.id} bookmark={bookmark} onScreenshotClick={onScreenshotClick} index={i} />
          ))}
        </div>
      )}

      {!collapsed && viewMode === "list" && (
        <div
          className="rounded-xl border overflow-hidden"
          style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
        >
          {bookmarks.map((bookmark, i) => (
            <BookmarkListItem key={bookmark.id} bookmark={bookmark} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}
