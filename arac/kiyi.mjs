// Sahil yolu yakın karşılaştırma: Adnan Menderes boyunca 6 nokta, 170 m genişlik; oyun ve uydu. .indir/gel/c{n}{a,b}.png
const N = [[41.33915, 36.2690], [41.3407, 36.2655], [41.3425, 36.2612], [41.3440, 36.2575], [41.3462, 36.2530], [41.3375, 36.2725]];
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("document.getElementById('gel').style.visibility=document.getElementById('kaynak').style.visibility='hidden';sc.gel.cevir('kus');1");
  for (const [i, [la, lo]] of N.entries()) { await js(`Object.assign(sc.gel.mrk,{x:sc.gel.xz(${la},${lo})[0],z:sc.gel.xz(${la},${lo})[1],en:190});1`); await sleep(700); for (let k = 0; k < 24 && (await js("sc.sehir.mesgul()")); k++) await sleep(200); await sleep(900); await shot(`E:/askergame/samsuncity/.indir/gel/c${i}a.png`); await js("sc.gel.cevir('uydu');1"); await sleep(2000); await shot(`E:/askergame/samsuncity/.indir/gel/c${i}b.png`); await js("sc.gel.cevir('uydu');1"); }
};
