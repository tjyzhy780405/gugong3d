// static server that gzips text like GitHub Pages does (js / json / html / css); images as-is
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const root = process.argv[2], port = +process.argv[3] || 8766;
const T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".glb": "model/gltf-binary" };
http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f), body = fs.readFileSync(f), h = { "Content-Type": T[ext] || "application/octet-stream", "Cache-Control": "no-store" };
  if (/\.(html|js|json|css)$/.test(ext) && /gzip/.test(q.headers["accept-encoding"] || "")) { h["Content-Encoding"] = "gzip"; r.writeHead(200, h); return r.end(zlib.gzipSync(body)); }
  r.writeHead(200, h); r.end(body);
}).listen(port);
