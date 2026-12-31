// Cami, dükkân, apartman görünümü: [x, z, göz m, bakış x, z, m] -> .indir/gel/f*.png
const N = [[-4570, -5075, 6, -4596, -5028, 12], [-4600, -4530, 9, -4637, -4466, 12], [-7070, -6365, 5, -7103, -6311, 9], [-5938, -5905, 1.8, -5900, -5850, 4], [-5640, -5780, 2, -5700, -5745, 5], [-5760, -5790, 26, -5850, -5700, 4]];
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 160 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("for(const q of ['gel','kaynak','tuslar','harita','hiz','yer'])document.getElementById(q)&&(document.getElementById(q).style.visibility='hidden');1");
  for (const [i, k] of N.entries()) {
    await js(`(()=>{const k=${JSON.stringify(k)};sc.git(k[0],k[1]);sc.sabit=[k[0],k[1],k[2],k[3],k[4],k[5]];return 1})()`); await sleep(1000); for (let q = 0; q < 25 && (await js("sc.sehir.mesgul()")); q++) await sleep(200); await sleep(1500); await shot(`E:/askergame/samsuncity/.indir/gel/f${i}.png`);
  }
  console.log(await js("JSON.stringify(sc.durum())"));
};
