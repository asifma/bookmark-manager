// scripts/inject-data.cjs
// Inlines bookmarks.json into dist/index.html as window.__BOOKMARKS_DATA__
// so the app works from file:// without a server.
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const htmlPath = path.join(root, "dist", "index.html");
const dataPath = path.join(root, "bookmarks.json");

if (!fs.existsSync(htmlPath) || !fs.existsSync(dataPath)) {
  console.error("dist/index.html or bookmarks.json not found");
  process.exit(1);
}

const html = fs.readFileSync(htmlPath, "utf8");
const data = fs.readFileSync(dataPath, "utf8");
const injected = html.replace("</head>", `<script>window.__BOOKMARKS_DATA__=${data};</script></head>`);
fs.writeFileSync(htmlPath, injected);
console.log("Injected bookmarks data into dist/index.html");
