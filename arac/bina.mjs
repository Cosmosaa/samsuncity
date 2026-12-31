// Cami, dükkân, apartman görünümü: [x, z, göz m, bakış x, z, m] -> .indir/gel/f*.png
const N = [[-4570, -5075, 6, -4596, -5028, 12], [-5480, -4870, 1.8, -5440, -4850, 4], [-5700, -4700, 1.8, -5660, -4720, 4], [-5905, -5870, 1.8, -5960, -5920, 4], [-5500, -5620, 1.8, -5560, -5585, 4], [-5760, -5790, 26, -5850, -5700, 4]];
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 160 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("for(const q of ['gel','kaynak','tuslar','harita','hiz','yer'])document.getElementById(q)&&(document.getElementById(q).style.visibility='hidden');1");
  for (const [i, k] of N.entries()) {
    await js(`(()=>{const k=${JSON.stringify(k)};sc.git(k[0],k[1]);sc.sabit=[k[0],k[1],k[2],k[3],k[4],k[5]];return 1})()`); await sleep(1000); for (let q = 0; q < 25 && (await js("sc.sehir.mesgul()")); q++) await sleep(200); await sleep(1500); await shot(`E:/askergame/samsuncity/.indir/gel/f${i}.png`);
  }
  console.log(await js("JSON.stringify(sc.durum())"));
};
