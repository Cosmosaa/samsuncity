// Gerçek fotoğraf noktalarından bakış: [enlem, boylam, göz m, bakış enlemi, boylamı, m]. .indir/gel/f*.png
const N = [[41.33268, 36.28737, 1.7, 41.33335, 36.2860, 1.4], [41.3341, 36.2800, 6.5, 41.3352, 36.2768, 3], [41.33795, 36.2714, 1.7, 41.3385, 36.2702, 1.4], [41.3408, 36.2650, 1.7, 41.3416, 36.2632, 1.6], [41.33385, 36.26465, 4, 41.3345, 36.2630, 2.5], [41.3419, 36.2626, 14, 41.3426, 36.2607, 1]];
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 160 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("for(const q of ['gel','kaynak','tuslar','harita','hiz','yer'])document.getElementById(q)&&(document.getElementById(q).style.visibility='hidden');1");
  for (const [i, k] of N.entries()) {
    await js(`(()=>{const a=sc.gel.xz(${k[0]},${k[1]}),b=sc.gel.xz(${k[3]},${k[4]});sc.git(a[0],a[1]);sc.sabit=[a[0],a[1],${k[2]},b[0],b[1],${k[5]}];return 1})()`); await sleep(1200); for (let q = 0; q < 30 && (await js("sc.sehir.mesgul()")); q++) await sleep(200); await sleep(2200); await shot(`E:/askergame/samsuncity/.indir/gel/f${i}.png`);
  }
  console.log(await js("JSON.stringify([sc.sehir.M.yazi,sc.durum()])"));
};
