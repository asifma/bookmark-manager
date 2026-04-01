---
description: >
  Sync Chrome or Edge bookmarks to the bookmark manager. Use when the user says
  "sync my bookmarks", "update bookmarks", "import new bookmarks",
  "refresh bookmarks", "sync my edge bookmarks", "sync my chrome bookmarks",
  or similar requests about syncing browser bookmarks.
tools:
  - run_in_terminal
  - read_file
  - create_file
  - replace_string_in_file
  - mcp_io_github_chr_navigate_page
  - mcp_io_github_chr_take_snapshot
  - mcp_io_github_chr_take_screenshot
  - mcp_io_github_chr_wait_for
  - mcp_io_github_chr_list_pages
  - mcp_io_github_chr_close_page
  - mcp_microsoft_pla_browser_navigate
  - mcp_microsoft_pla_browser_snapshot
  - mcp_microsoft_pla_browser_take_screenshot
  - mcp_microsoft_pla_browser_wait_for
  - mcp_microsoft_pla_browser_tabs
  - mcp_microsoft_pla_browser_close
---

# Sync Bookmarks Skill

You manage a local bookmark manager. When the user asks to sync bookmarks, follow this procedure **exactly**.

## Browser Source Selection

This skill supports both **Google Chrome** and **Microsoft Edge** bookmarks. Both use the same Chromium JSON format — only the file paths differ.

**Determining which browser to sync:**
1. If the user explicitly says "Chrome" or "Edge", use that browser.
2. If the user just says "sync my bookmarks", run the detection script in Step 1 to check which browsers have bookmarks files. If both exist, **ask the user** which browser to sync from.
3. Default to Chrome if only Chrome is found, Edge if only Edge is found.

## Browser MCP Selection

**Prefer Chrome DevTools MCP** (`mcp_io_github_chr_*`) over Playwright MCP (`mcp_microsoft_pla_*`). Chrome DevTools MCP connects to the user's real Chrome instance with existing auth sessions, resulting in:
- Fewer auth failures (SSO cookies already present)
- Direct `filePath` support on `take_screenshot` (no need to `cp` files)
- 3 tool calls per bookmark instead of 5

Fall back to Playwright MCP only if Chrome DevTools MCP is not installed.

### Chrome DevTools MCP workflow per bookmark:
1. `mcp_io_github_chr_navigate_page(type="url", url=...)` — navigate
2. `mcp_io_github_chr_take_snapshot()` — read accessibility tree for content
3. `mcp_io_github_chr_take_screenshot(filePath="<workspace>/public/screenshots/{id}.png")` — save screenshot directly

### Playwright MCP workflow per bookmark (fallback):
1. `mcp_microsoft_pla_browser_navigate(url=...)` — navigate
2. `mcp_microsoft_pla_browser_wait_for(time=3000)` — wait if loading
3. `mcp_microsoft_pla_browser_snapshot()` — read accessibility tree
4. `mcp_microsoft_pla_browser_take_screenshot(type="png")` — screenshot (saves to `.playwright-mcp/`)
5. `cp .playwright-mcp/{filename}.png public/screenshots/{id}.png` — copy to correct location

## Prerequisites

The user must have **Chrome DevTools MCP** (preferred) or **Playwright MCP** installed in VS Code.

### Chrome DevTools MCP (recommended)

```json
{
  "chrome-devtools": {
    "command": "npx",
    "args": ["-y", "chrome-devtools-mcp@latest"]
  }
}
```

Chrome DevTools MCP connects to the user's running Chrome instance and shares existing auth sessions. No separate login needed for SSO-protected pages.

### Playwright MCP (fallback)

```json
{
  "microsoft/playwright-mcp": {
    "type": "stdio",
    "command": "npx",
    "args": [
      "@playwright/mcp@latest"
    ]
  }
}
```

Playwright MCP launches its own Chrome instance and handles authentication via the browser's login flow.

## File Locations

All paths are relative to the **workspace root** (where this repo is cloned):

- **Enriched data**: `bookmarks.json`
- **Screenshots**: `public/screenshots/` (the ONLY location — Vite serves `public/` at root)
- **Screenshot path in JSON**: `screenshots/{id}.png` (web-relative, NOT a filesystem path)

## Step 1 — Detect Browser Bookmarks File

Use `run_in_terminal` to detect the OS and find available browser bookmark files:

```bash
python3 -c "
import platform, os, sys, json
p = platform.system()

browsers = {}

# Chrome paths
if p == 'Darwin':
    chrome = os.path.expanduser('~/Library/Application Support/Google/Chrome/Default/Bookmarks')
elif p == 'Windows':
    chrome = os.path.join(os.environ.get('LOCALAPPDATA',''), 'Google', 'Chrome', 'User Data', 'Default', 'Bookmarks')
elif p == 'Linux':
    chrome = os.path.expanduser('~/.config/google-chrome/Default/Bookmarks')
else:
    chrome = ''
if chrome and os.path.isfile(chrome):
    browsers['chrome'] = chrome

# Edge paths
if p == 'Darwin':
    edge = os.path.expanduser('~/Library/Application Support/Microsoft Edge/Default/Bookmarks')
elif p == 'Windows':
    edge = os.path.join(os.environ.get('LOCALAPPDATA',''), 'Microsoft', 'Edge', 'User Data', 'Default', 'Bookmarks')
elif p == 'Linux':
    edge = os.path.expanduser('~/.config/microsoft-edge/Default/Bookmarks')
else:
    edge = ''
if edge and os.path.isfile(edge):
    browsers['edge'] = edge

if not browsers:
    print('No Chrome or Edge bookmarks found.', file=sys.stderr)
    sys.exit(1)

print(json.dumps(browsers))
"
```

**After running the script:**
- If only one browser is found, use that path.
- If both are found and the user didn't specify, **ask the user** which browser to sync from.
- If neither is found, ask the user for their bookmarks file path. They may use a non-default profile (e.g. `Profile 1` instead of `Default`).

## Step 2 — Read & Parse Bookmarks

Use `run_in_terminal` to execute a Python script that reads the detected bookmarks file. Use the path from Step 1 (replace `BOOKMARKS_PATH` with the actual path):

```python
python3 -c "
import json, hashlib, sys, os
from urllib.parse import urlparse
from datetime import datetime, timezone

bk_path = 'BOOKMARKS_PATH'

with open(bk_path, 'r', encoding='utf-8') as f:
    data = json.load(f)

bookmarks = []
def walk(node, path_parts):
    if node.get('type') == 'url':
        bookmarks.append({
            'url': node['url'],
            'name': node.get('name', ''),
            'date_added': node.get('date_added', '0'),
            'guid': node.get('guid', ''),
            'folder_path': '/'.join(path_parts)
        })
    for child in node.get('children', []):
        child_path = path_parts + [child['name']] if child.get('type') == 'folder' else path_parts
        walk(child, child_path)

for key, root in data['roots'].items():
    walk(root, [root.get('name', key)])

# Deduplicate by normalized URL (keep most recently added)
def norm(url):
    p = urlparse(url)
    return f'{p.scheme}://{p.netloc}{p.path.rstrip(\"/\")}'

seen = {}
for b in bookmarks:
    n = norm(b['url'])
    if n not in seen or int(b.get('date_added','0')) > int(seen[n].get('date_added','0')):
        seen[n] = b

unique = sorted(seen.values(), key=lambda b: int(b.get('date_added', '0')))

for b in unique:
    b['id'] = hashlib.md5(norm(b['url']).encode()).hexdigest()[:12]
    try:
        ts = int(b['date_added'])
        unix_ts = (ts / 1_000_000) - 11644473600
        b['date_iso'] = datetime.fromtimestamp(unix_ts, tz=timezone.utc).isoformat()
    except:
        b['date_iso'] = datetime.now(tz=timezone.utc).isoformat()

print(json.dumps(unique, ensure_ascii=False))
"
```

Parse the JSON output and keep it in memory.

## Step 3 — Load Existing Data

Read `bookmarks.json` from the workspace root. If the bookmarks array is empty or the file doesn't exist, all Chrome bookmarks are new.

## Step 4 — Diff & Identify New Bookmarks

Compare by **normalized URL** (strip trailing slashes and fragments):

- **New** = in Chrome but not in `bookmarks.json` → needs enrichment
- **Stale** = in `bookmarks.json` but not in Chrome → remove
- **Existing** = in both → skip

Report the counts: "Found X new, Y existing, Z stale."

## Step 5 — Enrich Each New Bookmark (oldest first)

**Before starting enrichment**, create a todo list with all bookmarks in the current batch so the user can track progress. Include one item per bookmark (using its name) plus a final "Save updated bookmarks.json" item. Update the todo status as you go — mark each bookmark in-progress when starting it, and completed immediately after its screenshot is saved.

Example for a batch of 5:
```
1. [in-progress] Enrich: Brand Central
2. [not-started] Enrich: Our Organization
3. [not-started] Enrich: Employee Referral Program
4. [not-started] Enrich: MSLibrary
5. [not-started] Enrich: About Promotions
6. [not-started] Save updated bookmarks.json
```

Process new bookmarks **sorted by date_added ascending** (oldest first). For each one:

### 5a. Navigate to the URL

**Chrome DevTools MCP (preferred):**
```
mcp_io_github_chr_navigate_page(type="url", url=<bookmark_url>)
```

**Playwright MCP (fallback):**
```
mcp_microsoft_pla_browser_navigate(url)
```

### 5b. Wait for the page to load

If the page title shows "Loading" or the snapshot shows a loading state, wait briefly before taking a snapshot. With Chrome DevTools MCP, just take the snapshot — navigation already waits for load.

**Playwright MCP only:**
```
mcp_microsoft_pla_browser_wait_for(time=3000)
```

### 5c. Take a snapshot

**Chrome DevTools MCP:**
```
mcp_io_github_chr_take_snapshot()
```

**Playwright MCP:**
```
mcp_microsoft_pla_browser_snapshot()
```

Read the accessibility tree to extract page content.

### 5d. Take a screenshot

**Chrome DevTools MCP (preferred — saves directly to target path):**
```
mcp_io_github_chr_take_screenshot(filePath="<workspace_root>/public/screenshots/{bookmark-id}.png")
```

**Playwright MCP (requires manual copy):**
```
mcp_microsoft_pla_browser_take_screenshot(type="png")
```

The screenshot is saved by Playwright MCP to `.playwright-mcp/page-{timestamp}.png`.
Copy it to the correct location:

```bash
cp .playwright-mcp/{playwright-filename}.png public/screenshots/{bookmark-id}.png
```

### 5e. Extract metadata from the snapshot

- **title**: Use page title if meaningful (not "Sign in", "Loading", "Error"). Otherwise clean up the original Chrome bookmark name: remove file extensions (.xlsx, .docx, .pptx, .pdf), replace underscores with spaces.
- **description**: Write a **3-5 sentence** rich description based on the page snapshot. Include:
  - What the page/tool/resource is for
  - Who it's aimed at (e.g. managers, sellers, engineers)
  - Key features, sections, or content visible on the page
  - Any specific context like teams, regions, or products mentioned
  
  Do NOT write generic one-liners. The description should be useful enough that someone can understand the page without visiting it.
- **tags**: Combine from three sources:
  1. **Folder path** segments (lowercase, e.g. `"ms"` from `Bookmarks bar/MS`)
  2. **Domain** (e.g. `"sharepoint"`, `"microsoft"` for *.sharepoint.com)
  3. **Content keywords** (e.g. `"onboarding"`, `"dashboard"`, `"report"`)
- **category**: Infer from domain + content. Use broad patterns like:
  - SharePoint / OneDrive → `"Work — Documents"`
  - Learning platforms → `"Work — Learning"`
  - BI / analytics dashboards → `"Work — Reports"`
  - GitHub, dev tools → `"Development"`
  - Personal sites → `"Personal"`
  - The user may have different domains — adapt categories to fit their content.

### 5f. If the page fails to load

If navigation errors out or requires additional auth:
- Set `"fetchFailed": true` and `"screenshotFailed": true`
- Infer title/description from the original bookmark name and URL domain
- Still generate tags from folder path + domain

## Step 6 — Build Bookmark Object

```json
{
  "id": "12-char-md5-hash",
  "url": "https://...",
  "originalName": "Chrome bookmark name",
  "title": "Clean Human-Readable Title",
  "description": "Rich 3-5 sentence description of the page.",
  "tags": ["folder-tag", "domain-tag", "content-tag"],
  "category": "Work — Documents",
  "favicon": "https://www.google.com/s2/favicons?domain=DOMAIN&sz=64",
  "screenshot": "screenshots/{id}.png",
  "screenshotFailed": false,
  "fetchFailed": false,
  "dateAdded": "ISO 8601 from Chrome timestamp",
  "dateEnriched": "ISO 8601 now"
}
```

Generate the `id` by taking first 12 chars of an MD5 hash of the normalized URL.

Convert Chrome's `date_added` (microseconds since 1601-01-01) to ISO 8601:
```
unix_timestamp = (chrome_timestamp / 1_000_000) - 11644473600
```

**Important**: The `screenshot` field is a web-relative path (`screenshots/{id}.png`), NOT a filesystem path. Vite serves `public/screenshots/{id}.png` at `screenshots/{id}.png`.

## Step 7 — Save

1. Merge new bookmarks into the existing list
2. Sort final list by `dateAdded` ascending (oldest first)
3. Set `lastSynced` to current ISO 8601 timestamp
4. Write `bookmarks.json` to the workspace root (pretty-printed with 2-space indent)

## Step 8 — Report

Tell the user:
- Total bookmarks in `bookmarks.json`
- New bookmarks added
- Stale bookmarks removed
- Screenshots: succeeded vs failed
- Ask if they want to rebuild the frontend (`npm run build`)

## Troubleshooting

- **"Target page, context or browser has been closed"** → The Playwright MCP browser crashed. Ask the user to restart the Playwright MCP server from VS Code.
- **Chrome/Edge bookmarks file not found** → Ask the user for their browser profile path. They may use a non-default profile (e.g. `Profile 1` instead of `Default`), or have Chrome/Edge installed in a non-standard location.
- **Auth-protected pages show login screens** → The Playwright MCP browser has a separate session. The user may need to log in once via the Playwright browser. Navigate to the login page and let them authenticate.
- **Screenshots not showing in frontend** → Ensure screenshots are saved to `public/screenshots/` and the JSON path is `screenshots/{id}.png` (no `public/` prefix).
- **Edge vs Chrome confusion** → Both use the same Chromium bookmark format. The only difference is the file path. If the user has both, always ask which to sync unless they specified.
