export interface Bookmark {
  id: string;
  url: string;
  originalName: string;
  title: string;
  description: string;
  tags: string[];
  category: string;
  favicon: string;
  screenshot: string;
  screenshotFailed: boolean;
  fetchFailed: boolean;
  dateAdded: string;
  dateEnriched: string;
}

export interface BookmarksData {
  lastSynced: string | null;
  bookmarks: Bookmark[];
}

export type Theme = "light" | "dark" | "cyberpunk" | "sunset";
export type ViewMode = "grid" | "list";

export const THEMES: { value: Theme; label: string; icon: string }[] = [
  { value: "light", label: "Light", icon: "☀️" },
  { value: "dark", label: "Dark", icon: "🌙" },
  { value: "cyberpunk", label: "Cyberpunk", icon: "⚡" },
  { value: "sunset", label: "Sunset", icon: "🌅" },
];
