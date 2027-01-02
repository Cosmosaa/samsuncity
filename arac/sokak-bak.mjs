// Oyunu sokak görünümüyle aynı noktadan ve yönden çeker: [ad, enlem, boylam, yön(kuzeyden saat yönü), görüş açısı, yükseklik]
import fs from "fs";
const liste = JSON.parse(fs.readFileSync("E:/askergame/samsuncity/.indir/video1/noktalar.json", "utf8")), sec = process.argv[3]?.split(",");
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: process.argv[4] ? +process.argv[4] : 625, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?x=-5735&z=-5760" }); for (let i = 0; i < 160 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  for (const [ad, la, lo, h, fov = 55, y = 2.4] of liste.filter((q) => !sec || sec.includes(q[0]))) {
    await js(`(()=>{const [x,z]=sc.gel.xz(${la},${lo}),r=${h}*Math.PI/180;sc.git(x,z);window.hazir=false;window.kameraEl=(c)=>{c.position.set(x,sc.sehir.yer(x,z)+${y},z);c.lookAt(x+Math.sin(r)*10,sc.sehir.yer(x,z)+${y},z-Math.cos(r)*10);c.fov=${fov};c.updateProjectionMatrix()};document.querySelectorAll('body>*:not(#sahne)').forEach(e=>e.style.visibility='hidden')})();1`);
    for (let i = 0; i < 60 && !(await js("!!window.hazir&&!sc.sehir.mesgul()")); i++) await sleep(200); await sleep(1300);
    await shot(`E:/askergame/samsuncity/.indir/video1/o-${ad}.png`);
  }
};
