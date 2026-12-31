// Türk-İş çevresi: uydu üstünde numaralı binalar (çatı okumak için). .indir/gel/m*.png
import fs from "fs"; const B = JSON.parse(fs.readFileSync("E:/askergame/samsuncity/.indir/tmp/b53.json")), C = [[41.34205, 36.2602], [41.34205, 36.2619], [41.3411, 36.2602], [41.3411, 36.2621]];
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 680, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 160 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("document.getElementById('gel').style.visibility=document.getElementById('kaynak').style.visibility='hidden';sc.gel.cevir('kus');sc.gel.cevir('uydu');1");
  for (const [i, [la, lo]] of C.entries()) {
    await js(`(()=>{const [x,z]=sc.gel.xz(${la},${lo});Object.assign(sc.gel.mrk,{x,z,en:160});document.querySelectorAll('.nm').forEach(e=>e.remove());${JSON.stringify(B)}.forEach(([a,b],n)=>{const [X,Z]=sc.gel.xz(a,b),d=document.createElement('div');d.className='nm';d.textContent=n;d.style.cssText='position:fixed;z-index:999;font:700 15px Arial;color:#ff0;text-shadow:0 0 3px #000,0 0 3px #000;left:'+(480+(X-x)*6-8)+'px;top:'+(340+(Z-z)*6-9)+'px';document.body.append(d)});return 1})()`);
    await sleep(3000); await shot(`E:/askergame/samsuncity/.indir/gel/m${i}.png`);
  }
};
