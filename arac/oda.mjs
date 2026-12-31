// oda: vite 4401'de çalışırken; public/varlik/oda_6.webp (market) ve oda_7.webp (giyim) üretir
import fs from "fs";
export default async ({ send, js, sleep }) => {
  await send("Page.navigate", { url: "http://localhost:4401/arac/oda.html" }); for (let i = 0; i < 120 && !(await js("!!window.hazir")); i++) await sleep(300); if (!(await js("!!window.hazir"))) return console.log("bitmedi", await js("String(window.HATA)"), await js("(window.sonuc||[]).length"));
  for (const i of [0, 1]) { const b = Buffer.from(await js(`window.sonuc[${i}]`), "base64"); fs.writeFileSync(`E:/askergame/samsuncity/public/varlik/oda_${6 + i}.webp`, b); console.log("oda", 6 + i, b.length); }
};
