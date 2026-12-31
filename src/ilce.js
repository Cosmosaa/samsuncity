// İlçe kartları: ilce/*.json. Oyun da harita üreticisi de kuralları buradan okur; kodda ilçe adı geçmez
// Eksen: x doğu, z güney, metre. Sıfır noktası şehir kartındaki merkez (veri/sehir.json)
import SEHIR from "../veri/sehir.json" with { type: "json" };
export { SEHIR };
export const [LAT0, LON0] = SEHIR.merkez, KZ = 111070, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180);
export const xz = (lat, lon) => [(lon - LON0) * KX, (LAT0 - lat) * KZ];
/** kartlar: { dosyaAdı: kart }. Dönen işlev bir noktanın ilçe kartını verir; hiçbir sınıra girmeyen yer varsayilan kartını alır */
export function ilceKur(kartlar) {
  const { varsayilan: V, ...l } = kartlar;
  const k = Object.entries(l).map(([kod, c]) => { const s = c.sinir; if (!s) throw new Error("İlçe kartında sınır yok: " + kod); return { ...c, kod, gorunum: { ...V.gorunum, ...c.gorunum }, yapi: { ...V.yapi, ...c.yapi }, x0: xz(0, s.bati ?? -180)[0], x1: xz(0, s.dogu ?? 180)[0], z0: xz(s.kuzey ?? 90, 0)[1], z1: xz(s.guney ?? -90, 0)[1] }; });
  const vars = { ...V, kod: "varsayilan" }, bul = (x, z) => k.find((c) => x >= c.x0 && x < c.x1 && z >= c.z0 && z < c.z1) || vars;
  bul.liste = k; return bul;
}
