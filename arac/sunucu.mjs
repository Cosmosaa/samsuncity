// Derlenmiş oyunu sunar: node arac/sunucu.mjs  ->  http://localhost:4400
import http from "http"; import fs from "fs"; import path from "path"; import zlib from "zlib";
const K = path.resolve("dist"), TUR = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".jpg": "image/jpeg" };
http.createServer((q, r) => {
  const f = path.join(K, decodeURIComponent(new URL(q.url, "http://x").pathname)), y = f.endsWith(path.sep) || f === K ? path.join(K, "index.html") : f;
  if (!y.startsWith(K) || !fs.existsSync(y) || !fs.statSync(y).isFile()) return r.writeHead(404).end();
  const b = fs.readFileSync(y), u = path.extname(y), z = [".js", ".json", ".css", ".bin", ".html"].includes(u) && /gzip/.test(q.headers["accept-encoding"] || "");
  r.writeHead(200, { "content-type": TUR[u] || "application/octet-stream", "cache-control": "no-cache", ...(z && { "content-encoding": "gzip" }) }).end(z ? zlib.gzipSync(b, { level: 4 }) : b);
}).listen(4400, "127.0.0.1", () => console.log("http://localhost:4400"));
