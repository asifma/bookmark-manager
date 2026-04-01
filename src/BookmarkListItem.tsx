import { useState } from "react";
import type { Bookmark } from "./types";

interface BookmarkListItemProps {
  bookmark: Bookmark;
  index?: number;
}

export default function BookmarkListItem({ bookmark, index = 0 }: BookmarkListItemProps) {
  const [copied, setCopied] = useState(false);
  const domain = new URL(bookmark.url).hostname;
  const isFailed = bookmark.fetchFailed || bookmark.screenshotFailed;

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(bookmark.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className={`list-row flex items-center gap-3 px-4 py-3 border-b card-enter ${isFailed ? "opacity-50" : ""}`}
      style={{
        borderColor: "var(--color-border)",
        animationDelay: `${index * 30}ms`,
      }}
    >
      <img
        src={bookmark.favicon}
        alt=""
        className="w-5 h-5 rounded flex-shrink-0"
        loading="lazy"
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />

      <a
        href={bookmark.url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-sm truncate min-w-0 flex-1 hover:underline"
        style={{ color: "var(--color-accent)" }}
      >
        {bookmark.title}
      </a>

      <span className="text-xs truncate max-w-[140px] hidden sm:block" style={{ color: "var(--color-muted)" }}>
        {domain}
      </span>

      {isFailed && (
        <span
          className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0"
          style={{ backgroundColor: "rgba(239,68,68,0.15)", color: "#ef4444" }}
        >
          Unavailable
        </span>
      )}

      <div className="flex gap-1.5 flex-shrink-0">
        <button
          onClick={handleCopy}
          className="px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer transition-colors hover:opacity-80"
          style={{
            backgroundColor: "var(--color-tag-bg)",
            color: "var(--color-tag-text)",
          }}
        >
          {copied ? "✓" : "📋"}
        </button>
        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          className="px-2 py-0.5 rounded text-[10px] font-medium transition-colors hover:opacity-80 no-underline"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "#fff",
          }}
        >
          ↗
        </a>
      </div>
    </div>
  );
}
