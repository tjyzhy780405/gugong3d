// static import graph of js/main.js → tools/hark2_webp/modules.json (for <link rel=modulepreload> in js/bload.js)
import fs from "fs"; import path from "path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), seen = new Set(), out = [];
function walk(f) { const r = path.relative(root, f); if (seen.has(r)) return; seen.add(r); out.push(r);
  const s = fs.readFileSync(f, "utf8"); for (const m of s.matchAll(/(?:from\s*|import\s*\(\s*|import\s+)["'](\.{1,2}\/[^"']+)["']/g)) { const g = path.resolve(path.dirname(f), m[1]); if (fs.existsSync(g)) walk(g); } }
walk(path.join(root, "js/main.js"));
fs.writeFileSync(path.join(root, "tools/hark2_webp/modules.json"), JSON.stringify(out)); console.log(out.length, "modules");
