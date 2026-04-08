// scripts/prepare-data.cjs
// Copies bookmarks.json + screenshots to public/ for Vite.
// Falls back to sample/ data if no personal bookmarks exist.
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const bookmarks = path.join(root, "bookmarks.json");
const sampleBookmarks = path.join(root, "sample", "bookmarks.json");
const publicBookmarks = path.join(root, "public", "bookmarks.json");
const screenshotsDir = path.join(root, "public", "screenshots");
const sampleScreenshots = path.join(root, "sample", "screenshots");

// 1. Ensure public/ and public/screenshots/ exist
const publicDir = path.join(root, "public");
if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir, { recursive: true });

// 2. Copy bookmarks.json → public/bookmarks.json
if (fs.existsSync(bookmarks)) {
  fs.copyFileSync(bookmarks, publicBookmarks);
  console.log("Using personal bookmarks.json");
} else if (fs.existsSync(sampleBookmarks)) {
  fs.copyFileSync(sampleBookmarks, publicBookmarks);
  fs.copyFileSync(sampleBookmarks, bookmarks); // also create root copy for inline injection
  console.log("Using sample/bookmarks.json (no personal data found)");
} else {
  console.error("No bookmarks.json or sample/bookmarks.json found!");
  process.exit(1);
}

// 3. If public/screenshots/ is empty, copy sample screenshots
const existingScreenshots = fs.readdirSync(screenshotsDir).filter(f => f.endsWith(".png"));
if (existingScreenshots.length === 0 && fs.existsSync(sampleScreenshots)) {
  const sampleFiles = fs.readdirSync(sampleScreenshots).filter(f => f.endsWith(".png"));
  for (const file of sampleFiles) {
    fs.copyFileSync(path.join(sampleScreenshots, file), path.join(screenshotsDir, file));
  }
  console.log(`Copied ${sampleFiles.length} sample screenshots to public/screenshots/`);
}
