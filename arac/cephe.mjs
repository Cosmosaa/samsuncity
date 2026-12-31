// Türk-İş çevresinde fotoğraftan işlenen binalar, iskele ve bulvar: .indir/gel/f*.png
const N = [[41.34275, 36.26012, 9, 41.34244, 36.25985, 3], [41.34268, 36.2602, 2, 41.34246, 36.2600, 3], [41.34284, 36.25985, 5, 41.34257, 36.25962, 4], [41.34255, 36.2606, 22, 41.3422, 36.25985, 5], [41.3447, 36.26187, 2.9, 41.3458, 36.26187, 4.2], [41.34118, 36.26075, 5, 41.3416, 36.2593, 3]];
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 200 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("for(const q of ['gel','kaynak','tuslar','harita','hiz','yer'])document.getElementById(q)&&(document.getElementById(q).style.visibility='hidden');1");
  for (const [i, k] of N.entries()) {
    await js(`(()=>{const a=sc.gel.xz(${k[0]},${k[1]}),b=sc.gel.xz(${k[3]},${k[4]});sc.git(a[0],a[1]);sc.sabit=[a[0],a[1],${k[2]},b[0],b[1],${k[5]}];return 1})()`); await sleep(1200); for (let q = 0; q < 30 && (await js("sc.sehir.mesgul()")); q++) await sleep(200); await sleep(2000); await shot(`E:/askergame/samsuncity/.indir/gel/f${i}.png`);
  }
  console.log(await js("JSON.stringify([sc.sehir.cepheler,sc.sehir.olay?.cepheler,sc.durum()])"));
};
