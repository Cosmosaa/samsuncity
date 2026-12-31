// Derlenmiş oyunu sunar: node arac/sunucu.mjs  ->  http://localhost:4400
// /gel/ yolları yalnız geliştirici modu içindir: ham karşılaştırma verisi ve elle girilen düzeltmeler (veri/duzeltme.json)
import http from "http"; import fs from "fs"; import path from "path"; import zlib from "zlib"; import { pipeline } from "stream";
const PORT = +process.argv[2] || 4400;
const KOK = path.resolve("dist"), DUZ = path.resolve("veri/duzeltme.json"), TUR = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".jpg": "image/jpeg" };
const oku = () => { try { return JSON.parse(fs.readFileSync(DUZ)); } catch (e) { if (e.code === "ENOENT") return { yol: {}, bina: {} }; throw e; } };
const say = (v, a, b) => (typeof v === "number" && v >= a && v <= b ? v : undefined);
function kaydet(govde) {
  const { tur, id, veri: v } = JSON.parse(govde), d = oku();
  if (tur === "yol" && /^\d{1,14}$/.test(id)) d.yol[id] = { serit: say(v?.serit, 1, 8), en: say(v?.en, 1.5, 40), tekyon: !!v?.tekyon };
  else if (tur === "bina" && /^\d{2}\.\d{6},\d{2}\.\d{6}$/.test(id)) { const kat = say(v?.kat, 1, 40); if (kat) d.bina[id] = { kat }; else delete d.bina[id]; }
  else throw new Error("Geçersiz kayıt");
  fs.mkdirSync(path.dirname(DUZ), { recursive: true }); fs.writeFileSync(DUZ + ".yeni", JSON.stringify(d, null, 1)); fs.renameSync(DUZ + ".yeni", DUZ); return d;
}
http.createServer((q, r) => {
  let yol; try { yol = decodeURIComponent(new URL(q.url, "http://x").pathname); } catch { return r.writeHead(400).end(); }
  const json = (kod, v) => r.writeHead(kod, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(v));
  if (yol === "/gel/duzeltme") {
    // Başka sitelerin tarayıcı üzerinden yazmasını önler
    if (![`localhost:${PORT}`, `127.0.0.1:${PORT}`].includes(q.headers.host)) return r.writeHead(403).end();
    if (q.method === "GET") return json(200, oku());
    if (q.method !== "POST" || q.headers.origin !== `http://${q.headers.host}` || q.headers["content-type"] !== "application/json") return r.writeHead(403).end();
    let b = ""; q.on("data", (p) => { b += p; if (b.length > 2000) q.destroy(); }); q.on("end", () => { try { json(200, kaydet(b)); } catch (e) { r.writeHead(400, { "content-type": "text/plain; charset=utf-8" }).end(e.message); } }); return;
  }
  const f = yol === "/gel/sehir.json" ? path.resolve("veri/gel/sehir.json") : path.join(KOK, yol === "/" ? "index.html" : yol);
  if ((yol !== "/gel/sehir.json" && !f.startsWith(KOK + path.sep)) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return r.writeHead(404).end();
  // Dosya parça parça gönderilir: bellek azken büyük dosya sunucuyu düşürmesin
  const u = path.extname(f), z = [".js", ".json", ".css", ".bin", ".html"].includes(u) && /gzip/.test(q.headers["accept-encoding"] || "");
  r.writeHead(200, { "content-type": TUR[u] || "application/octet-stream", "cache-control": "no-cache", ...(z ? { "content-encoding": "gzip" } : { "content-length": fs.statSync(f).size }) });
  const bitti = (e) => { if (e && e.code !== "ERR_STREAM_PREMATURE_CLOSE") console.error(yol, e.message); }; z ? pipeline(fs.createReadStream(f), zlib.createGzip({ level: 4 }), r, bitti) : pipeline(fs.createReadStream(f), r, bitti);
}).listen(PORT, "127.0.0.1", () => console.log("http://localhost:" + PORT));
