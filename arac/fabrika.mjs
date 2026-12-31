// İlçe fabrikası, tek komut: npm run fabrika -- <ilçe> [--indir] [--test]
//   --indir : ilçenin OpenStreetMap verisini yeniden indirir   --test : oyunu açıp sürüş, trafik ve tramvay testlerini de yapar (oyun sunucusu 4400'de açık olmalı)
// Bir adım başarısız olursa durur; harita ancak tamamı üretilince eskisinin yerine geçer
import fs from "fs"; import { spawnSync } from "child_process";
const [kod, ...sec] = process.argv.slice(2); if (!/^[a-z-]+$/.test(kod || "") || kod === "varsayilan" || !fs.existsSync(`ilce/${kod}.json`)) { console.error("Kullanım: npm run fabrika -- <ilçe>. Kartı olanlar:", fs.readdirSync("ilce").map((f) => f.slice(0, -5)).filter((f) => f !== "varsayilan").join(", ")); process.exit(1); }
const kart = JSON.parse(fs.readFileSync(`ilce/${kod}.json`));
const adim = async (ad, is) => { const t = Date.now(); console.log("\n== " + ad); const ok = await is(); console.log(`${ok ? "tamam" : "BAŞARISIZ"}: ${ad}, ${((Date.now() - t) / 1000).toFixed(0)} sn`); if (!ok) process.exit(1); };
const node = (...a) => spawnSync(process.execPath, a, { stdio: "inherit" }).status === 0;
if (sec.includes("--indir")) await adim("OpenStreetMap verisi", async () => {
  const tur = "highway building railway natural leisure landuse amenity man_made place barrier=wall waterway tourism shop".split(" ").map((t) => `way[${t}];`).join("") + "highway railway amenity shop natural=tree tourism office leisure crossing man_made place".split(" ").map((t) => `node[${t}];`).join("");
  const q = `[out:json][timeout:100][bbox:${kart.osm.kutu.join()}];(${tur});out tags geom;`, D = ".indir/" + kart.osm.dosya;
  for (const u of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) try {
    const r = await fetch(u, { method: "POST", headers: { "user-agent": "game-map-builder/1.0", "content-type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(100000) }); if (!r.ok) throw new Error(u + " " + r.status);
    const t = await r.text(), v = JSON.parse(t); if (v.remark || v.elements.length < 1000) throw new Error("eksik yanıt " + (v.remark || v.elements.length));
    if (fs.existsSync(D)) fs.copyFileSync(D, D + ".onceki"); fs.writeFileSync(D, t); console.log("öğe", v.elements.length, "tarih", v.osm3s?.timestamp_osm_base); return true;
  } catch (e) { console.warn(e.message); }
  return false;
});
await adim("Harita üretimi", () => node("arac/harita.mjs"));
await adim("İlçe kontrolü", () => node("arac/kontrol.mjs", kod));
await adim("Oyunun derlenmesi", () => node("node_modules/vite/bin/vite.js", "build", "--logLevel", "warn"));
if (sec.includes("--test")) for (const t of ["temas", "denet", "tram"]) await adim("Oyun testi: " + t, () => node("../yayla-kupasi/.arac/cek.mjs", `${process.cwd()}/arac/${t}.mjs`.replaceAll("\\", "/")));
console.log(`\n${kart.ad} hazır.`);
