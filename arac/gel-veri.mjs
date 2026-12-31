// Geliştirici modunun karşılaştırma katmanı: ham OSM yolları ve ham bina izleri (oyun haritasından bağımsız, enlem/boylam olarak)
// Çıktı: veri/gel/sehir.json — oyun paketine girmez, yalnız yerel sunucudan okunur
import fs from "fs"; import zlib from "zlib";
const SEHIR = JSON.parse(fs.readFileSync("veri/sehir.json"));
const K = SEHIR.gelKutu || SEHIR.kutu, ic = (la, lo) => la > K[0] && la < K[2] && lo > K[1] && lo < K[3], y6 = (v) => Math.round(v * 1e7) / 1e7;
const OKU = JSON.parse(fs.readFileSync("veri/uydu-okuma.json")).yol, yol = [], bina = [], kiyi = [], duz = (g) => g.filter(Boolean).flatMap((q) => [y6(q.lat), y6(q.lon)]);
for (const e of JSON.parse(fs.readFileSync(".indir/" + SEHIR.osmGuncel)).elements) { const t = e.tags || {}; if (e.type !== "way" || !e.geometry) continue;
  if (t.highway) yol.push({ id: e.id, ad: t.name || "", tur: t.highway, serit: +t.lanes || 0, tekyon: t.oneway === "yes", ...(OKU[e.id] && !t.lanes && { oku: OKU[e.id].serit || (OKU[e.id].cizgisiz ? -1 : 0) }), en: parseFloat(t.width) || 0, p: duz(e.geometry) });
  else if (t.railway === "tram") yol.push({ id: e.id, ad: "Tramvay", tur: "tram", p: duz(e.geometry) });
  else if (t.building) bina.push({ id: e.id, ad: t.name || "", k: "osm", kat: +t["building:levels"] || 0, boy: parseFloat(t.height) || 0, p: duz(e.geometry) });
  else if (t.natural === "coastline" || /pier|breakwater/.test(t.man_made || "")) kiyi.push({ id: e.id, p: duz(e.geometry) }); }
for (const s of zlib.gunzipSync(fs.readFileSync(".indir/ms.csv.gz")).toString().split("\n")) { if (!s) continue; const c = JSON.parse(s).geometry.coordinates[0]; if (ic(c[0][1], c[0][0])) bina.push({ k: "ms", kat: 0, boy: 0, p: c.flatMap(([lo, la]) => [y6(la), y6(lo)]) }); }
if (!kiyi.some((q) => q.p.length > 20)) for (const e of JSON.parse(fs.readFileSync(".indir/osm.json")).elements) if (e.type === "way" && e.tags?.natural === "coastline" && e.geometry.some((q) => q && ic(q.lat, q.lon))) kiyi.push({ id: e.id, p: duz(e.geometry) });
fs.mkdirSync("veri/gel", { recursive: true }); fs.writeFileSync("veri/gel/sehir.json", JSON.stringify({ yol, bina, kiyi }));
console.log({ yol: yol.length, seritiBilinen: yol.filter((y) => y.serit).length, osmBina: bina.filter((b) => b.k === "osm").length, msIzi: bina.filter((b) => b.k === "ms").length, katiBilinen: bina.filter((b) => b.kat || b.boy).length, kiyi: kiyi.length });
