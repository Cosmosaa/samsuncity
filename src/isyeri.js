// İşletme tabelası: renk ve yazı. Tür: 0 genel, 1 eczane, 2 market, 3 lokanta, 4 kafe, 5 fırın, 6 banka-otel-akaryakıt, 7 kuaför, 8 giyim, 9 elektronik, 10 ev-mobilya
// Zincirlerin tabela renkleri (logo: public/varlik/logo.webp; marka hakları sahiplerine aittir): [zemin, yazı]
import DUK from "../veri/dukkan-cephe.json"; // fotoğraftan okunan dükkân cepheleri
const MARKA = { "Mudo": ["#ffffff", "#1a1a1a"], "Yataş": ["#ffffff", "#1a1a1a"], "Vestel": ["#e2001a", "#ffffff"], "Bosch": ["#ffffff", "#e20015"], "Lukoil": ["#ffffff", "#d5121e"], "Mavi": ["#12355f", "#ffffff"], "Penti": ["#d6006d", "#ffffff"], "Madame Coco": ["#20262a", "#d8b25a"], "MediaMarkt": ["#df0000", "#ffffff"], "Decathlon": ["#3643ba", "#ffffff"], "İpekyol": ["#141414", "#ffffff"], "Doğtaş": ["#ffffff", "#1a1a1a"], "Mondi": ["#ffffff", "#1a1a1a"], "İstikbal": ["#ffffff", "#1b75bc"], "Beko": ["#14469f", "#ffffff"], "Arçelik": ["#ffffff", "#e2231a"], "Simit Sarayı": ["#ffffff", "#c8102e"], "A101": ["#12a5b8", "#ffffff"], "ŞOK": ["#ffd400", "#d5161e"], "BİM": ["#d9141e", "#ffffff"], "Migros": ["#f37021", "#ffffff"], "CarrefourSA": ["#1c4fa1", "#ffffff"], "File": ["#ffffff", "#1f7a3a"], "Ekomini": ["#e2231a", "#ffffff"], "Gratis": ["#5b2483", "#ffffff"], "Watsons": ["#00a19c", "#ffffff"], "Rossmann": ["#c3002d", "#ffffff"], "Vodafone": ["#e60000", "#ffffff"], "Turkcell": ["#ffffff", "#1f2a5a"], "Türk Telekom": ["#ffffff", "#0a3d8f"],
  "Ziraat Bankası": ["#d5121e", "#ffffff"], "Halkbank": ["#0a62ab", "#ffffff"], "VakıfBank": ["#fdb913", "#1a1a1a"], "Türkiye İş Bankası": ["#1b3f8b", "#ffffff"], "Garanti BBVA": ["#ffffff", "#0b7a53"], "Akbank": ["#dc0005", "#ffffff"], "Yapı Kredi": ["#10428f", "#ffffff"], "QNB": ["#ffffff", "#1c2b4a"], "DenizBank": ["#0f63a9", "#ffffff"], "TEB": ["#ffffff", "#0f8a4a"], "ING": ["#f2f2f0", "#ff6200"], "Kuveyt Türk": ["#0c6b45", "#ffffff"], "Albaraka Türk": ["#ffffff", "#58595b"], "PTT": ["#ffd200", "#12385f"],
  "Burger King": ["#502314", "#fff3dc"], "McDonald's": ["#db0007", "#ffc72c"], "Popeyes": ["#fff4e2", "#f26a21"], "Domino's": ["#ffffff", "#0b6094"], "KFC": ["#c8102e", "#ffffff"], "Komagene": ["#ffffff", "#d5121e"], "Starbucks": ["#1e2a26", "#ffffff"], "LC Waikiki": ["#1a55a5", "#ffffff"], "DeFacto": ["#17181a", "#ffffff"], "Koton": ["#17181a", "#ffffff"], "FLO": ["#f36f21", "#ffffff"], "Teknosa": ["#f58220", "#ffffff"], "Vatan Bilgisayar": ["#0b4da2", "#ffffff"], "Koçtaş": ["#ffffff", "#f47b20"], "Tekzen": ["#d71920", "#ffffff"], "Shell": ["#fbce07", "#dd1d21"], "Opet": ["#0b3f8f", "#ffffff"], "Petrol Ofisi": ["#d7141a", "#ffffff"], "BP": ["#ffffff", "#0a8a3a"], "Total": ["#ffffff", "#e2231a"] };
const ZEMIN = ["#27456b", "#c8102e", "#b5301c", "#7c2f1d", "#4a3527", "#8a5a22", "#1d3e63", "#b8323a", "#17181a"];
const RENK = ["#27456b", "#20242a", "#8a1f2d", "#1f6b57", "#5b3a78", "#a3591c", "#31506e", "#e0ddd4", "#3c3f45", "#7a2e52"];
/** [zemin, yazı, marka mı]. Marka değilse renk temsilîdir */
export function tabelaRenk(ist, ad, tur) {
  const dk = DUK[ist]; if (dk) return [dk.zemin, dk.yazi || "#ffffff", true];
  const yl = logo?.yer[ist]?.[5]; if (yl) return [yl, parseInt(yl.slice(3, 5), 16) > 140 ? "#1d1f22" : "#fdfaf2", true]; // yerel logo: zemin logonun kendi zeminidir
  const m = MARKA[ist]; if (m) return [m[0], m[1], true]; if (tur === 1) return [ZEMIN[1], "#ffffff", false];
  const i = (ad * 7) % RENK.length, z = tur && tur < 7 && ad % 3 ? ZEMIN[tur] : RENK[i]; return [z, z === "#e0ddd4" ? "#1d1f22" : "#fdfaf2", false];
}
let logo = null;
/** Logolar açılışta bir kez okunur; okunamazsa tabelada ad yazılır */
export const logoYukle = async () => { try { const oku = async (ad) => { const [yer, b] = await Promise.all([fetch(`/varlik/${ad}.json`).then((r) => r.json()), fetch(`/varlik/${ad}.webp`).then((r) => r.blob())]), im = await createImageBitmap(b); return Object.entries(yer).map(([k, q]) => [k, [...q.slice(0, 4), im, q[4]]]); }; const [zincir, yerel] = await Promise.all([oku("logo"), oku("logo-yerel")]); logo = { yer: Object.fromEntries([...yerel, ...zincir]) }; } catch (e) { console.warn("logo okunamadı", e.message); } };
/** Logoyu verilen kutuya ortalar; logosu yoksa false döner */
export function logoCiz(g, ad, x, y, w, h, pay = 0.84) { const q = logo?.yer[ad]; if (!q || DUK[ad]?.metin) return false; const s = Math.min((w * 0.94) / q[2], (h * pay) / q[3]), W = q[2] * s, H = q[3] * s; g.imageSmoothingQuality = "high"; g.drawImage(q[4], q[0], q[1], q[2], q[3], x + (w - W) / 2, y + (h - H) / 2, W, H); return true; }
const baskin = new Map();
/** Markanın belirgin rengi (tente için): renkli zemin, yoksa logodaki en doygun renk; ikisi de yoksa null */
export function markaRenk(ist) {
  if (baskin.has(ist)) return baskin.get(ist); const doy = (r, g, b) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255; let c = null; const z = MARKA[ist]?.[0] || logo?.yer[ist]?.[5], q = logo?.yer[ist];
  if (DUK[ist]?.tente) c = DUK[ist].tente;
  else if (z && doy(...[1, 3, 5].map((i) => parseInt(z.slice(i, i + 2), 16))) > 0.2) c = z;
  else if (q) { const k = document.createElement("canvas"); k.width = 48; k.height = 16; const g = k.getContext("2d", { willReadFrequently: true }); g.drawImage(q[4], q[0], q[1], q[2], q[3], 0, 0, 48, 16); const d = g.getImageData(0, 0, 48, 16).data; let t = 0, R = 0, G = 0, B = 0; for (let i = 0; i < d.length; i += 4) { const s = d[i + 3] > 128 ? doy(d[i], d[i + 1], d[i + 2]) : 0; if (s < 0.3) continue; const w = s * s; t += w; R += d[i] * w; G += d[i + 1] * w; B += d[i + 2] * w; } if (t > 3) c = "#" + [R, G, B].map((v) => Math.round((v / t) * 0.85).toString(16).padStart(2, "0")).join(""); }
  baskin.set(ist, c); return c;
}
/** Tabelada yazan ad ve dükkânın doğrama rengi (fotoğraftan) */
export const tabelaMetin = (ist) => DUK[ist]?.metin || ist, cerceve = (ist) => DUK[ist]?.cerceve;
export const logoVar = (ad) => !!logo?.yer[ad];
