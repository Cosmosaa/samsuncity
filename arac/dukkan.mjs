// Dükkân önleri: eczane, market, lokanta, kafe, banka, genel: [x, z, göz m, bakış x, z, m] -> .indir/gel/f*.png
const N = [[-5790,-5640,2,-5800,-5655,4],[-5664.15,-4782.7,1.7,-5668.3,-4787.1,1.2],[-5660,-4778.3,2.2,-5668.3,-4787.1,2.6],[-5846.9,-5251.8,2.2,-5840.4,-5241.6,2.6],[-5654.3,-5210.3,4,-5630.4,-5203.2,8],[-4789.42,-5281.21,1.6,-4792.2,-5278.5,0.6]];
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 160 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("for(const q of ['gel','kaynak','tuslar','harita','hiz','yer'])document.getElementById(q)&&(document.getElementById(q).style.visibility='hidden');1");
  for (const [i, k] of N.entries()) {
    await js(`(()=>{const k=${JSON.stringify(k)};sc.git(k[0],k[1]);sc.sabit=[k[0],k[1],k[2],k[3],k[4],k[5]];return 1})()`); await sleep(1000); for (let q = 0; q < 25 && (await js("sc.sehir.mesgul()")); q++) await sleep(200); await sleep(1500); await shot(`E:/askergame/samsuncity/.indir/gel/f${i}.png`);
  }
  console.log(await js("JSON.stringify(sc.durum())"));
};
