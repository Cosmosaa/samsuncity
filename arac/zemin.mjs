// Zemin rengi: Sentinel-2 L2A gerçek renk (TCI, 10 m, 6 Haziran 2026, bulut %0). Kaynak: AWS Open Data "sentinel-cogs", değiştirilmiş Copernicus Sentinel verisi 2026
// curl -C - -o .indir/s2/TCI.tif https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/36/T/YL/2026/6/S2C_36TYL_20260606_0_L2A/TCI.tif
import { fromFile } from "geotiff"; import fs from "fs"; import { execFileSync } from "child_process"; import { BOX } from "./kutu.mjs";
const FF = "E:/askergame/_araclar/ffmpeg/node_modules/ffmpeg-static/ffmpeg.exe", W = 4096, H = 3296;
const ORTA = Math.floor((BOX[1] + BOX[3]) / 12) * 6 + 3; // UTM diliminin orta boylamı
/** WGS84 -> UTM */
function utm(la, lo) { const f = (la * Math.PI) / 180, l = ((lo - ORTA) * Math.PI) / 180, a = 6378137, e2 = 0.00669437999014, ep = e2 / (1 - e2), N = a / Math.sqrt(1 - e2 * Math.sin(f) ** 2), T = Math.tan(f) ** 2, C = ep * Math.cos(f) ** 2, A = l * Math.cos(f);
  const M = a * ((1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256) * f - ((3 * e2) / 8 + (3 * e2 ** 2) / 32 + (45 * e2 ** 3) / 1024) * Math.sin(2 * f) + ((15 * e2 ** 2) / 256 + (45 * e2 ** 3) / 1024) * Math.sin(4 * f) - ((35 * e2 ** 3) / 3072) * Math.sin(6 * f));
  return [500000 + 0.9996 * N * (A + ((1 - T + C) * A ** 3) / 6 + ((5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5) / 120), 0.9996 * (M + N * Math.tan(f) * (A * A / 2 + ((5 - T + 9 * C + 4 * C * C) * A ** 4) / 24 + ((61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6) / 720))]; }
const im = await (await fromFile(".indir/s2/TCI.tif")).getImage(), [ox, oy] = im.getOrigin(), px = im.getResolution()[0];
const k = [[BOX[0], BOX[1]], [BOX[0], BOX[3]], [BOX[2], BOX[1]], [BOX[2], BOX[3]]].map((q) => utm(...q)), u0 = Math.floor((Math.min(...k.map((q) => q[0])) - ox) / px) - 2, u1 = Math.ceil((Math.max(...k.map((q) => q[0])) - ox) / px) + 3, v0 = Math.floor((oy - Math.max(...k.map((q) => q[1]))) / px) - 2, v1 = Math.ceil((oy - Math.min(...k.map((q) => q[1]))) / px) + 3;
const d = await im.readRasters({ window: [u0, v0, u1, v1], interleave: true }), n = u1 - u0, o = Buffer.alloc(W * H * 3);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [e, m] = utm(BOX[2] - ((j + 0.5) / H) * (BOX[2] - BOX[0]), BOX[1] + ((i + 0.5) / W) * (BOX[3] - BOX[1])), u = (e - ox) / px - 0.5 - u0, v = (oy - m) / px - 0.5 - v0, a = u | 0, b = v | 0, p = u - a, q = v - b, s = (b * n + a) * 3; for (let c = 0; c < 3; c++) o[(j * W + i) * 3 + c] = (d[s + c] * (1 - p) + d[s + 3 + c] * p) * (1 - q) + (d[s + n * 3 + c] * (1 - p) + d[s + n * 3 + 3 + c] * p) * q; }
execFileSync(FF, ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-i", "-", "-q:v", "3", ".indir/uydu.jpg"], { input: o }); console.log("zemin", n, v1 - v0, fs.statSync(".indir/uydu.jpg").size);
