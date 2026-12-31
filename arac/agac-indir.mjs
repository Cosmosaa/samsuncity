// Gerçek ağaçlar: Meta/WRI Canopy Height Map v1 (1 m sınıfı, CC BY 4.0). Önce karo iner (507 MB, .indir/chm):
// curl -C - -o .indir/chm/120332233.tif https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/120332233.tif
// Sonra Atakum penceresi .indir/agac.bin olur (piksel başına metre, EPSG:3857)
import { fromFile } from "geotiff"; import fs from "fs";
const [x0, y0, x1, y1] = [35942, 19092, 42001, 23437], G = x1 - x0, K = y1 - y0, o = new Uint8Array(G * K), A = 512;
const im = await (await fromFile(".indir/chm/120332233.tif")).getImage(), b = im.getBoundingBox(), px = (b[2] - b[0]) / im.getWidth();
for (let j = 0; j < K; j += A) { const w = [x0, y0 + j, x1, Math.min(y1, y0 + j + A)], a = (await im.readRasters({ window: w }))[0]; o.set(a, j * G); }
fs.writeFileSync(".indir/agac.bin", o); fs.writeFileSync(".indir/agac.json", JSON.stringify({ G, K, x0: b[0] + x0 * px, y0: b[3] - y0 * px, px }));
let s = 0, m = 0; for (const v of o) { if (v >= 3) s++; if (v > m) m = v; } console.log({ G, K, px, ucMetreUstu: s, enYuksek: m });
