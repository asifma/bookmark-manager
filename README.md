# Bookmarks Manager

A local-first bookmark manager that reads your **Chrome or Edge** bookmarks, enriches them with AI-generated descriptions and screenshots, and displays everything in a searchable, themeable dashboard.

**🔗 Live Demo: [bookmark-manager.mithawala.com](https://bookmark-manager.mithawala.com/)**

![Bookmarks Manager](docs/bookmarks-manager.png)

![React](https://img.shields.io/badge/React-19-blue) ![Vite](https://img.shields.io/badge/Vite-8-purple) ![Tailwind](https://img.shields.io/badge/Tailwind-4-cyan)

## Features

- **Auto-sync from Chrome & Edge** — reads your browser's bookmarks file directly (both use the same Chromium format)
- **Cross-platform** — works on macOS, Windows, and Linux
- **AI enrichment** — each bookmark gets a title, description, tags, category, and screenshot via Copilot + browser MCP
- **4 themes** — Light, Dark, Cyberpunk (pink/purple neon), Sunset
- **Command palette** — press `/` for a Spotlight-style search overlay with keyboard navigation
- **Grid & List views** — toggle between card view (with screenshots) and compact list view
- **Tag filtering** — top 20 tags as pill buttons, plus an "Unavailable" filter for failed bookmarks
- **Collapsible categories** — bookmarks grouped by inferred category
- **Screenshot lightbox** — click any card thumbnail for a full-size preview
- **Incremental sync** — only processes new bookmarks, removes stale ones
- **Static site** — no backend, runs entirely from `bookmarks.json`

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- Chrome or Edge (for bookmarks sync)
- [VS Code](https://code.visualstudio.com/) with [GitHub Copilot](https://marketplace.visualstudio.com/items?itemName=GitHub.copilot-chat) (for the sync skill)

### Install & Run

```bash
git clone https://github.com/asifma/bookmark-manager.git
cd bookmark-manager
npm install
npm run dev
```

Open http://localhost:5173 in your browser. On first load, you'll see a prompt to sync bookmarks.

### Build for Production

```bash
npm run build
```

The `dist/index.html` is a **self-contained standalone file** with all JS, CSS, and bookmark data inlined. You can open it directly from the file system — no server needed. Screenshots load from the `screenshots/` folder next to the HTML file.

To preview with a local server:

```bash
npm run preview
```

### Demo vs Personal Data

The repo ships with **sample data** (`sample/bookmarks.json` + `sample/screenshots/`) so the app works out of the box. Your real personal bookmarks are **never committed** — they stay local and are gitignored.

| File | In Git? | Purpose |
|------|---------|---------|
| `sample/bookmarks.json` | Yes | 5 demo bookmarks for the live demo site |
| `sample/screenshots/` | Yes | Demo screenshots |
| `bookmarks.json` | No (gitignored) | Your real enriched bookmarks |
| `public/screenshots/` | No (gitignored) | Your real page screenshots |

**How the build handles this:**
- If `bookmarks.json` exists at the root → uses your personal data (local dev)
- If not → falls back to `sample/` data (CI/deployment)

## How Syncing Works

Bookmark syncing is powered by a **Copilot Agent Skill** — a markdown file that teaches GitHub Copilot how to perform the entire sync workflow automatically.

### Supported Browsers

| Browser | macOS | Windows | Linux |
|---------|-------|---------|-------|
| Google Chrome | ✅ | ✅ | ✅ |
| Microsoft Edge | ✅ | ✅ | ✅ |

Both browsers use the same Chromium bookmark JSON format — only the file paths differ. The skill auto-detects which browsers are installed. If both are found, it asks which one to sync.

### The Sync Skill

The skill lives at `.agents/skills/sync-bookmarks/SKILL.md`. When you ask Copilot to sync your bookmarks, it follows this procedure:

1. **Detects browser bookmarks** — finds your Chrome and/or Edge `Bookmarks` file on disk (macOS, Windows, or Linux). If both exist and you didn't specify, it asks which to sync.
2. **Diffs against existing data** — compares browser bookmarks with `bookmarks.json` to find new, existing, and stale entries
3. **Enriches each new bookmark** — for every new bookmark (oldest first):
   - Navigates to the URL using a browser MCP (Chrome DevTools or Playwright)
   - Takes a snapshot (accessibility tree) to understand page content
   - Takes a screenshot and saves it to `public/screenshots/`
   - Generates a rich title, 3-5 sentence description, tags, and category from the page content
4. **Saves everything** — merges new bookmarks into `bookmarks.json` and reports results

### How to Sync

In VS Code with Copilot, just say:

> **"sync my bookmarks"**

Or be specific about the browser:

> **"sync my Chrome bookmarks"**
>
> **"sync my Edge bookmarks"**

Other variations: "update bookmarks", "import new bookmarks", "refresh bookmarks".

Copilot will automatically:
- Detect your Chrome bookmarks file
- Find new bookmarks not yet in the app
- Visit each URL, screenshot it, and generate metadata
- Save the enriched data to `bookmarks.json`
- Report how many were added, skipped, or failed

### Browser MCP Requirement

The sync skill needs a browser MCP server to visit pages and take screenshots. The recommended option is **Chrome DevTools MCP** — add this to your VS Code MCP settings:

```json
{
  "chrome-devtools": {
    "command": "npx",
    "args": ["-y", "chrome-devtools-mcp@latest"]
  }
}
```

This connects to your running Chrome instance and shares existing login sessions, so SSO-protected pages work without re-authentication.

**Fallback:** If Chrome DevTools MCP isn't available, the skill falls back to [Playwright MCP](https://github.com/playwright-community/mcp), which launches a separate browser.

## Project Structure

```
bookmark-manager/
├── .agents/skills/sync-bookmarks/
│   └── SKILL.md              # Copilot agent skill for syncing
├── sample/
│   ├── bookmarks.json         # Demo bookmarks (committed to repo)
│   └── screenshots/           # Demo screenshots (committed to repo)
├── scripts/
│   ├── prepare-data.cjs       # Copies real or sample data to public/
│   └── inject-data.cjs        # Inlines data into dist/index.html
├── bookmarks.json             # Your enriched bookmark data (gitignored)
├── public/screenshots/        # Your page screenshots (gitignored)
├── src/
│   ├── App.tsx                # Root component — state, filtering, layout
│   ├── SearchBar.tsx          # Header — search, tags, theme & view toggles
│   ├── CommandPalette.tsx     # "/" overlay search with keyboard nav
│   ├── CategoryGroup.tsx      # Collapsible category section
│   ├── BookmarkCard.tsx       # Grid card — screenshot, title, tags
│   ├── BookmarkListItem.tsx   # List row — compact single-line view
│   ├── types.ts               # TypeScript types & theme config
│   └── styles.css             # Tailwind + CSS custom properties for themes
├── index.html
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `/` | Open command palette |
| `Escape` | Close command palette or lightbox |
| `↑` `↓` | Navigate command palette results |
| `Enter` | Open selected result |

## Tech Stack

- **React 19** + TypeScript
- **Vite 8** with HMR
- **Tailwind CSS 4** via `@tailwindcss/vite`
- **No backend** — static JSON + screenshots served by Vite

## License

MIT
