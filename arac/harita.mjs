// Gerçek Samsun'u oyun parçalarına çevirir. Girdi: .indir (indir.mjs, osm.json, ms.csv.gz). Çıktı: public/harita
// Eksen: x doğu, z güney, metre. Sıfır noktası Cumhuriyet Meydanı.
import fs from "fs"; import zlib from "zlib"; import { execFileSync } from "child_process";
import { BOX } from "./kutu.mjs"; import kirp from "polygon-clipping";
const FF = "E:/askergame/_araclar/ffmpeg/node_modules/ffmpeg-static/ffmpeg.exe";
const LAT0 = 41.28939, LON0 = 36.33225, KZ = 111070, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), T = 400;
const xz = (lat, lon) => [(lon - LON0) * KX, (LAT0 - lat) * KZ], r1 = (v) => Math.round(v * 10) / 10;
const [X0, Z1] = xz(BOX[0], BOX[1]), [X1, Z0] = xz(BOX[2], BOX[3]);
const tx0 = Math.ceil(X0 / T), tx1 = Math.floor(X1 / T) - 1, tz0 = Math.ceil(Z0 / T), tz1 = Math.floor(Z1 / T) - 1;
const osm = JSON.parse(fs.readFileSync(".indir/osm.json")).elements;
// Atakum'un bütün OSM ayrıntısı (Overpass): dükkân, durak, plaj, iskele, bank
{ const var_ = new Set(osm.map((e) => e.type + e.id)); for (const e of JSON.parse(fs.readFileSync(".indir/atakum.json")).elements.concat(JSON.parse(fs.readFileSync(".indir/durak.json")).elements, JSON.parse(fs.readFileSync(".indir/sokak.json")).elements)) if (e.type !== "relation" && !var_.has(e.type + e.id)) { osm.push(e); var_.add(e.type + e.id); } }
const tiles = new Map(), tile = (x, z) => { const i = Math.floor(x / T), j = Math.floor(z / T); if (i < tx0 || i > tx1 || j < tz0 || j > tz1) return null; const k = `${i}_${j}`; if (!tiles.has(k)) tiles.set(k, { i, j, b: [], y: [], a: [], p: [], r: [], n: [], s: [], k: [], g: [] }); return tiles.get(k); };
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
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
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) h[j * W + i] = demAt(LAT0 - (GZ + j * G) / KZ, LON0 + (GX + i * G) / KX);
// Kıyıya uzaklık: OSM'de kara kıyı çizgisinin solunda kalır
const coast = []; for (const e of osm) if (e.type === "way" && e.tags?.natural === "coastline") { const l = line(e); for (let i = 1; i < l.length; i++) coast.push([...l[i - 1], ...l[i]]); }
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
for (let k = 0; k < W * H; k++) { const d = best[k] < 1e9 ? Math.sqrt(best[k]) : 1e4; if (sign[k] < 0) { sea++; h[k] = -Math.min(12, 0.4 + d * 0.06); } else h[k] = Math.max(h[k], Math.min(2.2, 0.3 + d * 0.05)); }
const ground = (x, z) => { const u = Math.max(0, Math.min(W - 1.001, (x - GX) / G)), v = Math.max(0, Math.min(H - 1.001, (z - GZ) / G)), i = u | 0, j = v | 0, k = j * W + i; return (h[k] * (1 - u + i) + h[k + 1] * (u - i)) * (1 - v + j) + (h[k + W] * (1 - u + i) + h[k + W + 1] * (u - i)) * (v - j); };

// ---- Yollar ----
const YOL = { motorway: 11, trunk: 10.5, primary: 9.5, secondary: 8.5, tertiary: 7.5, unclassified: 6.5, residential: 6.2, living_street: 5.5, trunk_link: 6, primary_link: 5.5, secondary_link: 5.5, tertiary_link: 5.5, service: 4.5, pedestrian: 6, footway: 2.4, cycleway: 2.4, path: 1.6, track: 3, steps: 2.4 };
const names = [], nameId = new Map(), nid = (s) => { if (!s) return -1; if (!nameId.has(s)) nameId.set(s, names.push(s) - 1); return nameId.get(s); };
const kesim = new Map(), KG = 50, roadGrid = new Map(), RG = 20; let km = 0, seg = 0;
for (const e of osm) {
  const t = e.tags || {}; if (e.type !== "way" || !YOL[t.highway] || t.area === "yes" || t.tunnel === "yes") continue;
  const lanes = +t.lanes || 0, w = lanes > 1 && !/foot|cycle|path|steps|service/.test(t.highway) ? Math.max(YOL[t.highway], lanes * 3.3) : YOL[t.highway];
  const kind = /foot|cycle|path|steps|pedestrian/.test(t.highway) ? 2 : t.highway === "track" ? 3 : /trunk|primary|secondary|motorway/.test(t.highway) ? 0 : 1;
  const src = line(e), p = [src[0]]; for (let i = 1; i < src.length; i++) { const a = src[i - 1], b = src[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / 40)); for (let s = 1; s <= k; s++) p.push([a[0] + ((b[0] - a[0]) * s) / k, a[1] + ((b[1] - a[1]) * s) / k]); km += L / 1000; }
  let cur = null, run = null;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], g = tile((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    if (g !== cur || !run) { cur = g; run = g && { k: kind, w: r1(w), o: t.oneway === "yes" ? 1 : 0, n: nid(t.name), p: [r1(a[0] - g.i * T), r1(a[1] - g.j * T)] }; if (run) g.y.push(run); }
    if (run) { run.p.push(r1(b[0] - g.i * T), r1(b[1] - g.j * T)); seg++; }
    if (kind < 2 && t.bridge !== "yes") { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 0.05) { const e = w / 2 + 1.6, ux = ((b[0] - a[0]) / L), uz = ((b[1] - a[1]) / L), nx = -uz * e, nz = ux * e, o = 1.5, q = [[a[0] - ux * o + nx, a[1] - uz * o + nz], [a[0] - ux * o - nx, a[1] - uz * o - nz], [b[0] + ux * o - nx, b[1] + uz * o - nz], [b[0] + ux * o + nx, b[1] + uz * o + nz]]; const k = `${Math.floor((a[0] + b[0]) / 2 / KG)}_${Math.floor((a[1] + b[1]) / 2 / KG)}`; (kesim.get(k) || kesim.set(k, []).get(k)).push(q); } }
    if (kind < 3) for (let s = 0, L = Math.hypot(b[0] - a[0], b[1] - a[1]); s <= L; s += 8) { const x = a[0] + ((b[0] - a[0]) * s) / (L || 1), z = a[1] + ((b[1] - a[1]) * s) / (L || 1), q = `${Math.floor(x / RG)}_${Math.floor(z / RG)}`; (roadGrid.get(q) || roadGrid.set(q, []).get(q)).push([x, z, w, kind]); }
  }
}
const nearRoad = (x, z, R) => { let b = [1e9, 9, 0]; const c = Math.ceil(R / RG), i = Math.floor(x / RG), j = Math.floor(z / RG); for (let a = -c; a <= c; a++) for (let d = -c; d <= c; d++) for (const q of roadGrid.get(`${i + a}_${j + d}`) || []) { const m = Math.hypot(q[0] - x, q[1] - z) - q[2] / 2; if (m < b[0]) b = [m, q[3], q[2]]; } return b; };

// ---- Binalar: OSM'de olan OSM'den, gerisi Microsoft'un uydudan çıkardığı izlerden ----
const B = [], cell = new Map(), CG = 60, put = (p, o) => { const m = mid(p); (cell.get(`${Math.floor(m[0] / CG)}_${Math.floor(m[1] / CG)}`) || cell.set(`${Math.floor(m[0] / CG)}_${Math.floor(m[1] / CG)}`, []).get(`${Math.floor(m[0] / CG)}_${Math.floor(m[1] / CG)}`)).push(p); B.push({ p, m, ...o }); };
const clean = (p) => { p = p.slice(); const a = p[0], b = p.at(-1); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3) p.pop(); for (let k = p.length - 1; k >= 0 && p.length > 3; k--) { const q = p[(k - 1 + p.length) % p.length], s = p[(k + 1) % p.length], c = p[k], L = Math.hypot(s[0] - q[0], s[1] - q[1]) || 1; if (Math.abs((s[0] - q[0]) * (c[1] - q[1]) - (s[1] - q[1]) * (c[0] - q[0])) / L < 0.25) p.splice(k, 1); } return area(p) < 0 ? p.reverse() : p; };
let skipped = 0, kesilen = 0;
// OSM'de olmayan bina ikinci kaynaktan gelir; OSM binasıyla alanının %12'sinden fazlası çakışan alınmaz
const cakisir = (p, m) => { const A = area(p), i = Math.floor(m[0] / CG), j = Math.floor(m[1] / CG); let s = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of cell.get(`${i + a}_${j + b}`) || []) { if (Math.max(...q.map((v) => v[0])) < Math.min(...p.map((v) => v[0])) || Math.min(...q.map((v) => v[0])) > Math.max(...p.map((v) => v[0])) || Math.max(...q.map((v) => v[1])) < Math.min(...p.map((v) => v[1])) || Math.min(...q.map((v) => v[1])) > Math.max(...p.map((v) => v[1]))) continue; try { for (const [d] of kirp.intersection([p], [q])) s += Math.abs(area(d)); } catch { return true; } if (s > A * 0.12) return true; } return false; };
for (const e of osm) { const t = e.tags || {}; if (e.type !== "way" || !t.building || /roof|ruins|construction/.test(t.building)) continue; const p = clean(line(e)); if (p.length < 3 || area(p) < 12) continue; put(p, { h: parseFloat(t.height) || (parseFloat(t["building:levels"]) || 0) * 3.05, tip: t.building, ad: t.name, amac: t.amenity }); }
const osmN = B.length;
const taken = (m) => { const i = Math.floor(m[0] / CG), j = Math.floor(m[1] / CG); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of cell.get(`${i + a}_${j + b}`) || []) if (inside(q, m[0], m[1])) return true; return false; };
for (const s of zlib.gunzipSync(fs.readFileSync(".indir/ms.csv.gz")).toString().split("\n")) {
  if (!s) continue; const c = JSON.parse(s).geometry.coordinates[0], [lo, la] = c[0]; if (lo < BOX[1] || lo > BOX[3] || la < BOX[0] || la > BOX[2]) continue;
  const p = clean(c.map(([lon, lat]) => xz(lat, lon))); if (p.length < 3 || area(p) < 20) continue;
  if (taken(mid(p)) || cakisir(p, mid(p))) { skipped++; continue; } put(p, { h: 0, tip: "ms" });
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
// Yoğunluk: 250 m içindeki bina alanı, yüksekliği bilinmeyen binaların kat tahminine girer
const D = 125, yog = new Map(); for (const b of B) { b.al = area(b.p); const k = `${Math.floor(b.m[0] / D)}_${Math.floor(b.m[1] / D)}`; yog.set(k, (yog.get(k) || 0) + b.al); }
const dens = (m) => { let s = 0; const i = Math.floor(m[0] / D), j = Math.floor(m[1] / D); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += yog.get(`${i + a}_${j + b}`) || 0; return s / (9 * D * D); };
let known = 0; const TIP = { mosque: 3, industrial: 2, warehouse: 2, hangar: 2, retail: 2 };
for (const b of B) {
  const g = tile(...b.m); if (!g) continue; let H = b.h, tip = TIP[b.tip] || (b.amac === "place_of_worship" ? 3 : 0);
  if (H > 0) known++; else {
    const d = dens(b.m), r = nearRoad(b.m[0], b.m[1], 40), v = rnd();
    if (tip === 3) H = 9; else if (b.al > 1400) { H = 7 + v * 4; tip = 2; } else if (b.al < 70) H = 3.1 * (1 + (v > 0.6)); else {
      let k = 1.4 + d * 13 + (r[1] === 0 ? 1.6 : 0) + (b.al > 220 ? 1.4 : 0) + (v - 0.5) * 2.6; H = Math.max(1, Math.min(10, Math.round(k))) * 3.05;
    }
  }
  if (!tip) tip = H > 10 ? 0 : 1; // 0 apartman, 1 ev, 2 düz/sanayi, 3 cami
  let lo = 1e9, hi = -1e9; for (const q of b.p) { const y = ground(...q); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  g.b.push(b.veri = [tip, r1(H), r1(lo), r1(hi), b.ad ? nid(b.ad) : -1, ...b.p.flatMap((q) => [r1(q[0] - g.i * T), r1(q[1] - g.j * T)])]);
}

// ---- Meydanlar (0), otoparklar (1), sahalar (2) ----
for (const e of osm) { const t = e.tags || {}, tur = t.highway === "pedestrian" || t.place === "square" || (t.highway === "footway" && t.area === "yes") ? 0 : t.amenity === "parking" && !/underground|multi/.test(t.parking || "") ? 1 : t.leisure === "pitch" ? 2 : -1; if (e.type !== "way" || tur < 0 || !e.geometry) continue; const l = line(e), a = l[0], b = l.at(-1); if (l.length < 4 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5 || (tur === 0 && t.area !== "yes" && !t.place)) continue; const p = clean(l), g = tile(...mid(p)); if (g && area(p) > 30) g.p.push([tur, ...p.flatMap((q) => [r1(q[0] - g.i * T), r1(q[1] - g.j * T)])]); }

// ---- Ağaçlar: haritadakiler + park, orman ve mezarlık alanlarına serpilenler ----
let real = 0, spread = 0; const free = (x, z) => nearRoad(x, z, 12)[0] > 1.2 && !taken([x, z]) && ground(x, z) > 0.8, tree = (x, z, s) => { const g = tile(x, z); if (g) g.a.push(r1(x - g.i * T), r1(z - g.j * T), s); };
for (const e of osm) { if (e.type === "node" && e.tags?.natural === "tree") { tree(...xz(e.lat, e.lon), 1); real++; } }
const SIK = { park: 260, forest: 90, wood: 90, cemetery: 200, garden: 200, orchard: 90, scrub: 200 };
for (const e of osm) { const t = e.tags || {}, s = SIK[t.leisure] || SIK[t.landuse] || SIK[t.natural]; if (e.type !== "way" || !s || !e.geometry) continue; const p = line(e), A = Math.abs(area(p)), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), ax = Math.min(...xs), bx = Math.max(...xs), az = Math.min(...zs), bz = Math.max(...zs); for (let k = 0, m = Math.min(9000, ((bx - ax) * (bz - az)) / s); k < m; k++) { const x = ax + rnd() * (bx - ax), z = az + rnd() * (bz - az); if (inside(p, x, z) && free(x, z)) { tree(x, z, s < 100 ? 2 : 1); spread++; } } }
// Cadde kenarı ağaçları (gerçek yerleri bilinmiyor, seyrek serpilir)
for (const [, l] of roadGrid) for (const q of l) if (q[3] === 0 && rnd() < 0.1) { const a = rnd() * 6.28, x = q[0] + Math.cos(a) * (q[2] / 2 + 2.6), z = q[1] + Math.sin(a) * (q[2] / 2 + 2.6); if (free(x, z)) { tree(x, z, 1); spread++; } }

// ---- Plaj (3) ve çim alanlar (4) ----
const plaj = [];
for (const e of osm) { const t = e.tags || {}, tur = t.natural === "beach" ? 3 : /grass|recreation_ground/.test(t.landuse || "") || /^(park|garden)$/.test(t.leisure || "") || t.natural === "grassland" ? 4 : 0; if (e.type !== "way" || !tur || !e.geometry) continue; const l = line(e), a = l[0], b = l.at(-1); if (l.length < 4 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5) continue; const p = clean(l), g = tile(...mid(p)); if (!g || area(p) < 40) continue; g.p.push([tur, ...p.flatMap((q) => [r1(q[0] - g.i * T), r1(q[1] - g.j * T)])]); if (tur === 3) plaj.push(p); }
// ---- Donatı: [tür, x, z, yön]. 0 lamba, 1 tramvay direği, 2 bank, 3 şemsiye ve şezlong, 4 palmiye, 5 durak ----
const say = {}, koy = (tur, x, z, yon = 0) => { const g = tile(x, z); if (g) { g.n.push(tur, r1(x - g.i * T), r1(z - g.j * T), Math.round(yon * 100) / 100); say[tur] = (say[tur] || 0) + 1; } };
const boyunca = (p, ara, fn, bas = ara / 2) => { let s = bas; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); for (; s < L; s += ara) fn(a[0] + (dx * s) / L, a[1] + (dz * s) / L, dx / L, dz / L); s -= L; } };
const plajda = (x, z) => plaj.some((p) => inside(p, x, z)), plajYakin = (x, z, R) => plaj.some((p) => p.some((q) => Math.hypot(q[0] - x, q[1] - z) < R)) || plajda(x, z);
let yanSay = 0;
for (const e of osm) {
  const t = e.tags || {}; if (e.type !== "way" || !t.highway || t.tunnel || t.bridge || t.area === "yes" || !e.geometry) continue;
  const w = YOL[t.highway], p = line(e), sahil = /pedestrian|footway|cycleway/.test(t.highway) && plajYakin(...mid(p), 90);
  if (/primary|secondary|tertiary|trunk$/.test(t.highway) && !/link/.test(t.highway)) boyunca(p, 32, (x, z, ux, uz) => { const y = yanSay++ % 2 && t.oneway !== "yes" ? -1 : 1, o = Math.max(w, (+t.lanes || 0) * 3.3) / 2 + 0.9, X = x - uz * o * y, Z = z + ux * o * y; if (nearRoad(X, Z, 12)[0] > 0.3 && !taken([X, Z])) koy(0, X, Z, Math.atan2(uz * y, -ux * y)); });
  if (sahil) { boyunca(p, 26, (x, z, ux, uz) => { const o = w / 2 + 0.7; if (!taken([x - uz * o, z + ux * o])) koy(0, x - uz * o, z + ux * o, Math.atan2(uz, -ux)); }); boyunca(p, 13, (x, z, ux, uz) => { const o = w / 2 + 1.8, X = x + uz * o, Z = z - ux * o; if (nearRoad(X, Z, 12)[0] > 0.8 && !taken([X, Z])) koy(yanSay++ % 3 ? 4 : 2, X, Z, Math.atan2(-uz, ux)); }, 5); }
}
for (const e of osm) if (e.type === "node" && e.tags?.amenity === "bench") { const [x, z] = xz(e.lat, e.lon); koy(2, x, z, ((+e.tags.direction || 0) * Math.PI) / 180); }
// Şemsiyeler plajın deniz tarafına kümeler hâlinde (yerleri gerçek değil)
for (const p of plaj) { const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); for (let x = Math.min(...xs); x < Math.max(...xs); x += 5) for (let z = Math.min(...zs); z < Math.max(...zs); z += 5) { const kume = Math.sin(x * 0.021 + z * 0.013) > 0.15; if (kume && rnd() < 0.62 && inside(p, x, z) && [[4, 0], [-4, 0], [0, 4], [0, -4]].every(([a, b]) => inside(p, x + a, z + b)) && ground(x, z) > 0.6 && nearRoad(x, z, 12)[0] > 2) koy(3, x + rnd(), z + rnd(), rnd() * 0.5); } }
// ---- Kaldırım: yolun iki yanında, kavşakta ve ray üstünde kesilir. [en, ...iç kenar]; kaldırım gidiş yönünün solunda ----
const YG = 24, yolK = new Map(), ekle = (a, b, w, tur) => { for (let i = Math.floor((Math.min(a[0], b[0]) - 14) / YG); i <= Math.floor((Math.max(a[0], b[0]) + 14) / YG); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - 14) / YG); j <= Math.floor((Math.max(a[1], b[1]) + 14) / YG); j++) { const k = `${i}_${j}`; (yolK.get(k) || yolK.set(k, []).get(k)).push([a[0], a[1], b[0], b[1], w / 2, tur]); } };
const yollar = []; for (const e of osm) { const t = e.tags || {}; if (e.type !== "way" || !e.geometry) continue; if (t.railway === "tram") { const p = line(e); for (let i = 1; i < p.length; i++) ekle(p[i - 1], p[i], 3, 2); continue; } if (!YOL[t.highway] || t.area === "yes" || t.tunnel === "yes" || /foot|cycle|path|steps|pedestrian|track/.test(t.highway)) continue; const l = +t.lanes || 0, w = r1(l > 1 && t.highway !== "service" ? Math.max(YOL[t.highway], l * 3.3) : YOL[t.highway]), p = line(e), k = /trunk|primary|secondary|motorway/.test(t.highway) ? 0 : 1; for (let i = 1; i < p.length; i++) ekle(p[i - 1], p[i], w, k); if (w > 5 && t.bridge !== "yes") yollar.push([p, w, k]); }
const yolda = (x, z, pay) => (yolK.get(`${Math.floor(x / YG)}_${Math.floor(z / YG)}`) || []).some(([a, b, c, d, w]) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - dx * t, z - b - dz * t) < w + pay; });
let kalM = 0; for (const [p0, w, k] of yollar) for (const p of [p0, p0.slice().reverse()]) {
  const en = k ? 1.6 : 2.4, q = []; let run = null; const biti = () => { if (run && run.length > 2) { const s = [run[0]]; for (let i = 1; i < run.length - 1; i++) { const a = s.at(-1), b = run[i], c = run[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / L > 0.06 || Math.hypot(b[0] - a[0], b[1] - a[1]) > 45) s.push(b); } s.push(run.at(-1)); const g = tile(...s[s.length >> 1]); if (g) { g.k.push([en, ...s.flatMap((v) => [r1(v[0] - g.i * T), r1(v[1] - g.j * T)])]); kalM += run.length * 2; } } run = null; };
  for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / 2)); for (let s = 0; s < n; s++) { const d = ((s + 0.5) * L) / n; q.push([a[0] + ux * d, a[1] + uz * d, uz, -ux]); } }
  for (const [x, z, nx, nz] of q) { const e = w / 2 + 0.02, X = x + nx * e, Z = z + nz * e; if (yolda(X + nx * 0.2, Z + nz * 0.2, 0.1) || yolda(X + nx * en, Z + nz * en, -0.1) || taken([X + nx * 0.8, Z + nz * 0.8])) biti(); else { if (run && Math.hypot(run.at(-1)[0] - X, run.at(-1)[1] - Z) > 5) biti(); (run ||= []).push([X, Z]); } } biti();
}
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
// Kaynak 1: OSM. Kaynak 2: Overture Maps işletme kayıtları (.indir/isletme.json), güveni 0,6 ve üstü olan vitrinli işler.
// Kişi adıyla çalışan muayenehane ve bürolar alınmaz
const VITRIN = { pharmacy_and_drug_store: 1, convenience_store: 2, food_and_beverage_store: 2, warehouse_club_store: 2, department_store: 2, shopping_mall: 2, restaurant: 3, casual_eatery: 3, fast_food_restaurant: 3, cafe: 4, coffee_shop: 4, bar: 4, non_alcoholic_beverage_venue: 4, bakery: 5, dessert_shop: 5, bank_or_credit_union: 6, hotel: 6, hardware_home_and_garden_store: 0, fashion_and_apparel_store: 0, personal_or_beauty_service: 0, electronics_store: 0, gym: 0, flowers_and_gifts_store: 0, shopping: 0, vehicle_parts_store: 0, personal_care_and_beauty_store: 0, animal_or_pet_service: 0, printing_service: 0, auto_dealer: 0, sport_or_fitness_facility: 0, real_estate_service: 0, travel_service: 0, nightlife_venue: 4, gas_station: 6, specialty_store: 0, books_music_and_video_store: 0 };
const mekan = [], sade = (s) => s.toLocaleLowerCase("tr").replace(/[^a-zçğıöşü0-9]/g, "").slice(0, 7);
for (const e of osm) { const t = e.tags || {}; if (!t.name || !(t.shop || /pharmacy|restaurant|fast_food|cafe|bank|ice_cream|post_office|pub|bar|cinema/.test(t.amenity || "") || t.tourism === "hotel" || t.office)) continue; const m = e.type === "node" ? xz(e.lat, e.lon) : e.geometry ? mid(line(e)) : null; if (m) mekan.push([m, t.name, MEKAN[t.amenity] || MEKAN[t.shop] || 0, 2]); }
for (const e of JSON.parse(fs.readFileSync(".indir/isletme.json")).sort((a, b) => b.guven - a.guven)) if (e.ad && e.guven >= 0.6 && e.tur in VITRIN && e.ad.length < 42 && !/\b(dr|av|uzm|doç|prof)\b\.?/i.test(e.ad)) mekan.push([xz(e.lat, e.lon), e.ad.trim(), VITRIN[e.tur], e.guven]);
const gorulen = new Map(); let yersiz = 0;
for (const [m, ad, tur] of mekan) {
  const gk = `${sade(ad)}`, es = gorulen.get(gk) || []; if (es.some((q) => Math.hypot(q[0] - m[0], q[1] - m[1]) < 120)) continue;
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
  (en.b.tab ||= []).push([en.x, en.z, en.w]); es.push(m); gorulen.set(gk, es); en.b.veri[0] = (en.b.veri[0] % 10) + 10; // 10 ve üstü: zemin katında işletme var
  g.s.push([r1(en.x - g.i * T), r1(en.z - g.j * T), +en.nx.toFixed(3), +en.nz.toFixed(3), r1(en.w), nid(ad), tur, r1(en.yy)]); tabela++;
}

// ---- Yer adları ----
const yer = []; const YER = { "Cumhuriyet Meydanı": [41.28939, 36.33225], "Bandırma Gemi-Müze": [41.2929, 36.33894], "Tütün İskelesi": [41.293, 36.34048], "Amisos Tepesi": [41.31919, 36.32355], "Samsun Garı": [41.28634, 36.34226], "Büyük Cami": [41.29453, 36.33273], "Piazza AVM": [41.27743, 36.3524], "Samsun Otogar": [41.28658, 36.28974], "Atakum Sahil": [41.33905, 36.26935], "Ondokuz Mayıs Üniversitesi": [41.35971, 36.18041], "Tekkeköy Otogarı": [41.21755, 36.45354] };
for (const [ad, c] of Object.entries(YER)) { const [x, z] = xz(...c); yer.push({ ad, x: r1(x), z: r1(z) }); }
const semt = osm.filter((e) => e.type === "node" && /suburb|neighbourhood|village|town/.test(e.tags?.place || "") && e.tags.name).map((e) => { const [x, z] = xz(e.lat, e.lon); return [e.tags.name, Math.round(x), Math.round(z)]; });

fs.rmSync("public/harita", { recursive: true, force: true }); fs.mkdirSync("public/harita", { recursive: true });
let bytes = 0, big = 0; const list = []; for (const [k, g] of tiles) { const s = JSON.stringify({ b: g.b, y: g.y, a: g.a, p: g.p, r: g.r, n: g.n, s: g.s, k: g.k, g: g.g }); bytes += s.length; big = Math.max(big, s.length); list.push(k); fs.writeFileSync(`public/harita/${k}.json`, s); }
fs.writeFileSync("public/harita/yukseklik.bin", Buffer.from(Int16Array.from(h, (v) => Math.round(v * 10)).buffer));
// Zemin fotoğrafının ızgaraya düşen payı
fs.writeFileSync("public/harita/tramvay.json", JSON.stringify({ hat: hatlar.map((p) => p.flatMap((q) => q.map(r1))), durak }));
const uv = { x0: X0, x1: X1, z0: Z0, z1: Z1 };
fs.writeFileSync("public/harita/sehir.json", JSON.stringify({ T, G, GX, GZ, W, H, tx0, tx1, tz0, tz1, uv, adlar: names, yer, semt, parca: list }));
fs.copyFileSync(".indir/uydu.jpg", "public/harita/zemin.jpg");
console.log({ boyut: `${((tx1 - tx0 + 1) * T) / 1000} x ${((tz1 - tz0 + 1) * T) / 1000} km`, parca: list.length, MB: (bytes / 1e6).toFixed(1), enBuyukKB: big >> 10, bina: B.length, osmN, tekrar: skipped, yolKesen: kesilen, donati: say, gecit, kaldirimKm: Math.round(kalM / 1000), tabela, yersiz, plaj: plaj.length, tramvayKm: hatlar.map((p) => +(boy(p) / 1000).toFixed(1)), durak: durak.length, yuksekligiBilinen: known, yolKm: Math.round(km), adliYol: names.length, agac: [real, spread], denizYuzde: Math.round((sea / W / H) * 100), enYuksek: Math.max(...Array.from(h).filter((_, i) => i % 50 === 0)) | 0 });
for (const y of yer) console.log(y.ad, y.x, y.z, "yükseklik", ground(y.x, y.z).toFixed(1));
