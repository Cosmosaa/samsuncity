// Gerçek Samsun'u oyun parçalarına çevirir. Girdi: .indir (indir.mjs, osm.json, ms.csv.gz). Çıktı: public/harita
// Eksen: x doğu, z güney, metre. Sıfır noktası Cumhuriyet Meydanı.
import fs from "fs"; import zlib from "zlib"; import { execFileSync } from "child_process";
import { BOX } from "./kutu.mjs";
const FF = "E:/askergame/_araclar/ffmpeg/node_modules/ffmpeg-static/ffmpeg.exe";
const LAT0 = 41.28939, LON0 = 36.33225, KZ = 111070, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), T = 400;
const xz = (lat, lon) => [(lon - LON0) * KX, (LAT0 - lat) * KZ], r1 = (v) => Math.round(v * 10) / 10;
const [X0, Z1] = xz(BOX[0], BOX[1]), [X1, Z0] = xz(BOX[2], BOX[3]);
const tx0 = Math.ceil(X0 / T), tx1 = Math.floor(X1 / T) - 1, tz0 = Math.ceil(Z0 / T), tz1 = Math.floor(Z1 / T) - 1;
const osm = JSON.parse(fs.readFileSync(".indir/osm.json")).elements;
const tiles = new Map(), tile = (x, z) => { const i = Math.floor(x / T), j = Math.floor(z / T); if (i < tx0 || i > tx1 || j < tz0 || j > tz1) return null; const k = `${i}_${j}`; if (!tiles.has(k)) tiles.set(k, { i, j, b: [], y: [], a: [], p: [] }); return tiles.get(k); };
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
const roadGrid = new Map(), RG = 20; let km = 0, seg = 0;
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
    if (kind < 3) for (let s = 0, L = Math.hypot(b[0] - a[0], b[1] - a[1]); s <= L; s += 8) { const x = a[0] + ((b[0] - a[0]) * s) / (L || 1), z = a[1] + ((b[1] - a[1]) * s) / (L || 1), q = `${Math.floor(x / RG)}_${Math.floor(z / RG)}`; (roadGrid.get(q) || roadGrid.set(q, []).get(q)).push([x, z, w, kind]); }
  }
}
const nearRoad = (x, z, R) => { let b = [1e9, 9, 0]; const c = Math.ceil(R / RG), i = Math.floor(x / RG), j = Math.floor(z / RG); for (let a = -c; a <= c; a++) for (let d = -c; d <= c; d++) for (const q of roadGrid.get(`${i + a}_${j + d}`) || []) { const m = Math.hypot(q[0] - x, q[1] - z) - q[2] / 2; if (m < b[0]) b = [m, q[3], q[2]]; } return b; };

// ---- Binalar: OSM'de olan OSM'den, gerisi Microsoft'un uydudan çıkardığı izlerden ----
const B = [], cell = new Map(), CG = 60, put = (p, o) => { const m = mid(p); (cell.get(`${Math.floor(m[0] / CG)}_${Math.floor(m[1] / CG)}`) || cell.set(`${Math.floor(m[0] / CG)}_${Math.floor(m[1] / CG)}`, []).get(`${Math.floor(m[0] / CG)}_${Math.floor(m[1] / CG)}`)).push(p); B.push({ p, m, ...o }); };
const clean = (p) => { p = p.slice(); const a = p[0], b = p.at(-1); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3) p.pop(); for (let k = p.length - 1; k >= 0 && p.length > 3; k--) { const q = p[(k - 1 + p.length) % p.length], s = p[(k + 1) % p.length], c = p[k], L = Math.hypot(s[0] - q[0], s[1] - q[1]) || 1; if (Math.abs((s[0] - q[0]) * (c[1] - q[1]) - (s[1] - q[1]) * (c[0] - q[0])) / L < 0.25) p.splice(k, 1); } return area(p) < 0 ? p.reverse() : p; };
let skipped = 0;
for (const e of osm) { const t = e.tags || {}; if (e.type !== "way" || !t.building || /roof|ruins|construction/.test(t.building)) continue; const p = clean(line(e)); if (p.length < 3 || area(p) < 12) continue; put(p, { h: parseFloat(t.height) || (parseFloat(t["building:levels"]) || 0) * 3.05, tip: t.building, ad: t.name, amac: t.amenity }); }
const osmN = B.length;
const taken = (m) => { const i = Math.floor(m[0] / CG), j = Math.floor(m[1] / CG); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of cell.get(`${i + a}_${j + b}`) || []) if (inside(q, m[0], m[1])) return true; return false; };
for (const s of zlib.gunzipSync(fs.readFileSync(".indir/ms.csv.gz")).toString().split("\n")) {
  if (!s) continue; const c = JSON.parse(s).geometry.coordinates[0], [lo, la] = c[0]; if (lo < BOX[1] || lo > BOX[3] || la < BOX[0] || la > BOX[2]) continue;
  const p = clean(c.map(([lon, lat]) => xz(lat, lon))); if (p.length < 3 || area(p) < 20) continue;
  if (taken(mid(p))) { skipped++; continue; } put(p, { h: 0, tip: "ms" });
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
  g.b.push([tip, r1(H), r1(lo), r1(hi), b.ad ? nid(b.ad) : -1, ...b.p.flatMap((q) => [r1(q[0] - g.i * T), r1(q[1] - g.j * T)])]);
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

// ---- Yer adları ----
const yer = []; const YER = { "Cumhuriyet Meydanı": [41.28939, 36.33225], "Bandırma Gemi-Müze": [41.2929, 36.33894], "Tütün İskelesi": [41.293, 36.34048], "Amisos Tepesi": [41.31919, 36.32355], "Samsun Garı": [41.28634, 36.34226], "Büyük Cami": [41.29453, 36.33273], "Piazza AVM": [41.27743, 36.3524], "Samsun Otogar": [41.28658, 36.28974], "Atakum Sahil": [41.37395, 36.23015], "Ondokuz Mayıs Üniversitesi": [41.35971, 36.18041], "Tekkeköy Otogarı": [41.21755, 36.45354] };
for (const [ad, c] of Object.entries(YER)) { const [x, z] = xz(...c); yer.push({ ad, x: r1(x), z: r1(z) }); }
const semt = osm.filter((e) => e.type === "node" && /suburb|neighbourhood|village|town/.test(e.tags?.place || "") && e.tags.name).map((e) => { const [x, z] = xz(e.lat, e.lon); return [e.tags.name, Math.round(x), Math.round(z)]; });

fs.rmSync("public/harita", { recursive: true, force: true }); fs.mkdirSync("public/harita", { recursive: true });
let bytes = 0, big = 0; const list = []; for (const [k, g] of tiles) { const s = JSON.stringify({ b: g.b, y: g.y, a: g.a, p: g.p }); bytes += s.length; big = Math.max(big, s.length); list.push(k); fs.writeFileSync(`public/harita/${k}.json`, s); }
fs.writeFileSync("public/harita/yukseklik.bin", Buffer.from(Int16Array.from(h, (v) => Math.round(v * 10)).buffer));
// Zemin fotoğrafının ızgaraya düşen payı
const uv = { x0: X0, x1: X1, z0: Z0, z1: Z1 };
fs.writeFileSync("public/harita/sehir.json", JSON.stringify({ T, G, GX, GZ, W, H, tx0, tx1, tz0, tz1, uv, adlar: names, yer, semt, parca: list }));
fs.copyFileSync(".indir/uydu.jpg", "public/harita/zemin.jpg");
console.log({ boyut: `${((tx1 - tx0 + 1) * T) / 1000} x ${((tz1 - tz0 + 1) * T) / 1000} km`, parca: list.length, MB: (bytes / 1e6).toFixed(1), enBuyukKB: big >> 10, bina: B.length, osmN, tekrar: skipped, yuksekligiBilinen: known, yolKm: Math.round(km), adliYol: names.length, agac: [real, spread], denizYuzde: Math.round((sea / W / H) * 100), enYuksek: Math.max(...Array.from(h).filter((_, i) => i % 50 === 0)) | 0 });
for (const y of yer) console.log(y.ad, y.x, y.z, "yükseklik", ground(y.x, y.z).toFixed(1));
