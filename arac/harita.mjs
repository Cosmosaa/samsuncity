// Gerçek Samsun'u oyun parçalarına çevirir. Girdi: .indir (indir.mjs, osm.json, ms.csv.gz). Çıktı: public/harita
// Eksen: x doğu, z güney, metre. Sıfır noktası Cumhuriyet Meydanı.
import fs from "fs"; import zlib from "zlib"; import { execFileSync } from "child_process";
import { BOX } from "./kutu.mjs"; import { ilceKur, SEHIR, xz, LAT0, LON0, KX, KZ } from "../src/ilce.js"; import kirp from "polygon-clipping"; import { fromArrayBuffer } from "geotiff";
const FF = "E:/askergame/_araclar/ffmpeg/node_modules/ffmpeg-static/ffmpeg.exe";
// Kurallar ilçe kartlarından (ilce/*.json) gelir
const T = 400, ilceBul = ilceKur(Object.fromEntries(fs.readdirSync("ilce").filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), JSON.parse(fs.readFileSync("ilce/" + f))]))), kural = (x, z) => ilceBul(x, z).yapi;
const r1 = (v) => Math.round(v * 10) / 10;
const [X0, Z1] = xz(BOX[0], BOX[1]), [X1, Z0] = xz(BOX[2], BOX[3]);
const tx0 = Math.ceil(X0 / T), tx1 = Math.floor(X1 / T) - 1, tz0 = Math.ceil(Z0 / T), tz1 = Math.floor(Z1 / T) - 1;
// Bulunmayan girdi atlanır: yeni şehirde yalnız ilçe kartının indirdiği OSM dosyası vardır
const arada = (k, v) => !!k && v > k[0] && v < k[1]; // boylam aralığı
const osmOku = (f) => (fs.existsSync(".indir/" + f) ? JSON.parse(fs.readFileSync(".indir/" + f)).elements : (console.warn("girdi yok, atlandı:", f), [])), osm = osmOku("osm.json");
{ const g = new Map(osmOku(SEHIR.osmGuncel).map((e) => [e.type + e.id, e])); osm.forEach((e, i) => { const y = g.get(e.type + e.id); if (y && e.type !== "relation") osm[i] = y; }); } // Atakum'da en yeni sürüm
// Atakum'un bütün OSM ayrıntısı (Overpass): dükkân, durak, plaj, iskele, bank
{ const var_ = new Set(osm.map((e) => e.type + e.id)); for (const e of SEHIR.osm.flatMap(osmOku)) if (e.type !== "relation" && !var_.has(e.type + e.id)) { osm.push(e); var_.add(e.type + e.id); } }
const tiles = new Map(), tile = (x, z) => { const i = Math.floor(x / T), j = Math.floor(z / T); if (i < tx0 || i > tx1 || j < tz0 || j > tz1) return null; const k = `${i}_${j}`; if (!tiles.has(k)) tiles.set(k, { i, j, b: [], y: [], a: [], p: [], r: [], n: [], s: [], k: [], g: [], m: [], d: [] }); return tiles.get(k); };
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
// Önce çokgenin kutusuna bakılır (bir kez hesaplanıp saklanır); noktaların çoğu burada elenir
const kutuOf = (q) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of q) { if (x < a) a = x; if (x > b) b = x; if (z < c) c = z; if (z > d) d = z; } return [a, b, c, d]; };
const inside = (p, x, z) => { const k = (p.kt ||= kutuOf(p)); if (x < k[0] || x > k[1] || z < k[2] || z > k[3]) return false; let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const mid = (p) => { let x = 0, z = 0; for (const q of p) (x += q[0]), (z += q[1]); return [x / p.length, z / p.length]; };
let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const line = (e) => e.geometry.filter(Boolean).map((g) => xz(g.lat, g.lon));

// ---- Yükseklik: 25 m aralıklı tek ızgara; kıyı çizgisi OSM'den ----
const G = 25, GX = tx0 * T, GZ = tz0 * T, W = ((tx1 - tx0 + 1) * T) / G + 1, H = ((tz1 - tz0 + 1) * T) / G + 1;
const TZ = 12, n = 2 ** TZ, px = (lon) => ((lon + 180) / 360) * n * 256, py = (lat) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n * 256; };
const karo = {}; for (const f of fs.readdirSync(".indir").filter((f) => /^k_/.test(f))) karo[f.slice(2, -4)] = execFileSync(FF, ["-v", "error", "-i", ".indir/" + f, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1e7 });
const dem = (x, y) => { const b = karo[`${x >> 8}_${y >> 8}`]; if (!b) return 0; const o = ((y & 255) * 256 + (x & 255)) * 3; return b[o] * 256 + b[o + 1] + b[o + 2] / 256 - 32768; };
const demAt = (lat, lon) => { const x = px(lon) - 0.5, y = py(lat) - 0.5, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return (dem(i, j) * (1 - u) + dem(i + 1, j) * u) * (1 - v) + (dem(i, j + 1) * (1 - u) + dem(i + 1, j + 1) * u) * v; };
const h = new Float32Array(W * H);
// Copernicus GLO-30 (30 m, EGM2008): eski Mapzen/SRTM karosundan daha yeni ve tutarlı
{ const f = fs.readFileSync(".indir/dem/glo30.tif"), im = await (await fromArrayBuffer(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength))).getImage(), w = im.getWidth(), hh = im.getHeight(), bb = im.getBoundingBox(), a = (await im.readRasters())[0];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const la = LAT0 - (GZ + j * G) / KZ, lo = LON0 + (GX + i * G) / KX, u = ((lo - bb[0]) / (bb[2] - bb[0])) * w - 0.5, v = ((bb[3] - la) / (bb[3] - bb[1])) * hh - 0.5, x = u | 0, y = v | 0, p = u - x, q = v - y; h[j * W + i] = (a[y * w + x] * (1 - p) + a[y * w + x + 1] * p) * (1 - q) + (a[(y + 1) * w + x] * (1 - p) + a[(y + 1) * w + x + 1] * p) * q; } }
// Kıyıya uzaklık: OSM'de kara kıyı çizgisinin solunda kalır
// Kıyı çizgisi iskelenin çevresini dolaşıyorsa o parça alınmaz: iskele kumsal değildir
const iskKose = new Set(osm.filter((e) => e.type === "way" && e.tags?.man_made === "pier" && e.geometry).flatMap((e) => e.geometry.filter(Boolean).map((q) => xz(q.lat, q.lon).map((v) => v.toFixed(1)).join()))), iskMi = (a) => iskKose.has(a.map((v) => v.toFixed(1)).join());
const coast = []; for (const e of osm) if (e.type === "way" && e.tags?.natural === "coastline") { const l = line(e), isk = l.map(iskMi); let o = -1; isk.slice().forEach((v, i) => { if (!v) return; if (o >= 0 && i - o > 1 && i - o < 9 && l.slice(o, i).every((q) => Math.hypot(q[0] - l[o][0], q[1] - l[o][1]) < 60)) isk.fill(true, o, i); o = i; }); /* iskele ucundaki yapının köşeleri */ for (let i = 1; i < l.length; i++) if (!(isk[i - 1] && isk[i])) coast.push([...l[i - 1], ...l[i]]); }
const NEAR = 300, best = new Float32Array(W * H).fill(1e9), sign = new Int8Array(W * H);
for (const [ax, az, bx, bz] of coast) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, c = (v, o, m) => Math.max(0, Math.min(m - 1, Math.round((v - o) / G)));
  for (let j = c(Math.min(az, bz) - NEAR, GZ, H); j <= c(Math.max(az, bz) + NEAR, GZ, H); j++) for (let i = c(Math.min(ax, bx) - NEAR, GX, W); i <= c(Math.max(ax, bx) + NEAR, GX, W); i++) {
    const x = GX + i * G, z = GZ + j * G, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez, k = j * W + i;
    // Köşede eşit uzaklık: dik uzaklığı büyük olan parça doğru yanı söyler
    const cr = dx * (z - az) - dz * (x - ax), perp = Math.abs(cr) / Math.sqrt(L2);
    if (d < best[k] - 0.01 || (d < best[k] + 0.01 && perp > (best.p?.[k] || 0))) { best[k] = Math.min(d, best[k]); (best.p ||= {})[k] = perp; sign[k] = cr < 0 ? 1 : -1; }
  }
}
// Kıyıdan uzakta işaret taşarak yayılır
const kuyruk = []; for (let k = 0; k < W * H; k++) if (sign[k]) kuyruk.push(k);
for (let q = 0; q < kuyruk.length; q++) { const k = kuyruk[q], i = k % W; for (const m of [i ? k - 1 : -1, i < W - 1 ? k + 1 : -1, k - W, k + W]) if (m >= 0 && m < W * H && !sign[m]) { sign[m] = sign[k]; kuyruk.push(m); } }
let sea = 0;
/** Yüzey modelinden bina ve ağaç kabarıklığı ayıklanır, sonra kıyı OSM çizgisine tam oturtulur */
function araziBitir() {
  const kap = new Float32Array(W * H); for (const b of B) { const A = area(b.p), i0 = Math.floor((b.m[0] - GX) / G), j0 = Math.floor((b.m[1] - GZ) / G); for (let j = j0 - 1; j <= j0 + 2; j++) for (let i = i0 - 1; i <= i0 + 2; i++) if (i >= 0 && j >= 0 && i < W && j < H) kap[j * W + i] += A / 16; }
  const acik = (k) => sign[k] > 0 && kap[k] < G * G * 0.13, ham = Float32Array.from(h);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (sign[k] < 0 || acik(k)) continue; const l = []; for (let R = 1; R <= 7 && l.length < 5; R++) for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== R) continue; const x = i + a, y = j + b, m = y * W + x; if (x >= 0 && y >= 0 && x < W && y < H && acik(m)) l.push([ham[m], 1 / (a * a + b * b)]); } if (l.length) { l.sort((a, b) => a[0] - b[0]); const s = l.slice(0, Math.max(2, Math.ceil(l.length * 0.7))); let t = 0, w = 0; for (const [v, q] of s) { t += v * q; w += q; } h[k] = Math.min(ham[k], t / w); } }
  for (let tur = 0; tur < 2; tur++) { const o = Float32Array.from(h); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (sign[k] < 0) continue; let s = 0, w = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const m = k + b * W + a; if (sign[m] < 0) continue; const q = (a ? 1 : 2) * (b ? 1 : 2); s += o[m] * q; w += q; } h[k] = s / w; } }
  // Kıyıda işaretli uzaklıkla orantılı yükseklik: sıfır eğrisi kıyı çizgisinden geçer
  for (let k = 0; k < W * H; k++) { const d = best[k] < 1e9 ? Math.sqrt(best[k]) : 1e4; if (sign[k] < 0) { sea++; h[k] = -Math.min(12, d * 0.055); } else { const p = Math.max(0, Math.min(1, (d - 45) / 60)), kiyi = d * 0.045; h[k] = kiyi * (1 - p) + Math.max(h[k], 1.8) * p; if (p < 1) h[k] = Math.min(h[k], d * 0.055 + p * 60); } }
}
const ground = (x, z) => { const u = Math.max(0, Math.min(W - 1.001, (x - GX) / G)), v = Math.max(0, Math.min(H - 1.001, (z - GZ) / G)), i = u | 0, j = v | 0, k = j * W + i; return (h[k] * (1 - u + i) + h[k + 1] * (u - i)) * (1 - v + j) + (h[k + W] * (1 - u + i) + h[k + W + 1] * (u - i)) * (v - j); };

// ---- Yollar ----
const YOL = { motorway: 11, trunk: 10.5, primary: 9.5, secondary: 8.5, tertiary: 7.5, unclassified: 6.5, residential: 6.2, living_street: 5.5, trunk_link: 6, primary_link: 5.5, secondary_link: 5.5, tertiary_link: 5.5, service: 4.5, pedestrian: 6, footway: 2.4, cycleway: 2.4, path: 1.6, track: 3, steps: 2.4 };
// Oyunun geliştirici modunda elle girilen, yerinde doğrulanmış bilgiler
const DUZ = fs.existsSync("veri/duzeltme.json") ? JSON.parse(fs.readFileSync("veri/duzeltme.json")) : { yol: {}, bina: {} };
// Uydu görüntüsünden gözle okunanlar: yalnız OSM'de yazmayan bilgiyi doldurur, elle girilen düzeltme hepsinden önce gelir
const OKUMA = JSON.parse(fs.readFileSync("veri/uydu-okuma.json")), OKU = OKUMA.yol, SAHIL = OKUMA.sahil;
for (const e of osm) { const d = e.type === "way" && e.tags?.highway && OKU[e.id]; if (d) { if (d.serit && !e.tags.lanes) e.tags.lanes = String(d.serit); if (d.en && !e.tags.width) e.tags.width = String(d.en); } }
for (const e of osm) { const d = e.type === "way" && e.tags?.highway && DUZ.yol[e.id]; if (d) { if (d.serit) e.tags.lanes = String(d.serit); if (d.tekyon !== undefined) e.tags.oneway = d.tekyon ? "yes" : "no"; if (d.en) e.tags.width = String(d.en); } }
// Kaplama rengi yol boyunca değişiyorsa yol boylama göre parçalanır. 1 krem, 2 mavimsi gri, 3 kırmızımsı parke
for (let i = osm.length - 1; i >= 0; i--) { const e = osm[i], k = e.type === "way" && e.geometry && SAHIL.kaplama.filter((q) => q.yol === e.id); if (!k?.length) continue; const parca = []; for (let j = 1; j < e.geometry.length; j++) { const a = e.geometry[j - 1], b = e.geometry[j], lo = (a.lon + b.lon) / 2, q = k.find((q) => lo >= q.boylam[0] && lo < q.boylam[1]), r = q?.renk || 0; if (!parca.length || parca.at(-1).r !== r) parca.push({ r, en: q?.en, g: [a] }); parca.at(-1).g.push(b); } osm.splice(i, 1, ...parca.map((p) => ({ ...e, geometry: p.g, renk: p.r, tags: { ...e.tags, ...(p.en && !e.tags.width && { width: String(p.en) }) } }))); }
const yolEn = (t) => { const g = parseFloat(t.width), l = +t.lanes || 0; if (g > 1.5 && g < 40) return g; if (l && !/foot|cycle|path|steps|pedestrian|track/.test(t.highway)) return Math.max(l * 3.25 + (/trunk|primary/.test(t.highway) ? 1 : 0.4), 3.6); return YOL[t.highway]; };
const names = [], nameId = new Map(), nid = (s) => { if (!s) return -1; if (!nameId.has(s)) nameId.set(s, names.push(s) - 1); return nameId.get(s); };
const kesim = new Map(), KG = 50, roadGrid = new Map(), RG = 20; let km = 0, seg = 0;
for (const e of osm) {
  const t = e.tags || {}; if (e.type !== "way" || !YOL[t.highway] || t.area === "yes" || t.tunnel === "yes") continue;
  const lanes = +t.lanes || 0, w = yolEn(t);
  const kind = /foot|cycle|path|steps|pedestrian/.test(t.highway) ? 2 : t.highway === "track" ? 3 : /trunk|primary|secondary|motorway/.test(t.highway) ? 0 : 1;
  const src = line(e), p = [src[0]]; for (let i = 1; i < src.length; i++) { const a = src[i - 1], b = src[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / 40)); for (let s = 1; s <= k; s++) p.push([a[0] + ((b[0] - a[0]) * s) / k, a[1] + ((b[1] - a[1]) * s) / k]); km += L / 1000; }
  let cur = null, run = null;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], g = tile((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    if (g !== cur || !run) { cur = g; run = g && { k: kind, w: r1(w), o: t.oneway === "yes" ? 1 : 0, n: nid(t.name), s: lanes, id: e.id, ...(t.highway === "cycleway" && { b: 1 }), ...(e.renk && { c: e.renk }), p: [r1(a[0] - g.i * T), r1(a[1] - g.j * T)] }; if (run) g.y.push(run); }
    if (run) { run.p.push(r1(b[0] - g.i * T), r1(b[1] - g.j * T)); seg++; }
    if (kind < 2 && t.bridge !== "yes") { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 0.05) { const e = w / 2 + 1.6, ux = ((b[0] - a[0]) / L), uz = ((b[1] - a[1]) / L), nx = -uz * e, nz = ux * e, o = 1.5, q = [[a[0] - ux * o + nx, a[1] - uz * o + nz], [a[0] - ux * o - nx, a[1] - uz * o - nz], [b[0] + ux * o - nx, b[1] + uz * o - nz], [b[0] + ux * o + nx, b[1] + uz * o + nz]]; const k = `${Math.floor((a[0] + b[0]) / 2 / KG)}_${Math.floor((a[1] + b[1]) / 2 / KG)}`; (kesim.get(k) || kesim.set(k, []).get(k)).push(q); } }
    if (kind < 3) for (let s = 0, L = Math.hypot(b[0] - a[0], b[1] - a[1]); s <= L; s += 8) { const x = a[0] + ((b[0] - a[0]) * s) / (L || 1), z = a[1] + ((b[1] - a[1]) * s) / (L || 1), q = `${Math.floor(x / RG)}_${Math.floor(z / RG)}`; (roadGrid.get(q) || roadGrid.set(q, []).get(q)).push([x, z, w, kind]); }
  }
}
const nearRoad = (x, z, R) => { let b = [1e9, 9, 0]; const c = Math.ceil(R / RG), i = Math.floor(x / RG), j = Math.floor(z / RG); for (let a = -c; a <= c; a++) for (let d = -c; d <= c; d++) for (const q of roadGrid.get(`${i + a}_${j + d}`) || []) { const m = Math.hypot(q[0] - x, q[1] - z) - q[2] / 2; if (m < b[0]) b = [m, q[3], q[2]]; } return b; };

// ---- Binalar: OSM'de olan OSM'den, gerisi Microsoft'un uydudan çıkardığı izlerden ----
const B = [], elle = Object.entries(DUZ.bina).map(([k, v]) => [xz(...k.split(",").map(Number)), v.kat]), cell = new Map(), dolu = new Map(), CG = 60, put = (p, o) => { const m = mid(p); (cell.get(`${Math.floor(m[0] / CG)}_${Math.floor(m[1] / CG)}`) || cell.set(`${Math.floor(m[0] / CG)}_${Math.floor(m[1] / CG)}`, []).get(`${Math.floor(m[0] / CG)}_${Math.floor(m[1] / CG)}`)).push(p); B.push({ p, m, ...o }); const k = (p.kt ||= kutuOf(p)), I = Math.floor(m[0] / CG), J = Math.floor(m[1] / CG); for (let i = Math.floor(k[0] / 20); i <= Math.floor(k[1] / 20); i++) for (let j = Math.floor(k[2] / 20); j <= Math.floor(k[3] / 20); j++) { const n = i * 1e5 + j; (dolu.get(n) || dolu.set(n, []).get(n)).push([p, I, J]); } };
const clean = (p) => { p = p.slice(); const a = p[0], b = p.at(-1); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3) p.pop(); for (let k = p.length - 1; k >= 0 && p.length > 3; k--) { const q = p[(k - 1 + p.length) % p.length], s = p[(k + 1) % p.length], c = p[k], L = Math.hypot(s[0] - q[0], s[1] - q[1]) || 1; if (Math.abs((s[0] - q[0]) * (c[1] - q[1]) - (s[1] - q[1]) * (c[0] - q[0])) / L < 0.25) p.splice(k, 1); } return area(p) < 0 ? p.reverse() : p; };
let skipped = 0, kesilen = 0;
// OSM'de olmayan bina ikinci kaynaktan gelir; OSM binasıyla alanının %12'sinden fazlası çakışan alınmaz
const cakisir = (p, m) => { const A = area(p), i = Math.floor(m[0] / CG), j = Math.floor(m[1] / CG); let s = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of cell.get(`${i + a}_${j + b}`) || []) { if (Math.max(...q.map((v) => v[0])) < Math.min(...p.map((v) => v[0])) || Math.min(...q.map((v) => v[0])) > Math.max(...p.map((v) => v[0])) || Math.max(...q.map((v) => v[1])) < Math.min(...p.map((v) => v[1])) || Math.min(...q.map((v) => v[1])) > Math.max(...p.map((v) => v[1]))) continue; try { for (const [d] of kirp.intersection([p], [q])) s += Math.abs(area(d)); } catch { return true; } if (s > A * 0.12) return true; } return false; };
for (const e of osm) { const t = e.tags || {}; if (e.type !== "way" || !t.building || /roof|ruins|construction/.test(t.building)) continue; const p = clean(line(e)); if (p.length < 3 || area(p) < 12) continue; put(p, { ms: 0, h: parseFloat(t.height) || (parseFloat(t["building:levels"]) || 0) * 3.05, tip: t.building, ad: t.name, amac: t.amenity, id: e.id }); }
const osmN = B.length; let sahte = 0; const iskOn = osm.filter((e) => e.type === "way" && /^(pier|breakwater|groyne)$/.test(e.tags?.man_made || "") && e.geometry).map(line); const plajOn = osm.filter((e) => e.type === "way" && e.tags?.natural === "beach" && e.geometry).map(line);
const iskeleyeBinen = (p, l) => { const X = p.map((v) => v[0]), Z = p.map((v) => v[1]), lX = l.map((v) => v[0]), lZ = l.map((v) => v[1]); if (Math.max(...X) < Math.min(...lX) || Math.min(...X) > Math.max(...lX) || Math.max(...Z) < Math.min(...lZ) || Math.min(...Z) > Math.max(...lZ)) return false; try { return kirp.intersection([p], [l]).length > 0; } catch { return false; } };
const taken = (m) => { const i = Math.floor(m[0] / CG), j = Math.floor(m[1] / CG); for (const [q, a, b] of dolu.get(Math.floor(m[0] / 20) * 1e5 + Math.floor(m[1] / 20)) || []) if (Math.abs(a - i) < 3 && Math.abs(b - j) < 3 && inside(q, m[0], m[1])) return true; return false; };
for (const s of (fs.existsSync(".indir/ms.csv.gz") ? zlib.gunzipSync(fs.readFileSync(".indir/ms.csv.gz")).toString() : "").split("\n")) {
  if (!s) continue; const c = JSON.parse(s).geometry.coordinates[0], [lo, la] = c[0]; if (lo < BOX[1] || lo > BOX[3] || la < BOX[0] || la > BOX[2]) continue;
  const p = clean(c.map(([lon, lat]) => xz(lat, lon))); if (p.length < 3 || area(p) < 20) continue;
  if (taken(mid(p)) || cakisir(p, mid(p))) { skipped++; continue; }
  // Kıyı çizgisinin denizinde ya da iskelenin üstünde kalan iz: iskele, tekne, dubadır
  { const [x, z] = mid(p), i = Math.round((x - GX) / G), j = Math.round((z - GZ) / G); if (sign[j * W + i] < 0 || iskOn.some((l) => l.some((a) => inside(p, a[0], a[1])) || (l.length > 3 && (inside(l, x, z) || iskeleyeBinen(p, l))))) { sahte++; continue; } }
  if (area(p) < 400 && ((roadGrid.get(`${Math.floor(mid(p)[0] / RG)}_${Math.floor(mid(p)[1] / RG)}`) || []).some((q) => q[3] === 2 && inside(p, q[0], q[1])) || plajOn.some((b) => inside(b, ...mid(p))))) { sahte++; continue; }
  put(p, { h: 0, tip: "ms", ms: 1 });
}
// Binanın içinden yol geçiyorsa yol payı kesilir, kalan parçalar ayrı bina olur
for (let q = B.length - 1; q >= 0; q--) {
  const b = B[q], xs = b.p.map((v) => v[0]), zs = b.p.map((v) => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), l = [];
  for (let i = Math.floor((x0 - 45) / KG); i <= Math.floor((x1 + 45) / KG); i++) for (let j = Math.floor((z0 - 45) / KG); j <= Math.floor((z1 + 45) / KG); j++) for (const y of kesim.get(`${i}_${j}`) || []) if (Math.max(...y.map((v) => v[0])) > x0 && Math.min(...y.map((v) => v[0])) < x1 && Math.max(...y.map((v) => v[1])) > z0 && Math.min(...y.map((v) => v[1])) < z1) l.push([y]);
  if (!l.length) continue;
  let s; try { s = kirp.difference([b.p], ...l); } catch { continue; }
  if (s.length === 1 && Math.abs(Math.abs(area(s[0][0])) - area(b.p)) < 0.5) continue;
  kesilen++; B.splice(q, 1);
  for (const [dis] of s) { const p = clean(dis); if (p.length > 2 && area(p) > 28) B.push({ ...b, p, m: mid(p) }); }
}
araziBitir();
// Yoğunluk: 250 m içindeki bina alanı, yüksekliği bilinmeyen binaların kat tahminine girer
const D = 125, yog = new Map(); for (const b of B) { b.al = area(b.p); const k = `${Math.floor(b.m[0] / D)}_${Math.floor(b.m[1] / D)}`; yog.set(k, (yog.get(k) || 0) + b.al); }
const dens = (m) => { let s = 0; const i = Math.floor(m[0] / D), j = Math.floor(m[1] / D); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += yog.get(`${i + a}_${j + b}`) || 0; return s / (9 * D * D); };
for (const [m, kat] of elle) { const b = B.find((q) => inside(q.p, ...m)); if (b) b.h = kat * 3.05; else console.warn("Düzeltmedeki bina bulunamadı", m); }
// Çatı rengi: Sentinel-2 gerçek renk görüntüsünün bina ortasındaki pikseli (10 m). 1 kiremit, 2 gri, 3 beyaz, 4 mavi, 5 yeşil, 6 koyu, 0 seçilemedi
const UY = execFileSync(FF, ["-v", "error", "-i", ".indir/uydu.jpg", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 6e7 }), catiSay = {};
const catiRenk = (b) => { if (b.al < 150) return 0; const u = Math.round(((b.m[0] - X0) / (X1 - X0)) * 4096 - 0.5), v = Math.round(((b.m[1] - Z0) / (Z1 - Z0)) * 3296 - 0.5), i = (v * 4096 + u) * 3, r = UY[i], g = UY[i + 1], m = UY[i + 2], L = (r + g + m) / 3, k = r / g; return k >= 1.45 ? 1 : Math.min(r, g, m) > 185 ? 3 : m >= g * 0.97 && k <= 1.03 ? 4 : g > r * 1.05 && g > m * 1.08 ? 5 : L < 85 && k < 1.25 ? 6 : k <= 1.2 ? 2 : 0; };
// Atakum'da büyük bina okul, hastane ya da sitedir; sac cephe yalnız sanayi etiketli binada
let known = 0, sahilBina = 0; const CATIY = OKUMA.catiYer.map(([a, b, c]) => [...xz(a, b), c]);
const kiyiN = coast.map((c) => [c[0], c[1]]), kiyiya = (m) => { let e = 1e9; for (const [x, z] of kiyiN) { const d = (x - m[0]) ** 2 + (z - m[1]) ** 2; if (d < e) e = d; } return Math.sqrt(e); };
// Kumsaldaki ve kıyısındaki küçük yapılar büfe, tuvalet, cankurtaran kulübesidir: uydudaki örneklerin hepsi tek katlı ve düz çatılı
const tesis = osm.filter((e) => e.tags?.man_made === "wastewater_plant" && e.geometry && plajOn.some((p) => p.some((q) => Math.hypot(q[0] - line(e)[0][0], q[1] - line(e)[0][1]) < 60))).map(line);
const kumda = (b) => b.al < 900 && tesis.concat(plajOn).some((p) => inside(p, ...b.m) || p.some((c, i) => { const a = p[(i || p.length) - 1], dx = c[0] - a[0], dz = c[1] - a[1], t = Math.max(0, Math.min(1, ((b.m[0] - a[0]) * dx + (b.m[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(b.m[0] - a[0] - dx * t, b.m[1] - a[1] - dz * t) < 14; })); const TIP = { mosque: 3, industrial: 2, warehouse: 2, hangar: 2, retail: 2 };
for (const b of B) {
  const g = tile(...b.m); if (!g) continue; let H = b.h, bilinen = H > 0 ? 200 : 0, tip = TIP[b.tip] || (b.amac === "place_of_worship" ? 3 : 0);
  const kum = !H && !tip && (OKUMA.bina[b.id]?.kat === 1 || kumda(b)); if (H > 0) known++; else if (kum) { H = 3.4; sahilBina++; } else {
    const d = dens(b.m), r = nearRoad(b.m[0], b.m[1], 40), v = rnd();
    if (tip === 3) H = 9; else if (b.al > 1400) { H = 7 + v * 4; if (kural(...b.m).buyukBinaSanayi) tip = 2; } else if (b.al < 70) H = 3.1 * (1 + (v > 0.6)); else {
      let k = 1.4 + d * 13 + (r[1] === 0 ? 1.6 : 0) + (b.al > 220 ? 1.4 : 0) + (v - 0.5) * 2.6; H = Math.max(1, Math.min(10, Math.round(k))) * 3.05;
      // Atakum'un sahil ile tramvay arası: fotoğraflarda apartmanlar 4-6 katlı. Kat sayısı yine tahmindir, aralığı fotoğraftan
      const kk = kural(...b.m).kiyiKat; if (kk.length && b.al > 130) { const u = kiyiya(b.m), q = kk.find((q) => u < q.uzak); if (q) H = Math.min(H, (q.taban + Math.floor(v * q.oynama)) * 3.05); }
    }
  }
  if (!tip) tip = H > 10 || b.al > 1400 ? 0 : 1; // 0 apartman, 1 ev, 2 düz/sanayi, 3 cami
  let lo = 1e9, hi = -1e9; for (const q of b.p) { const y = ground(...q); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  // Kod: birler tür, onlar işletme, yüzler kaynak (1 Microsoft izi) + 2 yüksekliği bilinen, binler çatı rengi
  const okB = OKUMA.bina[b.id], cr = CATIY.find((q) => Math.abs(q[0] - b.m[0]) < 5 && Math.abs(q[1] - b.m[1]) < 5)?.[2] || okB?.cati || (kum ? 3 : catiRenk(b)); catiSay[cr] = (catiSay[cr] || 0) + 1;
  g.b.push(b.veri = [cr * 1000 + tip + (b.ms ? 100 : 0) + bilinen, r1(H), r1(lo), r1(hi), b.ad ? nid(b.ad) : -1, ...b.p.flatMap((q) => [r1(q[0] - g.i * T), r1(q[1] - g.j * T)])]);
}

// ---- Meydanlar (0), otoparklar (1), sahalar (2) ----
for (const e of osm) { const t = e.tags || {}, tur = t.highway === "pedestrian" || t.place === "square" || (t.highway === "footway" && t.area === "yes") ? 0 : t.amenity === "parking" && !/underground|multi/.test(t.parking || "") ? 1 : t.leisure === "pitch" ? (/basketball|tennis|volleyball|skate/.test(t.sport || "") || /asphalt|concrete|tartan|acrylic|hard/.test(t.surface || "") ? 6 : 2) : -1; if (e.type !== "way" || tur < 0 || !e.geometry) continue; const l = line(e), a = l[0], b = l.at(-1); if (l.length < 4 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5 || (tur === 0 && t.area !== "yes" && !t.place)) continue; const p = clean(l), g = tile(...mid(p)); if (g && area(p) > 30) g.p.push([SAHIL.krem.includes(e.id) ? 7 : tur, ...p.flatMap((q) => [r1(q[0] - g.i * T), r1(q[1] - g.j * T)])]); }

// ---- Ağaçlar: haritadakiler + park, orman ve mezarlık alanlarına serpilenler ----
let real = 0, spread = 0, olculen = 0; const AG = fs.existsSync(".indir/agac.bin") && { ...JSON.parse(fs.readFileSync(".indir/agac.json")), a: fs.readFileSync(".indir/agac.bin") };
const MER = 20037508.342789244, agLL = (x, z) => { const la = LAT0 - z / KZ, lo = LON0 + x / KX; return [((lo * MER) / 180 - AG.x0) / AG.px, (AG.y0 - (Math.log(Math.tan(((90 + la) * Math.PI) / 360)) / Math.PI) * MER) / AG.px]; }, agVar = (x, z) => { if (!AG) return false; const [u, v] = agLL(x, z); return u > 0 && v > 0 && u < AG.G && v < AG.K; }; const free = (x, z) => nearRoad(x, z, 12)[0] > 1.2 && !taken([x, z]) && ground(x, z) > 0.8, tree = (x, z, s) => { const g = tile(x, z); if (g) g.a.push(r1(x - g.i * T), r1(z - g.j * T), s); };
for (const e of osm) { if (e.type === "node" && e.tags?.natural === "tree") { tree(...xz(e.lat, e.lon), 1); real++; } }
const SIK = { park: 260, forest: 90, wood: 90, cemetery: 200, garden: 200, orchard: 90, scrub: 200 };
for (const e of osm) { const t = e.tags || {}, s = SIK[t.leisure] || SIK[t.landuse] || SIK[t.natural]; if (e.type !== "way" || !s || !e.geometry) continue; const p = line(e), A = Math.abs(area(p)), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), ax = Math.min(...xs), bx = Math.max(...xs), az = Math.min(...zs), bz = Math.max(...zs); for (let k = 0, m = Math.min(9000, ((bx - ax) * (bz - az)) / s); k < m; k++) { const x = ax + rnd() * (bx - ax), z = az + rnd() * (bz - az); if (inside(p, x, z) && !agVar(x, z) && free(x, z)) { tree(x, z, s < 100 ? 2 : 1); spread++; } } }
// Cadde kenarı ağaçları (gerçek yerleri bilinmiyor, seyrek serpilir)
for (const [, l] of roadGrid) for (const q of l) if (q[3] === 0 && rnd() < 0.1) { const a = rnd() * 6.28, x = q[0] + Math.cos(a) * (q[2] / 2 + 2.6), z = q[1] + Math.sin(a) * (q[2] / 2 + 2.6); if (!agVar(x, z) && free(x, z)) { tree(x, z, 1); spread++; } }

// Uydudaki taç yolun üstüne sarkabilir: gövde en çok 4 m kaydırılıp yol kenarına alınır
const YI = 24, yolSeg = new Map(); for (const e of osm) { const t = e.tags || {}; if (e.type !== "way" || !e.geometry || t.tunnel === "yes" || t.area === "yes" || !(YOL[t.highway] || t.railway === "tram")) continue; const w = (t.railway ? 3 : yolEn(t)) / 2, l = line(e); for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; for (let p = Math.floor((Math.min(a[0], b[0]) - 14) / YI); p <= Math.floor((Math.max(a[0], b[0]) + 14) / YI); p++) for (let q = Math.floor((Math.min(a[1], b[1]) - 14) / YI); q <= Math.floor((Math.max(a[1], b[1]) + 14) / YI); q++) { const k = `${p}_${q}`; (yolSeg.get(k) || yolSeg.set(k, []).get(k)).push([...a, ...b, w]); } } }
const yolYak = (x, z) => { let en = null; for (const [a, b, c, d, w] of yolSeg.get(`${Math.floor(x / YI)}_${Math.floor(z / YI)}`) || []) { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))), ex = x - a - dx * t, ez = z - b - dz * t, D = Math.hypot(ex, ez) - w; if (!en || D < en[0]) en = [D, ex, ez, w]; } return en; }, yolIci = (x, z, pay) => (yolYak(x, z)?.[0] ?? 9) < pay;
const kenara = (x, z) => { const y = yolYak(x, z); if (!y || y[0] >= 0.5) return [x, z]; const L = Math.hypot(y[1], y[2]), it = 0.8 - y[0]; return L < 0.05 || it > 4 ? [x, z] : [x + (y[1] / L) * it, z + (y[2] / L) * it]; };
if (AG) { // Tepe noktaları: çevresinin en yükseği olan 3 m üstü pikseller. Yükseklik metre olarak yazılır (3 ve üstü)
  const { G: w, K: hh, a, px: P } = AG, m2 = P * Math.cos(((SEHIR.agacEnlem ?? LAT0) * Math.PI) / 180), izg = new Map();
  // Tepe araması yalnız örtü verisi değişince yapılır, sonucu .indir/agac-tepe.json içinde saklanır
  const TP = ".indir/agac-tepe.json", taze = fs.existsSync(TP) && fs.statSync(TP).mtimeMs > fs.statSync(".indir/agac.bin").mtimeMs; let aday = taze ? JSON.parse(fs.readFileSync(TP)) : null;
  if (!aday) { aday = []; for (let v = 3; v < hh - 3; v++) for (let u = 3; u < w - 3; u++) { const q = a[v * w + u]; if (q < 2 || q > 30) continue; let top = true, s = 0, n = 0; for (let b = -3; b <= 3 && top; b++) for (let c = -3; c <= 3; c++) { const k = a[(v + b) * w + u + c]; if (k > q) { top = false; break; } if (k >= 1) n++; s += k; } if (top && n > 5) aday.push([q + s / 1000, u, v, q]); }
  aday.sort((p, q) => q[0] - p[0]); fs.writeFileSync(TP, JSON.stringify(aday)); }
  const kentM = new Map(), kentte = (x, z) => { const k = Math.floor(x / 10) * 1e5 + Math.floor(z / 10); let v = kentM.get(k); if (v === undefined) kentM.set(k, (v = nearRoad(Math.floor(x / 10) * 10 + 5, Math.floor(z / 10) * 10 + 5, 45)[0] < 45)); return v; };
  for (const [, u, v, q] of aday) { const lo = ((AG.x0 + (u + 0.5) * P) * 180) / MER, la = (Math.atan(Math.exp(((AG.y0 - (v + 0.5) * P) / MER) * Math.PI)) * 360) / Math.PI - 90, [xh, zh] = xz(la, lo), [x, z] = kenara(xh, zh), D = kentte(xh, zh) ? Math.max(3.2, q * 0.55) : 11, i = Math.floor(x / 10), j = Math.floor(z / 10); let ok = true; for (let b = -1; b <= 1 && ok; b++) for (let c = -1; c <= 1; c++) if ((izg.get(`${i + b}_${j + c}`) || []).some((t) => Math.hypot(t[0] - x, t[1] - z) < D)) { ok = false; break; } if (!ok) continue; if (yolIci(x, z, 0.35) || taken([x, z]) || ground(x, z) < 0.3) continue; (izg.get(`${i}_${j}`) || izg.set(`${i}_${j}`, []).get(`${i}_${j}`)).push([x, z]); tree(x, z, Math.max(3, q)); olculen++; }
}
// ---- Plaj (3) ve çim alanlar (4) ----
const plaj = [];
for (const e of osm) { const t = e.tags || {}, tur = t.natural === "beach" ? 3 : t.landuse === "greenfield" && e.geometry && plajOn.some((p) => p.some((q) => Math.hypot(q[0] - mid(line(e))[0], q[1] - mid(line(e))[1]) < 90)) ? 4 : /grass|recreation_ground/.test(t.landuse || "") || /^(park|garden)$/.test(t.leisure || "") || t.natural === "grassland" ? 4 : 0; if (e.type !== "way" || !tur || !e.geometry) continue; const l = line(e), a = l[0], b = l.at(-1); if (l.length < 4 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5) continue; const p = clean(l), g = tile(...mid(p)); if (!g || area(p) < 40) continue; g.p.push([tur, ...p.flatMap((q) => [r1(q[0] - g.i * T), r1(q[1] - g.j * T)])]); if (tur === 3) plaj.push(p); }
// ---- İskele ve mendirek (5): su üstünde düz tabla ----
let iskele = 0; for (const e of osm) { const t = e.tags || {}; if (e.type !== "way" || !/^(pier|breakwater|groyne)$/.test(t.man_made || "") || !e.geometry) continue; let l = line(e); const a = l[0], b = l.at(-1); if (l.length < 4 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5) { const w = (parseFloat(t.width) || 3) / 2, s = [], u = []; l.forEach((q, i) => { const o = l[Math.max(0, i - 1)], n = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(n[0] - o[0], n[1] - o[1]) || 1, x = (-(n[1] - o[1]) / L) * w, z = ((n[0] - o[0]) / L) * w; s.push([q[0] + x, q[1] + z]); u.unshift([q[0] - x, q[1] - z]); }); l = [...s, ...u]; } const p = clean(l), g = tile(...mid(p)); if (g && area(p) > 6) { g.p.push([5, ...p.flatMap((q) => [r1(q[0] - g.i * T), r1(q[1] - g.j * T)])]); iskele++; } }
// İskelenin OSM'de olmayan yan platformu: ortadaki alçak havuz dışarıda kalacak biçimde dört dikdörtgen
for (const k of SAHIL.iskele) if (k.yan) { const [x0, z0, x1, z1] = k.yan, [a, b, c, d] = k.havuz; for (const [p, q, r, s] of [[x0, z0, x1, b], [x0, b, a, d], [c, b, x1, d], [x0, d, x1, z1]]) { const g = tile((p + r) / 2, (q + s) / 2); if (g) g.p.push([5, ...[p, q, r, q, r, s, p, s].map((v, i) => r1(v - (i % 2 ? g.j : g.i) * T))]); } }
// ---- Donatı: [tür, x, z, yön]. 0 lamba, 1 tramvay direği, 2 bank, 3 şemsiye ve şezlong, 4 palmiye, 5 durak ----
const say = {}, tahmin = (tur, x, z, yon = 0) => { const g = tile(x, z); if (g) g.m.push(tur, r1(x - g.i * T), r1(z - g.j * T), Math.round(yon * 100) / 100); }, koy = (tur, x, z, yon = 0) => { const g = tile(x, z); if (g) { g.n.push(tur, r1(x - g.i * T), r1(z - g.j * T), Math.round(yon * 100) / 100); say[tur] = (say[tur] || 0) + 1; } };
const boyunca = (p, ara, fn, bas = ara / 2) => { let s = bas; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); for (; s < L; s += ara) fn(a[0] + (dx * s) / L, a[1] + (dz * s) / L, dx / L, dz / L); s -= L; } };
const plajda = (x, z) => plaj.some((p) => inside(p, x, z)), plajYakin = (x, z, R) => plaj.some((p) => p.some((q) => Math.hypot(q[0] - x, q[1] - z) < R)) || plajda(x, z);
let yanSay = 0;
for (const e of osm) {
  const t = e.tags || {}; if (e.type !== "way" || !t.highway || t.tunnel || t.bridge || t.area === "yes" || !e.geometry) continue;
  const w = YOL[t.highway], p = line(e), sahil = /pedestrian|footway|cycleway/.test(t.highway) && plajYakin(...mid(p), 90);
  if (/primary|secondary|tertiary|trunk$/.test(t.highway) && !/link/.test(t.highway)) boyunca(p, 32, (x, z, ux, uz) => { const y = yanSay++ % 2 && t.oneway !== "yes" ? -1 : 1, o = Math.max(w, (+t.lanes || 0) * 3.3) / 2 + 0.9, X = x - uz * o * y, Z = z + ux * o * y; if (nearRoad(X, Z, 12)[0] > 0.3 && !taken([X, Z])) tahmin(0, X, Z, Math.atan2(uz * y, -ux * y)); });
  if (sahil) { boyunca(p, 26, (x, z, ux, uz) => { const o = w / 2 + 0.7; if (!taken([x - uz * o, z + ux * o])) tahmin(0, x - uz * o, z + ux * o, Math.atan2(uz, -ux)); }); boyunca(p, 13, (x, z, ux, uz) => { const o = w / 2 + 1.8, X = x + uz * o, Z = z - ux * o; if (nearRoad(X, Z, 12)[0] > 0.8 && !taken([X, Z])) tahmin(yanSay++ % 3 ? 4 : 2, X, Z, Math.atan2(-uz, ux)); }, 5); }
}
for (const e of osm) if (e.type === "node" && e.tags?.amenity === "bench") { const [x, z] = xz(e.lat, e.lon); koy(2, x, z, ((+e.tags.direction || 0) * Math.PI) / 180); }
// Şemsiyeler plajın deniz tarafına kümeler hâlinde (yerleri gerçek değil)
for (const p of plaj) { const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); for (let x = Math.min(...xs); x < Math.max(...xs); x += 5) for (let z = Math.min(...zs); z < Math.max(...zs); z += 5) { const kume = Math.sin(x * 0.021 + z * 0.013) > 0.15; if (kume && rnd() < 0.62 && inside(p, x, z) && [[4, 0], [-4, 0], [0, 4], [0, -4]].every(([a, b]) => inside(p, x + a, z + b)) && ground(x, z) > 0.6 && nearRoad(x, z, 12)[0] > 2) tahmin(3, x + rnd(), z + rnd(), rnd() * 0.5); } }
// ---- Kaldırım: yolun iki yanında, kavşakta ve ray üstünde kesilir. [en, ...iç kenar]; kaldırım gidiş yönünün solunda ----
const YG = 24, yolK = new Map(), ekle = (a, b, w, tur) => { for (let i = Math.floor((Math.min(a[0], b[0]) - 14) / YG); i <= Math.floor((Math.max(a[0], b[0]) + 14) / YG); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - 14) / YG); j <= Math.floor((Math.max(a[1], b[1]) + 14) / YG); j++) { const k = `${i}_${j}`; (yolK.get(k) || yolK.set(k, []).get(k)).push([a[0], a[1], b[0], b[1], w / 2, tur]); } };
const yollar = []; for (const e of osm) { const t = e.tags || {}; if (e.type !== "way" || !e.geometry) continue; if (t.railway === "tram") { const p = line(e); for (let i = 1; i < p.length; i++) ekle(p[i - 1], p[i], 3, 2); continue; } if (!YOL[t.highway] || t.area === "yes" || t.tunnel === "yes" || /foot|cycle|path|steps|pedestrian|track/.test(t.highway)) continue; const w = r1(yolEn(t)), p = line(e), k = /trunk|primary|secondary|motorway/.test(t.highway) ? 0 : 1; for (let i = 1; i < p.length; i++) ekle(p[i - 1], p[i], w, k); if (w > 5 && t.bridge !== "yes") yollar.push([p, w, k]); }
const yolda = (x, z, pay) => (yolK.get(`${Math.floor(x / YG)}_${Math.floor(z / YG)}`) || []).some(([a, b, c, d, w]) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - dx * t, z - b - dz * t) < w + pay; });
// Yanında haritada çizili yaya ya da bisiklet yolu varsa o yana uydurma kaldırım konmaz
const yanY = new Map(); for (const e of osm) { const t = e.tags || {}; if (e.type !== "way" || !e.geometry || t.area === "yes" || t.tunnel === "yes" || !/^(footway|cycleway|pedestrian)$/.test(t.highway || "")) continue; const l = line(e); for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; for (let p = Math.floor((Math.min(a[0], b[0]) - 62) / YG); p <= Math.floor((Math.max(a[0], b[0]) + 62) / YG); p++) for (let q = Math.floor((Math.min(a[1], b[1]) - 62) / YG); q <= Math.floor((Math.max(a[1], b[1]) + 62) / YG); q++) { const k = `${p}_${q}`; (yanY.get(k) || yanY.set(k, []).get(k)).push([a, b, t.highway]); } } }
/** (x,z)'den n yönüne ışın: yola koşut yaya yollarına uzaklıklar */
const yanda = (x, z, nx, nz, R) => { const o = []; for (const [a, b, tur] of yanY.get(`${Math.floor(x / YG)}_${Math.floor(z / YG)}`) || []) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, pay = dx * nz - dz * nx; if (Math.abs(pay) / L < 0.8) continue; const d = (dx * (a[1] - z) - dz * (a[0] - x)) / pay, t = Math.abs(dx) > Math.abs(dz) ? (x + nx * d - a[0]) / dx : (z + nz * d - a[1]) / dz; if (d > 0 && d < R && t >= -0.02 && t <= 1.02) o.push([d, tur]); } return o; };
const SAHILAD = new RegExp(SEHIR.sahilYolu || "(?!)"), REFUJAD = new RegExp(SEHIR.refujluYol || "(?!)"); const sahilYolu = new Set(osm.filter((e) => SAHILAD.test(e.tags?.name || "") && e.geometry).map((e) => line(e)[0].join()));
// Atatürk Bulvarı'nda taşıt yolları arası ağaçlı çim refüjdür, kaldırım yoktur (üst geçitten çekilmiş fotoğraf, Commons "Atakum.jpg")
const ataYolu = (e) => REFUJAD.test(e.tags?.name || "") && e.geometry && e.geometry[0].lon < (SEHIR.refujDoguSinir ?? 180) && e.tags.bridge !== "yes", ataK = new Set(osm.filter(ataYolu).map((e) => line(e)[0].join()));
/** Yol kenarından n yönünde komşu taşıt yolunun kenarına uzaklık; yoksa 0 */
const refuj = (x, z, nx, nz, w) => { for (let d = 0.6; d < 17; d += 0.7) if (yolda(x + nx * (w + d), z + nz * (w + d), 0)) { while (d > 0.6 && yolda(x + nx * (w + d - 0.05), z + nz * (w + d - 0.05), 0)) d -= 0.05; return d < 1.6 ? 0 : d; } return 0; };
let kalM = 0, kalAtla = 0, refBord = 0; for (const [p0, w, k] of yollar) for (const p of [p0, p0.slice().reverse()]) {
  const en = k ? 1.6 : 2.4, q = []; let run = null; const biti = () => { if (run && run.length > 2) { const s = [run[0]]; for (let i = 1; i < run.length - 1; i++) { const a = s.at(-1), b = run[i], c = run[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / L > 0.06 || Math.hypot(b[0] - a[0], b[1] - a[1]) > 45) s.push(b); } s.push(run.at(-1)); const g = tile(...s[s.length >> 1]); if (g) { g.k.push([run.en, ...s.flatMap((v) => [r1(v[0] - g.i * T), r1(v[1] - g.j * T)])]); kalM += run.length * 2; } } run = null; };
  for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / 2)); for (let s = 0; s < n; s++) { const d = ((s + 0.5) * L) / n; q.push([a[0] + ux * d, a[1] + uz * d, uz, -ux]); } }
  for (const [x, z, nx, nz] of q) { const e = w / 2 + 0.02, X = x + nx * e, Z = z + nz * e; if (yanda(x, z, nx, nz, w / 2 + (nz < 0 && sahilYolu.has(p0[0].join()) ? 40 : 7)).length || false) { kalAtla += 2; biti(); } else if ((ataK.has(p[0].join()) || ataK.has(p.at(-1).join())) && refuj(x, z, nx, nz, w / 2)) { if (yolda(X + nx * 0.35, Z + nz * 0.35, 0)) { biti(); continue; } if (run && (run.en !== 0.3 || Math.hypot(run.at(-1)[0] - X, run.at(-1)[1] - Z) > 5)) biti(); (run ||= Object.assign([], { en: 0.3 })).push([X, Z]); refBord += 2; } else if (yolda(X + nx * 0.2, Z + nz * 0.2, 0.1) || yolda(X + nx * en, Z + nz * en, -0.1) || taken([X + nx * 0.8, Z + nz * 0.8])) biti(); else { if (run && (run.en !== en || Math.hypot(run.at(-1)[0] - X, run.at(-1)[1] - Z) > 5)) biti(); (run ||= Object.assign([], { en })).push([X, Z]); } } biti();
}
// ---- Sahil şeridi: yol, bisiklet yolu ve yürüyüş yolu arası çim; yürüyüş yolundan plaja kadar kum ya da çim ----
let cimM = 0; const alanP = osm.filter((e) => e.type === "way" && e.geometry && (e.tags?.place === "square" || e.tags?.amenity === "parking")).map(line).filter((p) => p.length > 3);
const kusak = (p, son, tur, guney = false) => { let r = []; const yaz = () => { for (let i = 0; i + 1 < r.length; i += 8) { const s = r.slice(i, i + 9), q = clean([...s.map((v) => v[0]), ...s.map((v) => v[1]).reverse()]), g = q.length > 2 && area(q) > 4 && tile(...mid(q)); if (g) g.p.push([tur(mid(q)), ...q.flatMap((v) => [r1(v[0] - g.i * T), r1(v[1] - g.j * T)])]); cimM += s.length * 3; } r = []; };
  for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue; let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; if (nz > 0 !== guney) (nx = -nx), (nz = -nz); const n = Math.max(1, Math.round(L / 3)); for (let s = 0; s <= n; s++) { const x = a[0] + ((b[0] - a[0]) * s) / n, z = a[1] + ((b[1] - a[1]) * s) / n, k = son(x, z, nx, nz); if (!k) { yaz(); continue; } const u = [x + nx * k[0], z + nz * k[0]], v = [x + nx * k[1], z + nz * k[1]]; if (r.length && (Math.hypot(r.at(-1)[1][0] - v[0], r.at(-1)[1][1] - v[1]) > 9 || (v[0] - r.at(-1)[1][0]) * (u[0] - r.at(-1)[0][0]) + (v[1] - r.at(-1)[1][1]) * (u[1] - r.at(-1)[0][1]) < 0)) yaz(); r.push([u, v]); } } yaz(); };
const engel = (x, z, nx, nz, a, b) => { for (let d = a; d <= b; d += 2.5) { const X = x + nx * d, Z = z + nz * d; if (yolda(X, Z, 0.3) || taken([X, Z]) || alanP.some((p) => inside(p, X, Z))) return true; } return false; };
for (const e of osm) if (e.type === "way" && e.geometry && SAHILAD.test(e.tags?.name || "") && e.tags.bridge !== "yes") { const w = yolEn(e.tags) / 2; kusak(line(e), (x, z, nx, nz) => { const y = yanda(x, z, nx, nz, 60); if (!y.length) return null; const yu = y.filter((q) => q[1] === "pedestrian"), b = Math.max(...(yu.length ? yu : y).map((q) => q[0])); return b < w + 1.5 || engel(x, z, nx, nz, w + 0.8, b - 1) ? null : [w + 0.05, b]; }, () => 4); }
const kumB = SAHIL.kumBoylam.map((lo) => xz(LAT0, lo)[0]);
for (const e of osm) if (e.type === "way" && e.geometry && SAHIL.yuruyus.includes(e.id)) kusak(line(e), (x, z, nx, nz) => { for (let d = 0.5; d < 32; d += 1.5) { const X = x + nx * d, Z = z + nz * d; if (plajda(X, Z)) return d < 2 || engel(x, z, nx, nz, 1, d) ? null : [0, d + 1]; } return null; }, (m) => (m[0] > kumB[0] && m[0] < kumB[1] ? 3 : 4));
// Bina önleri: ana caddelerde kaldırımdan binaya kadar parke kaplı (Atakum fotoğrafları). Kaplama gerçek, sınırı binadan hesaplanır
let onM = 0; for (const e of osm) { const t = e.tags || {}; if (e.type !== "way" || !e.geometry || !/^(primary|secondary|tertiary|trunk)$/.test(t.highway || "") || t.bridge === "yes" || t.tunnel === "yes" || !kural(...xz(e.geometry[0].lat, e.geometry[0].lon)).caddeParke) continue; const w = yolEn(t) / 2; for (const guney of [false, true]) kusak(line(e), (x, z, nx, nz) => { for (let d = w + 0.9; d < w + 27; d += 0.8) { const X = x + nx * d, Z = z + nz * d; if (yolda(X, Z, 0) || alanP.some((p) => inside(p, X, Z))) return null; if (taken([X, Z])) { if (d < w + 2) return null; onM += 3; return [w + 0.4, d + 0.4]; } } const ux = nz, uz = -nx, on = (s) => { for (const t of [4, 8, 12]) for (let d = w + 2; d < w + 27; d += 1.6) if (taken([x + ux * t * s + nx * d, z + uz * t * s + nz * d])) return d; return 0; }, a = on(1), b = on(-1); if (!a || !b) return null; onM += 3; return [w + 0.4, (a + b) / 2]; }, () => 0, guney); }
let refujM = 0, citM = 0; const refAgac = [], anaSeg = osm.filter((e) => e.type === "way" && ataYolu(e) && /primary|trunk/.test(e.tags.highway)).flatMap((e) => { const l = line(e), w = yolEn(e.tags) / 2; return l.slice(1).map((b, i) => [l[i], b, w]); });
const ataSeg = osm.filter((e) => e.type === "way" && ataYolu(e)).flatMap((e) => { const l = line(e), w = yolEn(e.tags) / 2; return l.slice(1).map((b, i) => [l[i], b, w]); }), segde = (S, x, z) => S.some(([a, b, w]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < w + 0.3; }), anaMi = (x, z) => segde(anaSeg, x, z);
for (const e of osm) if (e.type === "way" && ataYolu(e)) for (const guney of [false, true]) { const w = yolEn(e.tags) / 2, ana = /primary|trunk/.test(e.tags.highway); let s = 0, cit = [], bord = []; const bordYaz = () => { if (bord.length > 1) { const [a, b] = bord, ayni = (b[1] - a[1]) * -a[2] + -(b[0] - a[0]) * -a[3] > 0, l = (ayni ? bord : bord.slice().reverse()).map((v) => [v[0], v[1]]), g = tile(...l[l.length >> 1]); if (g) { g.k.push([0.3, ...l.flatMap((v) => [r1(v[0] - g.i * T), r1(v[1] - g.j * T)])]); refBord += bord.length * 3; } } bord = []; };
  const citYaz = () => { if (cit.length > 3) { const l = cit.map((_, i) => { const q = cit.slice(Math.max(0, i - 2), i + 3); return [0, 1].map((k) => q.reduce((t, v) => t + v[k], 0) / q.length); }); boyunca(l, 2, (x, z, ux, uz) => { const g = tile(x, z); if (g && !yolda(x, z, 0.25)) { g.n.push(14, Math.round((x - g.i * T) * 100) / 100, Math.round((z - g.j * T) * 100) / 100, Math.round(Math.atan2(-uz, ux) * 1000) / 1000); citM += 2; } }, 1); } cit = []; };
  kusak(line(e), (x, z, nx, nz) => { const d = refuj(x, z, nx, nz, w); s++; { const lo = LON0 + x / KX, X = x + nx * (w + d - 0.45), Z = z + nz * (w + d - 0.45); if (!ana || d < 1.8 || arada(SEHIR.refujCitsiz, lo) || anaMi(x + nx * (w + d + 0.8), z + nz * (w + d + 0.8))) citYaz(); else { if (cit.length && Math.hypot(cit.at(-1)[0] - X, cit.at(-1)[1] - Z) > 6) citYaz(); if (!cit.length || Math.hypot(cit.at(-1)[0] - X, cit.at(-1)[1] - Z) > 0.5) cit.push([X, Z]); } } if (!d || (guney && segde(ataSeg, x + nx * (w + d + 0.6), z + nz * (w + d + 0.6))) || taken([x + nx * (w + d / 2), z + nz * (w + d / 2)])) return null; /* güneyde kalan refüjü oradaki yol çizer */ refujM += 3; { const X = x + nx * (w + d - 0.02), Z = z + nz * (w + d - 0.02); if (segde(ataSeg, x + nx * (w + d + 0.6), z + nz * (w + d + 0.6))) bordYaz(); else { const q = bord.at(-1), L = q ? Math.hypot(q[0] - X, q[1] - Z) : 1; if (L > 6 || bord.length > 14) { bordYaz(); if (L <= 6) bord.push(q); } if (L > 0.5) bord.push([X, Z, nx, nz]); } } if (d > 1.8) refAgac.push([x + nx * (w + d / 2), z + nz * (w + d / 2), Math.atan2(nx, nz), s, /primary|trunk/.test(e.tags.highway), LON0 + x / KX]); return [w + 0.3, w + d - 0.25]; }, () => 11, guney); citYaz(); bordYaz(); }
for (const [x, z, yon, s, ana, lo] of refAgac) { if (yolda(x, z, 0.7)) continue; if (ana && s % 12 === 6) koy(10, x, z, yon); else if (s % 3 === 0) { if (arada(SEHIR.refujCitsiz, lo)) koy(4, x, z, s); else { const g = tile(x, z); if (g && !g.a.some((v, i) => i % 3 === 0 && Math.hypot(v - x + g.i * T, g.a[i + 1] - z + g.j * T) < 4)) g.a.push(r1(x - g.i * T), r1(z - g.j * T), (s % 9 === 0 ? 105 : 203.6) + (s % 5) * 0.5); } } }
// ---- Yürüyüş yolu donatısı (fotoğraflardan): kara tarafında çift kollu lamba, bank ve çöp kovası; deniz tarafında taş duvar ----
let duvarM = 0; const yazi = [];
for (const e of osm) if (e.type === "way" && e.geometry && SAHIL.yuruyus.includes(e.id)) { const l = line(e), w = yolEn(e.tags) / 2;
  const N = (ux, uz) => { let nx = uz, nz = -ux; if (nz > 0) (nx = -nx), (nz = -nz); return [nx, nz]; }, bos = (X, Z) => !yolIci(X, Z, 0.25) && !taken([X, Z]) && !alanP.some((p) => inside(p, X, Z));
  boyunca(l, 30, (x, z, ux, uz) => { const [nx, nz] = N(ux, uz), X = x - nx * (w + 0.7), Z = z - nz * (w + 0.7); if (bos(X, Z)) koy(9, X, Z, Math.atan2(nx, nz)); });
  boyunca(l, 30, (x, z, ux, uz) => { const [nx, nz] = N(ux, uz), X = x - nx * (w - 0.5), Z = z - nz * (w - 0.5); if (!taken([X, Z]) && !alanP.some((p) => inside(p, X, Z))) { koy(2, X, Z, Math.atan2(nx, nz)); koy(11, X + ux * 2, Z + uz * 2, 0); } }, 27);
  let r = [], s = 0; const yaz = () => { for (let i = 0; i + 1 < r.length; i += 10) { const q = r.slice(i, i + 11), g = q.length > 1 && tile(...q[0]); if (g) g.d.push(q.flatMap((v) => [r1(v[0] - g.i * T), r1(v[1] - g.j * T)])); duvarM += (q.length - 1) * 2; } r = []; };
  boyunca(l, 2, (x, z, ux, uz) => { const [nx, nz] = N(ux, uz), X = x + nx * (w + 0.35), Z = z + nz * (w + 0.35), lo = LON0 + X / KX; s++; if (arada(SEHIR.sahilCitsiz, lo) || s % 24 < 2 || !bos(X, Z) || !plajYakin(X, Z, 45)) yaz(); else { if (r.length && Math.hypot(r.at(-1)[0] - X, r.at(-1)[1] - Z) > 5) yaz(); r.push([X, Z]); } }); yaz();
  for (const y of SAHIL.yazi) { const o = xz(...y.kamera); let en = [1e9]; boyunca(l, 1, (x, z, ux, uz) => { const d = Math.hypot(x - o[0], z - o[1]); if (d < en[0]) en = [d, x, z, ux, uz]; }); if (en[0] < 40) { const [nx, nz] = N(en[3], en[4]), b = en[3] < 0 ? 1 : -1; yazi.push({ metin: y.metin, x: r1(en[1] + en[3] * b * y.ileri + nx * (w + y.yan)), z: r1(en[2] + en[4] * b * y.ileri + nz * (w + y.yan)), yon: +Math.atan2(-nx, -nz).toFixed(3) }); } } }
// ---- Uydudan okunan küçük yüzeyler, plaj yolları ve gölgelikler ----
for (const y of SAHIL.yuzey) { const o = xz(...y.merkez), q = y.nokta.map((v) => [o[0] + v[0], o[1] + v[1]]), p = area(q) < 0 ? q.reverse() : q, g = tile(...mid(p)); if (g) g.p.push([{ krem: 7, pembe: 8, golgelikBeyaz: 9, golgelikKahve: 10 }[y.tur], ...p.flatMap((v) => [r1(v[0] - g.i * T), r1(v[1] - g.j * T)])]); }
// ---- Uyduda görülen ağaç sıraları: sıra gerçek, ağaçların tek tek yeri yaklaşıktır ----
let siraAgac = 0; for (const s of SAHIL.agacSira) for (const e of osm) if (e.type === "way" && e.id === s.yol && e.geometry) boyunca(line(e), s.ara, (x, z, ux, uz) => { let nx = uz, nz = -ux; if (nz > 0) (nx = -nx), (nz = -nz); const X = x + nx * s.uzak, Z = z + nz * s.uzak, lo = LON0 + X / KX, g = tile(X, Z); if (!g || lo < s.boylam[0] || lo > s.boylam[1] || taken([X, Z]) || yolIci(X, Z, 0.5) || alanP.some((p) => inside(p, X, Z))) return; const a = X - g.i * T, b = Z - g.j * T; for (let i = 0; i < g.a.length; i += 3) if (Math.hypot(g.a[i] - a, g.a[i + 1] - b) < 3) return; g.a.push(r1(a), r1(b), 200 + s.boy + (siraAgac % 3) * 0.4); siraAgac++; });

// ---- Yaya geçidi [x, z, yön, yol eni], trafik ışığı (8), otobüs durağı (6), çöp kutusu (7) ----
const enYol = (x, z, R) => { let en = null; for (const s of yolK.get(`${Math.floor(x / YG)}_${Math.floor(z / YG)}`) || []) { if (s[5] > 1) continue; const [a, b, c, d] = s, dx = c - a, dz = d - b, L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / L / L)), D = Math.hypot(x - a - dx * t, z - b - dz * t); if (D < R && (!en || D < en.D)) en = { D, x: a + dx * t, z: b + dz * t, ux: dx / L, uz: dz / L, w: s[4] * 2 }; } return en; };
let gecit = 0; for (const e of osm) { const t = e.tags || {}; if (e.type !== "node") continue; const [x, z] = xz(e.lat, e.lon);
  if (t.highway === "crossing") { const y = enYol(x, z, 4), g = y && tile(y.x, y.z); if (g) { g.g.push([r1(y.x - g.i * T), r1(y.z - g.j * T), +Math.atan2(y.ux, y.uz).toFixed(3), r1(y.w)]); gecit++; } }
  if (t.highway === "traffic_signals" || t.crossing === "traffic_signals") { const y = enYol(x, z, 9); if (y) for (const s of [1, -1]) { const o = y.w / 2 + 0.6, X = y.x - y.uz * o * s - y.ux * 3 * s, Z = y.z + y.ux * o * s - y.uz * 3 * s; if (!yolda(X, Z, 0.2)) koy(8, X, Z, Math.atan2(-y.ux * s, -y.uz * s)); } }
  if (t.highway === "bus_stop") { const y = enYol(x, z, 14); if (y) { const s = (x - y.x) * -y.uz + (z - y.z) * y.ux < 0 ? -1 : 1, o = y.w / 2 + 1.9; const X = y.x - y.uz * o * s, Z = y.z + y.ux * o * s; if (!taken([X, Z]) && !yolda(X, Z, 0.7)) koy(6, X, Z, Math.atan2(y.uz * s, -y.ux * s)); } }
  if (/waste_basket|recycling/.test(t.amenity || "")) koy(7, x, z, 0);
}
// ---- Tramvay: OSM hat parçaları uç uca eklenir ----
const ray = osm.filter((e) => e.type === "way" && e.tags?.railway === "tram" && e.geometry).map(line), tk = (q) => `${Math.round(q[0])}_${Math.round(q[1])}`;
for (const p of ray) for (let i = 1, run = null, cur; i < p.length; i++) { const a = p[i - 1], b = p[i], g = tile((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (!g) { run = null; continue; } if (!run || g !== cur) { cur = g; run = [r1(a[0] - g.i * T), r1(a[1] - g.j * T)]; g.r.push(run); } run.push(r1(b[0] - g.i * T), r1(b[1] - g.j * T)); }
const hat = []; { const kalan = ray.filter((p) => p.length > 1).map((p) => p.slice()); while (kalan.length) { kalan.sort((a, b) => b.length - a.length); let c = kalan.shift(); for (let ok = true; ok; ) { ok = false; for (const bas of [false, true]) { const u = bas ? c[0] : c.at(-1), v = bas ? c[1] : c.at(-2); let en = null; kalan.forEach((q, i) => { for (const ters of [false, true]) { const d = ters ? q.slice().reverse() : q, s = bas ? d.at(-1) : d[0], n = bas ? d.at(-2) : d[1]; if (tk(s) !== tk(u)) continue; const co = ((u[0] - v[0]) * (n[0] - u[0]) + (u[1] - v[1]) * (n[1] - u[1])) / (Math.hypot(u[0] - v[0], u[1] - v[1]) * Math.hypot(n[0] - u[0], n[1] - u[1]) || 1); if (co > 0.7 && (!en || co > en.co)) en = { co, i, d }; } }); if (en) { kalan.splice(en.i, 1); c = bas ? en.d.slice(0, -1).concat(c) : c.concat(en.d.slice(1)); ok = true; } } } hat.push(c); } }
const boy = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), hatlar = hat.filter((p) => boy(p) > 1500).sort((a, b) => boy(b) - boy(a));
for (const p of ray) boyunca(p, 36, (x, z, ux, uz) => koy(1, x - uz * 2.1, z + ux * 2.1, Math.atan2(uz, -ux)));
const durak = osm.filter((e) => e.type === "node" && e.tags?.railway === "tram_stop").map((e) => [...xz(e.lat, e.lon).map(r1), nid(e.tags.name)]);
for (const [x, z] of durak) { let en = [1e9]; for (const p of ray) for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - x, p[i][1] - z); if (d < en[0]) en = [d, p[i], p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]]; } if (en[0] < 40) { const L = Math.hypot(en[2], en[3]) || 1, ux = en[2] / L, uz = en[3] / L; for (const y of [1, -1]) { const X = x - uz * 3.6 * y, Z = z + ux * 3.6 * y; if (!ray.some((p) => p.some((q, i) => i && ((a, b) => { const t = Math.max(0, Math.min(1, ((X - a[0]) * (b[0] - a[0]) + (Z - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1))); return Math.hypot(X - a[0] - (b[0] - a[0]) * t, Z - a[1] - (b[1] - a[1]) * t) < 2.4; })(p[i - 1], q)))) { koy(5, X, Z, Math.atan2(uz * y, -ux * y)); break; } } } }
// ---- Gerçek mekân adları: en yakın binanın yola bakan yüzüne tabela [x, z, nx, nz, en, ad, tür] ----
const MEKAN = { pharmacy: 1, supermarket: 2, convenience: 2, restaurant: 3, fast_food: 3, cafe: 4, ice_cream: 4, bakery: 5, bank: 6 }, kutu = new Map(); let tabela = 0;
for (const b of B) { const k = `${Math.floor(b.m[0] / 60)}_${Math.floor(b.m[1] / 60)}`; (kutu.get(k) || kutu.set(k, []).get(k)).push(b); }
// Liste arac/isletme.mjs'den gelir: OSM ve Overture birleşik, markaların resmî şubeleri önce, güncelliği doğrulanamayan eski kayıtlar atılmış
const mekan = (fs.existsSync(".indir/isletme-temiz.json") ? JSON.parse(fs.readFileSync(".indir/isletme-temiz.json")) : []).map((e) => [xz(e.lat, e.lon), e.ad, e.tur, e.g]), sade = (s) => s.toLocaleLowerCase("tr");
const gorulen = new Map(); let yersiz = 0;
for (const [m, ad, tur] of mekan) {
  const gk = `${sade(ad)}`, es = gorulen.get(gk) || []; if (es.some((q) => Math.hypot(q[0] - m[0], q[1] - m[1]) < 35)) continue;
  let en = null; const i = Math.floor(m[0] / 60), j = Math.floor(m[1] / 60);
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const b of kutu.get(`${i + a}_${j + c}`) || []) {
    const ic = inside(b.p, ...m); if (!ic && Math.hypot(b.m[0] - m[0], b.m[1] - m[1]) > 60) continue;
    for (let q = 0; q < b.p.length; q++) {
      const u = b.p[q], v = b.p[(q + 1) % b.p.length], dx = v[0] - u[0], dz = v[1] - u[1], L = Math.hypot(dx, dz); if (L < 3.4) continue;
      const w = Math.min(6, L - 0.5), nx = dz / L, nz = -dx / L, s0 = ((m[0] - u[0]) * dx + (m[1] - u[1]) * dz) / L;
      for (const kay of [0, 6.4, -6.4, 12.8, -12.8]) {
        const s = Math.max(w / 2 + 0.2, Math.min(L - w / 2 - 0.2, s0 + kay)), x = u[0] + (dx / L) * s, z = u[1] + (dz / L) * s, d = Math.hypot(x - m[0], z - m[1]); if (d > 26 && !ic) continue;
        const puan = d * (ic ? 0.6 : 1) + Math.min(30, nearRoad(x + nx * 3, z + nz * 3, 30)[0]) * 0.8; if (en && puan >= en.puan) continue;
        if ((b.tab || []).some((q) => Math.hypot(q[0] - x, q[1] - z) < (q[2] + w) / 2 + 0.2) || taken([x + nx * 2, z + nz * 2])) continue;
        en = { puan, x, z, nx, nz, w, b, yy: Math.max(ground(...u), ground(...v)) };
      }
    }
  }
  const g = en && en.puan < 45 && tile(...en.b.m); if (!g) { yersiz++; continue; }
  (en.b.tab ||= []).push([en.x, en.z, en.w]); es.push(m); gorulen.set(gk, es); if (Math.floor(en.b.veri[0] / 10) % 10 === 0) en.b.veri[0] += 10; // zemin katında işletme var
  g.s.push([r1(en.x - g.i * T), r1(en.z - g.j * T), +en.nx.toFixed(3), +en.nz.toFixed(3), r1(en.w), nid(ad), tur, r1(en.yy)]); tabela++;
}

// ---- Kafe ve lokanta önü: tente ve kaldırım masaları. İşletme gerçek; tente rengi ve masa sayısı temsilîdir ----
let masa = 0; for (const [k, g] of tiles) for (const [x, z, nx, nz, en, ad, tur, yy] of g.s) { if (tur !== 3 && tur !== 4) continue; const X = x + g.i * T, Z = z + g.j * T; if (!kural(X, Z).kafeMasasi || yolda(X + nx * 1.6, Z + nz * 1.6, 0)) continue; koy(13, X, Z, Math.atan2(nx, nz)); for (const a of en > 4 ? [-1.5, 1.5] : [0]) { const mx = X + nx * 2.2 + nz * a, mz = Z + nz * 2.2 - nx * a; if (!yolda(mx, mz, 0.9) && !taken([mx + nx, mz + nz]) && !taken([mx, mz])) { koy(12, mx, mz, Math.atan2(nx, nz)); masa++; } } }

// ---- Yaya üst geçitleri: yeri, boyu ve merdivenleri OSM'den; yüksekliği (yol 5,4 m, tramvay 6 m) ve korkuluğu tahmin.
// Haritada merdiveni olmayan uca yol boyunca temsilî merdiven konur ----
let ustGecit = 0, temsiliMerdiven = 0; { const ky = (g) => g.lat.toFixed(6) + g.lon.toFixed(6), merd = osm.filter((e) => e.type === "way" && e.geometry && e.tags?.highway === "steps");
  const yon3 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), kes = (a, b, c, d) => yon3(a, b, c) * yon3(a, b, d) < 0 && yon3(c, d, a) * yon3(c, d, b) < 0;
  const alt = osm.filter((e) => e.type === "way" && e.geometry && (/^(primary|secondary|tertiary|trunk)$/.test(e.tags?.highway || "") || e.tags?.railway === "tram")).map((e) => [e, line(e)]);
  for (const e of osm) { const t = e.tags || {}; if (e.type !== "way" || !e.geometry || t.bridge !== "yes" || !/^(footway|path|pedestrian|cycleway)$/.test(t.highway || "")) continue; const p = line(e);
    const a2 = alt.filter(([, q]) => q.some((c, j) => j && p.some((b, i) => i && kes(p[i - 1], b, q[j - 1], c)))), yolU = a2.find(([q]) => q.tags.highway), uc = [0, p.length - 1], ms = uc.map((i) => merd.filter((s) => s.geometry.some((g) => ky(g) === ky(e.geometry[i])))); if (!a2.length || (!yolU && !ms[0].length && !ms[1].length)) continue;
    const g = tile(...p[0]); if (!g) continue; const yer3 = ([x, z], y) => [r1(x - g.i * T), r1(y), r1(z - g.j * T)], ust = Math.max(...a2.flatMap(([, q]) => q.filter((c) => Math.hypot(c[0] - p[0][0], c[1] - p[0][1]) < 120).map((c) => ground(...c))), ...p.map((c) => ground(...c))) + (yolU ? 5.4 : 6), m = [];
    uc.forEach((i, n) => { const bas = p[i]; let l = ms[n].map((s) => { const q = line(s), k = s.geometry.findIndex((h) => ky(h) === ky(e.geometry[i])); return k > q.length / 2 ? q.slice(0, k + 1).reverse() : q.slice(k); }).filter((q) => q.length > 1);
      if (!l.length && yolU) { const ic = p[i ? i - 1 : 1], dx = bas[0] - ic[0], dz = bas[1] - ic[1], L = Math.hypot(dx, dz) || 1, s = [1, -1].map((k) => [k, [3, 7, 11].filter((d) => { const c = [bas[0] - (dz / L) * d * k, bas[1] + (dx / L) * d * k]; return taken(c) || yolda(...c, 0.5); }).length]).sort((a, b) => a[1] - b[1])[0]; l = [[bas, [bas[0] - (dz / L) * 11 * s[0], bas[1] + (dx / L) * 11 * s[0]]]]; temsiliMerdiven++; }
      for (const q of l) { let L = 0; const k = q.map((c, j) => (L += j ? Math.hypot(c[0] - q[j - 1][0], c[1] - q[j - 1][1]) : 0)), son = ground(...q.at(-1)); m.push(q.flatMap((c, j) => yer3(c, ust + (son - ust) * (k[j] / L)))); } });
    (g.u ||= []).push({ d: p.flatMap((c) => yer3(c, ust)), m }); ustGecit++; } }
console.log({ ustGecit, temsiliMerdiven });

// ---- Yer adları ----
const yer = []; const YER = SEHIR.yerler;
for (const [ad, c] of Object.entries(YER)) { const [x, z] = xz(...c); yer.push({ ad, x: r1(x), z: r1(z) }); }
const semt = osm.filter((e) => e.type === "node" && /suburb|neighbourhood|village|town/.test(e.tags?.place || "") && e.tags.name).map((e) => { const [x, z] = xz(e.lat, e.lon); return [e.tags.name, Math.round(x), Math.round(z)]; });

// Önce ayrı klasöre yazılır, sonunda yer değiştirir: yarıda kesilirse eski harita kalır
// ---- Sokak görünümünden okunan bulvar kesiti: eski ağaçlar kalkar, palmiye ve lambalar şeride dizilir ----
const BULVAR = (SAHIL.bulvar || []).map((b) => { const hat = (id) => { const r = []; for (const e of osm) { if (e.type !== "way" || e.id !== id || !e.geometry) continue; const l = line(e); for (let i = 1; i < l.length; i++) { const [p, q] = [l[i - 1], l[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / 2)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[1] + ((q[1] - p[1]) * k) / n; if (x > b.x[0] && x < b.x[1]) r.push([x, z]); } } } r.sort((p, q) => q[0] - p[0]); return r.filter((p, i) => !i || Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) > 0.3); }; return { ...b, yolHat: hat(b.yol), bisHat: hat(b.bisiklet) }; });
for (const b of BULVAR) {
  const H = b.yolHat; if (H.length < 2) continue;
  const yan = (x, z) => { let e = [1e9, 0]; for (let i = 1; i < H.length; i++) { const [p, q] = [H[i - 1], H[i]], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (L * L))), D = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); if (D < e[0]) e = [D, (x - p[0]) * (-dz / L) + (z - p[1]) * (dx / L)]; } return e; };
  for (const g of tiles.values()) { const sil = (l, n, kx, tut) => { for (let i = l.length - n; i >= 0; i -= n) { const x = l[i + kx] + g.i * T, z = l[i + kx + 1] + g.j * T; if (x < b.x[0] || x > b.x[1]) continue; const [D, d] = yan(x, z); if (D < 16 && d > -9 && d < 15 && !tut(l[i], x, z)) l.splice(i, n); } }; sil(g.a, 3, 0, () => false); sil(g.n, 4, 1, (t, x, z) => t !== 4 && t !== 9 && t !== 0 && t !== 14 && !b.bisHat.some(([X, Z]) => Math.hypot(X - x, Z - z) < 2.4)); }
  const dik = (liste, tur) => { for (const [x0, x1, uzak, ara] of liste) boyunca(H, ara, (x, z, ux, uz) => { if (x < x0 || x > x1) return; const n = [uz, -ux], s = n[1] < 0 ? 1 : -1, PX = x + n[0] * s * uzak, PZ = z + n[1] * s * uzak; if (yolda(PX, PZ, 0.3)) return; koy(tur, PX, PZ, tur === 4 ? 100 + 1.02 + (Math.abs(Math.sin(PX * 7.3 + PZ * 3.1)) % 1) * 0.3 : Math.atan2(-n[0] * s, -n[1] * s)); }); };
  dik(b.palmiye, 4); dik(b.lamba, 9);
  // Kayıtta görülen geniş yapraklı ağaçlar: [x, yoldan denize uzaklık, taç ölçüsü]
  for (const [x, uz, boy] of b.agac || []) { const i = H.reduce((e, p, k) => (Math.abs(p[0] - x) < Math.abs(H[e][0] - x) ? k : e), 0), p = H[Math.max(0, i - 2)], q = H[Math.min(H.length - 1, i + 2)], L = Math.hypot(q[0] - p[0], q[1] - p[1]); let n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; if (n[1] > 0) n = [-n[0], -n[1]]; const X = H[i][0] + n[0] * uz, Z = H[i][1] + n[1] * uz, g = tile(X, Z); if (g && !taken([X, Z])) g.a.push(r1(X - g.i * T), r1(Z - g.j * T), 200 + boy); }
}
const CIK = process.env.HARITA_CIKTI || "public/harita", YENI = CIK + ".yeni"; fs.rmSync(YENI, { recursive: true, force: true }); fs.mkdirSync(YENI, { recursive: true });
let bytes = 0, big = 0; const list = []; for (const [k, g] of tiles) { const s = JSON.stringify({ b: g.b, y: g.y, a: g.a, p: g.p, r: g.r, n: g.n, s: g.s, k: g.k, g: g.g, m: g.m, d: g.d, u: g.u }); bytes += s.length; big = Math.max(big, s.length); list.push(k); fs.writeFileSync(`${YENI}/${k}.json`, s); }
fs.writeFileSync(YENI + "/yukseklik.bin", Buffer.from(Int16Array.from(h, (v) => Math.round(v * 10)).buffer));
// Zemin fotoğrafının ızgaraya düşen payı
fs.writeFileSync(YENI + "/tramvay.json", JSON.stringify({ hat: hatlar.map((p) => p.flatMap((q) => q.map(r1))), durak }));
const uv = { x0: X0, x1: X1, z0: Z0, z1: Z1 };
fs.writeFileSync(YENI + "/sehir.json", JSON.stringify({ T, G, GX, GZ, W, H, tx0, tx1, tz0, tz1, uv, adlar: names, yer, semt, yazi, iskele: SAHIL.iskele.map((i) => ({ ...i, x0: r1(i.x0), x1: r1(i.x1) })), plaj: SAHIL.plaj, bulvar: BULVAR.map(({ yol, bisiklet, palmiye, lamba, ...b }) => ({ ...b, yol, yolHat: b.yolHat.map((p) => p.map(r1)), bisHat: b.bisHat.map((p) => p.map(r1)) })), parca: list }));
fs.copyFileSync(".indir/uydu.jpg", YENI + "/zemin.jpg");
fs.rmSync(CIK, { recursive: true, force: true }); fs.renameSync(YENI, CIK);
console.log({ boyut: `${((tx1 - tx0 + 1) * T) / 1000} x ${((tz1 - tz0 + 1) * T) / 1000} km`, parca: list.length, MB: (bytes / 1e6).toFixed(1), enBuyukKB: big >> 10, bina: B.length, osmN, tekrar: skipped, sahteIz: sahte, sahilBina, kaldirimAtlanan: kalAtla, cimSerit: cimM, refujM, refujBordur: refBord, refujCit: citM, onM, duvarM, yazi, masa, siraAgac, cati: catiSay, yolKesen: kesilen, donati: say, iskele, olculenAgac: olculen, gecit, kaldirimKm: Math.round(kalM / 1000), tabela, yersiz, plaj: plaj.length, tramvayKm: hatlar.map((p) => +(boy(p) / 1000).toFixed(1)), durak: durak.length, yuksekligiBilinen: known, yolKm: Math.round(km), adliYol: names.length, agac: [real, spread], denizYuzde: Math.round((sea / W / H) * 100), enYuksek: Math.max(...Array.from(h).filter((_, i) => i % 50 === 0)) | 0 });
for (const y of yer) console.log(y.ad, y.x, y.z, "yükseklik", ground(y.x, y.z).toFixed(1));
