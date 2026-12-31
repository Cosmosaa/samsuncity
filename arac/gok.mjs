// Gökyüzü üreticisi: node arac/gok.mjs <polyhaven kimliği> <kısa ad>   (ör. kloofendal_48d_partly_cloudy_puresky bulutlu)
// public/varlik/gok_<ad>.webp : üst yarıküre, 4096 geniş, renk sRGB(c/(1+c)) olarak saklanır; oyunda geri açılır
// public/varlik/gok_<ad>.hdr  : aydınlatma ve yansıma (1024x512); güneş kırpılır, onu oyundaki güneş ışığı verir
// public/varlik/gok_<ad>.json : güneşin yönü, ufuk rengi (sis rengi buradan gelir), kaynak
import fs from "fs"; import { spawnSync } from "child_process";
const [id, ad] = process.argv.slice(2); if (!/^[a-z0-9_]+$/.test(id || "") || !/^[a-z]+$/.test(ad || "")) { console.error("Kullanım: node arac/gok.mjs <polyhaven kimliği> <kısa ad>"); process.exit(1); }
const FF = "E:/askergame/_araclar/ffmpeg/node_modules/ffmpeg-static/ffmpeg.exe", dos = `.indir/gok/${id}_4k.hdr`; fs.mkdirSync(".indir/gok", { recursive: true });
if (!fs.existsSync(dos)) { const r = await fetch(`https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/${id}_4k.hdr`, { headers: { "User-Agent": "game-map-builder/1.0" } }); if (!r.ok) throw new Error("indirilemedi " + r.status); fs.writeFileSync(dos, Buffer.from(await r.arrayBuffer())); }
// Radiance RGBE okuma
const b = fs.readFileSync(dos); let p = 0; const satir = () => { let s = ""; while (b[p] !== 10) s += String.fromCharCode(b[p++]); p++; return s; };
let s; while ((s = satir()) !== ""); const [, H, W] = satir().match(/-Y (\d+) \+X (\d+)/).map(Number), F = new Float32Array(W * H * 3), sat = new Uint8Array(W * 4);
for (let y = 0; y < H; y++) { if (b[p] !== 2 || b[p + 1] !== 2) throw new Error("beklenmeyen HDR biçimi"); p += 4; for (let k = 0; k < 4; k++) for (let x = 0; x < W;) { let n = b[p++]; if (n > 128) { n -= 128; const v = b[p++]; while (n--) sat[x++ * 4 + k] = v; } else while (n--) sat[x++ * 4 + k] = b[p++]; }
  for (let x = 0; x < W; x++) { const e = 2 ** (sat[x * 4 + 3] - 136); for (let k = 0; k < 3; k++) F[(y * W + x) * 3 + k] = sat[x * 4 + k] * e; } }
// Güneş: en parlak bölgenin ağırlık merkezi
let en = 0; const L = (i) => F[i * 3] * 0.3 + F[i * 3 + 1] * 0.6 + F[i * 3 + 2] * 0.1; for (let i = 0; i < W * H; i++) en = Math.max(en, L(i));
let sx = 0, sy = 0, sw = 0; for (let y = 0; y < H / 2; y++) for (let x = 0; x < W; x++) { const l = L(y * W + x); if (l > en * 0.5) { sx += x * l; sy += y * l; sw += l; } } const gu = (sx / sw + 0.5) / W, gyuk = 90 - ((sy / sw + 0.5) / H) * 180;
// Ortalama parlaklık 1 olacak biçimde ölçek (üst yarıküre, güneş kırpılmış): bütün gökler oyunda aynı pozda durur
let t = 0, w = 0; for (let y = 0; y < H / 2; y++) { const a = Math.sin(((y + 0.5) / H) * Math.PI); for (let x = 0; x < W; x += 4) { t += Math.min(L(y * W + x), 6) * a; w += a; } } const olc = 0.62 / (t / w);
const ufuk = [0, 0, 0]; { let n = 0; for (let y = Math.floor(H * 0.475); y < H * 0.495; y++) for (let x = 0; x < W; x++) { for (let k = 0; k < 3; k++) ufuk[k] += Math.min(F[(y * W + x) * 3 + k] * olc, 3); n++; } for (let k = 0; k < 3; k++) ufuk[k] = +(ufuk[k] / n).toFixed(3); }
{ const h = H / 2, o = Buffer.alloc(W * h * 3), S = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055); let r = 7; for (let i = 0; i < W * h * 3; i++) { const c = F[i] * olc; r = (r * 1103515245 + 12345) & 0x7fffffff; o[i] = Math.max(0, Math.min(255, S(c / (1 + c)) * 255 + (r / 0x7fffffff))); }
  const ham = `.indir/gok/${ad}.rgb`; fs.writeFileSync(ham, o); const q = spawnSync(FF, ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${h}`, "-i", ham, "-c:v", "libwebp", "-quality", "92", `public/varlik/gok_${ad}.webp`]); if (q.status) throw new Error(String(q.stderr)); fs.unlinkSync(ham); }
{ const w2 = 1024, h2 = 512, K = W / w2, o = Buffer.alloc(w2 * h2 * 4); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const c = [0, 0, 0]; for (let v = 0; v < K; v++) for (let u = 0; u < K; u++) for (let k = 0; k < 3; k++) c[k] += Math.min(F[((y * K + v) * W + x * K + u) * 3 + k] * olc, 8) / (K * K);
    const g = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1; for (let k = 0; k < 3; k++) c[k] += (g - c[k]) * 0.4; // gölgeler göğün mavisine boyanmasın
    const m = Math.max(...c), e = Math.ceil(Math.log2(Math.max(m, 1e-9)) + 1e-6), f = 256 / 2 ** e, i = (y * w2 + x) * 4; for (let k = 0; k < 3; k++) o[i + k] = Math.min(255, c[k] * f); o[i + 3] = e + 128; }
  fs.writeFileSync(`public/varlik/gok_${ad}.hdr`, Buffer.concat([Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h2} +X ${w2}\n`), o])); }
const son = { gunesU: +gu.toFixed(4), gunesYukseklik: +gyuk.toFixed(1), ufuk, kaynak: `https://polyhaven.com/a/${id}`, lisans: "CC0" }; fs.writeFileSync(`public/varlik/gok_${ad}.json`, JSON.stringify(son)); console.log(son, "ölçek", olc.toFixed(3), "en parlak", en.toFixed(0));
