// Yeni yapı adaylarının en büyük 12'si uydu üstünde, 260 m genişlik, turuncu çizgi haritadaki binalar. .indir/gel/n{i}.png
import fs from "fs"; const A = JSON.parse(fs.readFileSync("E:/askergame/samsuncity/veri/yeni-yapi-adaylari.json")).aday.slice(0, 12);
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 520, height: 400, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("document.getElementById('gel').style.visibility=document.getElementById('kaynak').style.visibility='hidden';sc.gel.cevir('kus');sc.gel.cevir('uydu');sc.gel.cevir('bina');1");
  for (const [i, a] of A.entries()) { await js(`Object.assign(sc.gel.mrk,{x:sc.gel.xz(${a.enlem},${a.boylam})[0],z:sc.gel.xz(${a.enlem},${a.boylam})[1],en:300});1`); await sleep(2300); await shot(`E:/askergame/samsuncity/.indir/gel/n${i}.png`); }
};
