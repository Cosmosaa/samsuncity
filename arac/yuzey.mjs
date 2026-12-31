// yuzey: vite 4401'de çalışırken cek.mjs ile; public/varlik/{bina,yol}_{renk,kabartma}.webp üretir
import fs from "fs";
export default async ({ send, js, sleep }) => {
  await send("Page.navigate", { url: "http://localhost:4401/arac/yuzey.html" + (process.argv[3] === "yol" ? "?yol" : "") }); for (let i = 0; i < 150 && !(await js("!!window.hazir")); i++) await sleep(300);
  for (const ad of JSON.parse(await js("JSON.stringify(Object.keys(window.sonuc||{}))"))) { const b = Buffer.from(await js(`window.sonuc["${ad}"]`), "base64"); fs.writeFileSync(`E:/askergame/samsuncity/public/varlik/${ad}.webp`, b); console.log(ad, (b.length / 1e6).toFixed(2) + " MB"); }
};
