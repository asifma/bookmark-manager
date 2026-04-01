import { useState } from "react";
import type { Bookmark } from "./types";

interface BookmarkCardProps {
  bookmark: Bookmark;
  onScreenshotClick: (src: string, title: string) => void;
  index?: number;
}

export default function BookmarkCard({ bookmark, onScreenshotClick, index = 0 }: BookmarkCardProps) {
  const [imgError, setImgError] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const domain = new URL(bookmark.url).hostname;
  const isFailed = bookmark.fetchFailed || bookmark.screenshotFailed;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(bookmark.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleScreenshotClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!bookmark.screenshotFailed && !imgError) {
      onScreenshotClick(bookmark.screenshot, bookmark.title);
    }
  };

  return (
    <div
      className={`rounded-xl border overflow-hidden transition-all hover:shadow-lg card-glow card-enter ${isFailed ? "bookmark-failed" : ""}`}
      style={{
        backgroundColor: "var(--color-card)",
        borderColor: "var(--color-border)",
        animationDelay: `${index * 50}ms`,
      }}
    >
      {/* Screenshot thumbnail — click to expand */}
      <div
        className="w-full h-40 overflow-hidden relative group cursor-pointer"
        style={{ backgroundColor: "var(--color-border)" }}
        onClick={handleScreenshotClick}
      >
        {isFailed && <span className="failed-badge">Unavailable</span>}
        {!bookmark.screenshotFailed && !imgError ? (
          <>
            <img
              src={bookmark.screenshot}
              alt={bookmark.title}
              className="w-full h-full object-cover object-top transition-transform group-hover:scale-105"
              loading="lazy"
              onError={() => setImgError(true)}
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
              <span className="opacity-0 group-hover:opacity-100 transition-opacity text-white text-2xl drop-shadow-lg">
                🔍
              </span>
            </div>
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl opacity-30">
            🌐
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Title row with favicon */}
        <div className="flex items-start gap-2 mb-2">
          <img
            src={bookmark.favicon}
            alt=""
            className="w-5 h-5 mt-0.5 rounded flex-shrink-0"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
          <a
            href={bookmark.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-sm leading-tight hover:underline line-clamp-2"
            style={{ color: "var(--color-accent)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {bookmark.title}
          </a>
        </div>

        {/* Description — expandable */}
        <div className="mb-3">
          <p
            className={`text-xs leading-relaxed ${expanded ? "" : "line-clamp-2"}`}
            style={{ color: "var(--color-muted)" }}
          >
            {bookmark.description}
          </p>
          {bookmark.description.length > 80 && (
            <button
              onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
              className="text-[10px] font-medium mt-1 cursor-pointer hover:underline"
              style={{ color: "var(--color-accent)" }}
            >
              {expanded ? "Show less" : "Show more"}
            </button>
          )}
        </div>

        {/* Domain + actions */}
        <div className="flex items-center justify-between mb-2.5">
          <span
            className="text-xs truncate mr-2"
            style={{ color: "var(--color-muted)" }}
          >
            {domain}
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={handleCopy}
              className="px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer transition-colors hover:opacity-80"
              style={{
                backgroundColor: "var(--color-tag-bg)",
                color: "var(--color-tag-text)",
              }}
              title="Copy URL"
            >
              {copied ? "✓ Copied" : "📋 Copy"}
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
              onClick={(e) => e.stopPropagation()}
            >
              Open ↗
            </a>
          </div>
        </div>

        {/* Tags */}
        <div className="flex gap-1 flex-wrap">
          {bookmark.tags.map((tag) => (
            <span
              key={tag}
              className="px-1.5 py-0.5 rounded text-[10px] font-medium"
              style={{
                backgroundColor: "var(--color-tag-bg)",
                color: "var(--color-tag-text)",
              }}
            >
              #{tag}
            </span>
          ))}
          {isFailed && (
            <span
              className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
              style={{ backgroundColor: "rgba(239,68,68,0.15)", color: "#ef4444" }}
            >
              Unavailable
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
