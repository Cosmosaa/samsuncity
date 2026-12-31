// Sahil yolu kesiti: uydu + ham OSM çizgileri, 64 m genişlik. .indir/gel/y{n}.png
const N = [[41.33745, 36.2731], [41.3391, 36.26865], [41.3403, 36.2660], [41.3421, 36.2620], [41.3432, 36.2592], [41.3440, 36.25745], [41.3455, 36.2548], [41.3474, 36.2512]];
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 800, height: 520, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("document.getElementById('gel').style.visibility=document.getElementById('kaynak').style.visibility='hidden';sc.gel.cevir('kus');sc.gel.cevir('uydu');sc.gel.cevir('yol');1");
  for (const [i, [la, lo]] of N.entries()) { await js(`Object.assign(sc.gel.mrk,{x:sc.gel.xz(${la},${lo})[0],z:sc.gel.xz(${la},${lo})[1],en:80});1`); await sleep(3200); await shot(`E:/askergame/samsuncity/.indir/gel/y${i}.png`); }
};
