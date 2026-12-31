// Kuş bakışı: aynı enlem/boylam, 320x180 m; .indir/kiyas/oyunN.png
import fs from "fs";
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir")); i++) await sleep(250);
  await js("document.querySelectorAll('body>*:not(#sahne)').forEach(e=>e.style.visibility='hidden');1");
  for (const [i, [la, lo]] of JSON.parse(fs.readFileSync("E:/askergame/samsuncity/.indir/kiyas/nokta.json")).entries()) {
    const x = (lo - 36.33225) * 111320 * Math.cos((41.28939 * Math.PI) / 180), z = (41.28939 - la) * 111070;
    await js(`sc.git(${x},${z});1`); await sleep(5000);
    await js(`window.kameraEl=c=>{const y=sc.sehir.yer(${x},${z});c.position.set(${x},y+340,${z}+.5);c.up.set(0,0,-1);c.lookAt(${x},y,${z});c.fov=29.65;c.updateProjectionMatrix()};1`); await sleep(1200); await shot(`E:/askergame/samsuncity/.indir/kiyas/oyun${i}.png`); await js("window.kameraEl=null;sc.camera.up.set(0,1,0);1");
  }
};
