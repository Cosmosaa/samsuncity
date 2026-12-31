// Atakum pilotu görüntüleri: üstten 3 nokta, alçak kuş bakışı, sokak, iskele; .indir/gel/p*.png
export default async ({ send, js, shot, sleep }) => {
  const o = "E:/askergame/samsuncity/.indir/gel/p";
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("document.getElementById('gel').style.visibility=document.getElementById('kaynak').style.visibility='hidden';sc.gel.cevir('kus');1");
  const N = [[41.33905, 36.26935, 420], [41.3420, 36.2640, 700]];
  for (const [i, [la, lo, en]] of N.entries()) { await js(`Object.assign(sc.gel.mrk,{x:sc.gel.xz(${la},${lo})[0],z:sc.gel.xz(${la},${lo})[1],en:${en}});1`); await sleep(3000); await shot(o + i + "a.png"); await js("sc.gel.cevir('uydu');1"); await sleep(2500); await shot(o + i + "b.png"); await js("sc.gel.cevir('uydu');1"); }
  await js("sc.gel.cevir('kus');1");
  const G = [["alcak", 41.3378, 36.2690, 60, 41.3400, 36.2675, 3], ["sahil", 41.33925, 36.26955, 2.4, 41.3403, 36.2668, 2], ["iskele", 41.3404, 36.2690, 14, 41.3415, 36.2664, 0]];
  for (const [ad, la, lo, y, la2, lo2, y2] of G) { await js(`(()=>{const g=sc.gel,[x,z]=g.xz(${la},${lo}),[a,b]=g.xz(${la2},${lo2});window.kameraEl=c=>{c.position.set(x,Math.max(0,sc.sehir.yer(x,z))+${y},z);c.lookAt(a,Math.max(0,sc.sehir.yer(a,b))+${y2},b);c.fov=60;c.updateProjectionMatrix()}})();1`); await sleep(1500); await shot(o + "-" + ad + ".png"); }
  console.log(await js("JSON.stringify(sc.durum())"));
};
