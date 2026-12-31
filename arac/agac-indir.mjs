// Gerçek ağaçlar: Meta/WRI Canopy Height Map v1 (1 m sınıfı, CC BY 4.0). Önce karo iner (507 MB, .indir/chm):
// curl -C - -o .indir/chm/120332233.tif https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/120332233.tif
// Sonra şehir kartındaki agacKutu (yoksa kutu) .indir/agac.bin olur (piksel başına metre, EPSG:3857)
import { fromFile } from "geotiff"; import fs from "fs";
const SEHIR = JSON.parse(fs.readFileSync("veri/sehir.json")), [gu, ba, ku, dg] = SEHIR.agacKutu || SEHIR.kutu, N = 512, uy = (la) => ((1 - Math.asinh(Math.tan((la * Math.PI) / 180)) / Math.PI) / 2) * N, ux = (lo) => ((lo + 180) / 360) * N;
const tx = Math.floor(ux((ba + dg) / 2)), ty = Math.floor(uy((gu + ku) / 2)), QK = [...Array(9)].map((_, i) => ((tx >> (8 - i)) & 1) + 2 * ((ty >> (8 - i)) & 1)).join(""), sn = (v) => Math.max(0, Math.min(65536, Math.round(v * 65536)));
const TIF = `.indir/chm/${QK}.tif`; if (Math.floor(ux(ba)) !== Math.floor(ux(dg)) || Math.floor(uy(ku)) !== Math.floor(uy(gu))) console.warn("UYARI: kutu birden çok karoya giriyor, yalnız ortadaki okunur:", QK);
if (!fs.existsSync(TIF)) { console.log(`Önce karoyu indir (yaklaşık 500 MB):\ncurl --create-dirs -C - -o ${TIF} https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/${QK}.tif`); process.exit(1); }
const [x0, y0, x1, y1] = [sn(ux(ba) - tx), sn(uy(ku) - ty), sn(ux(dg) - tx), sn(uy(gu) - ty)]; if ((x1 - x0) * (y1 - y0) > 4e8) { console.error("Alan çok büyük: veri/sehir.json içine daha küçük agacKutu yaz"); process.exit(1); }
const G = x1 - x0, K = y1 - y0, o = new Uint8Array(G * K), A = 512;
const im = await (await fromFile(TIF)).getImage(), b = im.getBoundingBox(), px = (b[2] - b[0]) / im.getWidth();
for (let j = 0; j < K; j += A) { const w = [x0, y0 + j, x1, Math.min(y1, y0 + j + A)], a = (await im.readRasters({ window: w }))[0]; o.set(a, j * G); }
fs.writeFileSync(".indir/agac.bin", o); fs.writeFileSync(".indir/agac.json", JSON.stringify({ G, K, x0: b[0] + x0 * px, y0: b[3] - y0 * px, px }));
let s = 0, m = 0; for (const v of o) { if (v >= 3) s++; if (v > m) m = v; } console.log({ G, K, px, ucMetreUstu: s, enYuksek: m });
