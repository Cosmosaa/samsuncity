// İşletme ve bina izi verisi (şehir kartındaki kutu için): node arac/veri-indir.mjs [osm] [ms] [overture]   (boş: üçü birden)
//   osm      -> .indir/osm-isletme.json   OpenStreetMap işletmeleri (ODbL)
//   ms       -> .indir/ms.csv.gz          Microsoft Building Footprints (ODbL), OSM'de çizilmemiş binalar için
//   overture -> .indir/isletme2.json      Overture Maps places (CDLA Permissive 2.0 ve diğerleri). duckdb.exe ister: .indir/duck/duckdb.exe (https://duckdb.org)
// Ardından: node arac/isletme.mjs   ve   npm run fabrika -- <ilçe>
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { spawn } from "child_process";
const S = JSON.parse(fs.readFileSync("veri/sehir.json")), [gu, ba, ku, dg] = S.kutu, UA = { "user-agent": "game-map-builder/1.0" }, sec = process.argv.slice(2), ister = (a) => !sec.length || sec.includes(a);
const yaz = (f, v) => { fs.writeFileSync(f + ".yeni", v); fs.renameSync(f + ".yeni", f); }; fs.mkdirSync(".indir", { recursive: true });
async function osm() {
  const q = `[out:json][timeout:90][bbox:${S.kutu.join()}];(${["shop", "office", "craft", "healthcare", "amenity", "tourism~\"hotel|motel|guest_house\"", "leisure~\"fitness_centre|sports_centre\""].map((t) => `nwr[name][${t}];`).join("")});out center meta;`;
  for (const u of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) try {
    const r = await fetch(u, { method: "POST", headers: { ...UA, "content-type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(100000) }); if (!r.ok) throw new Error(u + " " + r.status);
    const t = await r.text(), v = JSON.parse(t); if (v.remark) throw new Error(v.remark); yaz(".indir/osm-isletme.json", t); return `${v.elements.length} kayıt, ${v.osm3s.timestamp_osm_base}`;
  } catch (e) { console.warn(e.message); }
  throw new Error("Overpass yanıt vermedi, sonra yeniden dene");
}
async function ms() {
  const ux = (lo) => Math.floor(((lo + 180) / 360) * 512), uy = (la) => Math.floor(((1 - Math.asinh(Math.tan((la * Math.PI) / 180)) / Math.PI) / 2) * 512), K = new Set();
  for (let x = ux(ba); x <= ux(dg); x++) for (let y = uy(ku); y <= uy(gu); y++) K.add([...Array(9)].map((_, i) => ((x >> (8 - i)) & 1) + 2 * ((y >> (8 - i)) & 1)).join(""));
  const l = (await (await fetch("https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv", { headers: UA })).text()).split("\n").map((s) => s.split(",")).filter((s) => K.has(s[1]) && /^(Turkey|Türkiye)$/.test(s[0])); if (!l.length) throw new Error("Bu bölge için dosya yok: " + [...K]);
  const cik = []; for (const s of l) { const r = await fetch(s[2], { headers: UA }); if (!r.ok) throw new Error(s[2] + " " + r.status); for (const a of zlib.gunzipSync(Buffer.from(await r.arrayBuffer())).toString().split("\n")) { if (!a) continue; const [lo, la] = JSON.parse(a).geometry.coordinates[0][0]; if (lo > ba && lo < dg && la > gu && la < ku) cik.push(a); } }
  yaz(".indir/ms.csv.gz", zlib.gzipSync(cik.join("\n") + "\n")); return `${cik.length} bina izi, karo ${[...K]}`;
}
async function overture() {
  const D = path.resolve(process.env.DUCKDB || ".indir/duck/duckdb.exe"); if (!fs.existsSync(D)) throw new Error("duckdb.exe yok: " + D); const E = path.resolve(".indir/duck").replaceAll("\\", "/"); fs.mkdirSync(E + "/tmp", { recursive: true });
  const surum = process.env.OVERTURE || (await (await fetch("https://stac.overturemaps.org/catalog.json", { headers: UA })).json()).latest; if (!/^\d{4}-\d\d-\d\d\.\d+$/.test(surum || "")) throw new Error("Overture sürümü bulunamadı; OVERTURE=2026-12-16.0 gibi ver");
  const C = path.resolve(".indir/isletme2.json").replaceAll("\\", "/"), f = E + "/veri-indir.sql"; fs.writeFileSync(f, `SET home_directory='${E}'; SET extension_directory='${E}/ext'; SET temp_directory='${E}/tmp'; SET memory_limit='700MB'; SET threads=4;
INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';
COPY (SELECT id, names.primary AS ad, basic_category AS tur, round(confidence,3) AS guven, operating_status AS durum, brand.names.primary AS marka, bbox.xmin AS lon, bbox.ymin AS lat, list_transform(sources, s->s.dataset) AS kaynak, list_max(list_transform(sources, s->s.update_time)) AS tarih, addresses[1].freeform AS adres
 FROM read_parquet('s3://overturemaps-us-west-2/release/${surum}/theme=places/type=place/*') WHERE bbox.xmin BETWEEN ${ba} AND ${dg} AND bbox.ymin BETWEEN ${gu} AND ${ku}) TO '${C}.yeni' (FORMAT json, ARRAY true);`);
  await new Promise((ok, no) => spawn(D, ["-f", f], { stdio: ["ignore", "ignore", "inherit"] }).on("error", no).on("exit", (k) => (k ? no(new Error("duckdb " + k)) : ok())));
  fs.renameSync(C + ".yeni", C); fs.writeFileSync(".indir/overture-surum.txt", surum.slice(0, 10)); return `${JSON.parse(fs.readFileSync(C)).length} kayıt, sürüm ${surum}`;
}
const s = await Promise.allSettled(Object.entries({ osm, ms, overture }).filter(([a]) => ister(a)).map(async ([a, f]) => { try { console.log(a, "tamam:", await f()); } catch (e) { console.error(a, "BAŞARISIZ:", e.message); throw e; } }));
if (s.some((q) => q.status === "rejected")) process.exitCode = 1;
