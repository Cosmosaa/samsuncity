// İlçe kontrolü: node arac/kontrol.mjs <ilçe>. Üretilmiş haritayı okur, hataları ve bitmemiş işleri sayar. Hata varsa çıkış kodu 1
import fs from "fs"; import { ilceKur } from "../src/ilce.js";
const kod = process.argv[2] || "atakum", KOK = process.env.HARITA_CIKTI || "public/harita", oku = (f) => JSON.parse(fs.readFileSync(f));
const ilceBul = ilceKur(Object.fromEntries(fs.readdirSync("ilce").filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), oku("ilce/" + f)])));
const kart = ilceBul.liste.find((k) => k.kod === kod); if (!kart) throw new Error("İlçe kartı yok: ilce/" + kod + ".json");
const M = oku(KOK + "/sehir.json"), T = M.T, B = [], Y = [], S = [];
const icinde = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
for (const k of M.parca) {
  const [i, j] = k.split("_").map(Number); if (ilceBul((i + 0.5) * T, (j + 0.5) * T) !== kart) continue;
  const v = oku(`${KOK}/${k}.json`), X = i * T, Z = j * T, nok = (l, a) => Array.from({ length: (l.length - a) / 2 }, (_, q) => [l[a + q * 2] + X, l[a + 1 + q * 2] + Z]);
  for (const b of v.b) { const p = nok(b, 5); let al = 0, x = 0, z = 0; p.forEach((a, q) => { const c = p[(q + 1) % p.length]; al += (a[0] * c[1] - c[0] * a[1]) / 2; x += a[0] / p.length; z += a[1] / p.length; }); B.push({ kod: b[0], boy: b[1], fark: b[3] - b[2], p, al: Math.abs(al), x, z, bx: [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0]))] }); }
  for (const y of v.y) Y.push({ ...y, p: nok(y.p, 0) }); for (const s of v.s || []) S.push([s[0] + X, s[1] + Z, M.adlar[s[5]], s[6]]);
}
// Binalar 50 m'lik gözlere dizilir ki arama hızlı olsun
const goz = new Map(), an = (x, z) => Math.floor(x / 50) + "_" + Math.floor(z / 50); for (const b of B) for (const a of new Set(b.p.concat([[b.x, b.z]]).map((q) => an(...q)))) (goz.get(a) || goz.set(a, []).get(a)).push(b);
const yakin = (x, z) => goz.get(an(x, z)) || [];
const hata = {}, ekle = (t, x, z) => (hata[t] ||= []).push([Math.round(x), Math.round(z)]);
let km = 0; const adsiz = new Set();
for (const y of Y) for (let q = 1; q < y.p.length; q++) { const [a, b] = [y.p[q - 1], y.p[q]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (y.k > 1) continue; km += L / 1000; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (yakin(x, z).some((c) => icinde(c.p, x, z))) ekle("yol binanın içinden geçiyor", x, z); if (y.n < 0) adsiz.add(y.id); }
for (const b of B) {
  if (b.al < 4 || !isFinite(b.boy) || b.boy < 2) ekle("bozuk bina", b.x, b.z);
  if (b.boy > 80) ekle("aşırı yüksek bina", b.x, b.z);
  for (const c of yakin(b.x, b.z)) if (c !== b && Math.hypot(c.x - b.x, c.z - b.z) < 2 && Math.min(b.al, c.al) / Math.max(b.al, c.al) > 0.6) ekle("aynı yerde iki bina", b.x, b.z);
}
for (const s of S) if (!s[2]) ekle("adsız tabela", s[0], s[1]);
const f = "veri/cephe/" + kod + ".json", cephe = fs.existsSync(f) ? oku(f).bina.length : 0, apt = B.filter((b) => b.kod % 10 < 2 && b.al > 60), yuk = B.filter((b) => ((b.kod % 1000) / 100 | 0) >= 2).length, yz = (a, b) => `${a} / ${b} (% ${((100 * a) / Math.max(1, b)).toFixed(1)})`;
const ozet = { ilce: kart.ad, bina: B.length, yolKm: +km.toFixed(1), gercekTabela: S.length, yuksekligiGercekBina: yz(yuk, B.length), cephesiFotografliBina: yz(cephe, apt.length), hatalar: Object.fromEntries(Object.entries(hata).map(([k, l]) => [k, l.length])) };
console.log(ozet); fs.mkdirSync("veri/rapor", { recursive: true }); fs.writeFileSync(`veri/rapor/${kod}.json`, JSON.stringify({ ...ozet, yerler: hata }));
if (!B.length || !Y.length) { console.error("HATA: ilçe boş"); process.exit(1); }
const agir = ["bozuk bina", "aşırı yüksek bina", "adsız tabela"].filter((t) => hata[t]); if (agir.length) { console.error("GEÇMEDİ:", agir.join(", ")); process.exit(1); }
