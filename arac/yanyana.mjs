// Atakum'un altı noktası: oyun ve uydu aynı çerçevede, .indir/gel/k{n}{a,b}.png
const N = [[41.3315, 36.2850], [41.3452, 36.2550], [41.3535, 36.2350], [41.3610, 36.2130], [41.3330, 36.2600], [41.3440, 36.2250]];
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("document.getElementById('gel').style.visibility=document.getElementById('kaynak').style.visibility='hidden';sc.gel.cevir('kus');1");
  for (const [i, [la, lo]] of N.entries()) { await js(`Object.assign(sc.gel.mrk,{x:sc.gel.xz(${la},${lo})[0],z:sc.gel.xz(${la},${lo})[1],en:480});1`); await sleep(800); for (let k = 0; k < 24 && (await js("sc.sehir.mesgul()")); k++) await sleep(200); await sleep(900); await shot(`E:/askergame/samsuncity/.indir/gel/k${i}a.png`); await js("sc.gel.cevir('uydu');1"); await sleep(2200); await shot(`E:/askergame/samsuncity/.indir/gel/k${i}b.png`); await js("sc.gel.cevir('uydu');1"); }
};
