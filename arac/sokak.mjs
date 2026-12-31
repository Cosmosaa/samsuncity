// Sokak seviyesi: Atatürk Bulvarı, Adnan Menderes (bisiklet yolu), Atakent Bulvarı, ara sokak; .indir/gel/z*.png
const N = [["Atatürk", 41.3335, 36.2790], ["Adnan Menderes", 41.3458, 36.2540], ["Atakent", 41.3560, 36.2290], ["sokak", 41.3440, 36.2540]];
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("document.getElementById('kaynak').style.visibility=document.getElementById('tuslar').style.visibility='hidden';1");
  for (const [i, [ad, la, lo]] of N.entries()) {
    await js(`(()=>{const [x,z]=sc.gel.xz(${la},${lo});let e=null;sc.git(x,z);window.hedefAd=${JSON.stringify(ad)};return 1})()`); await sleep(1500); for (let k = 0; k < 40 && (await js("sc.sehir.mesgul()")); k++) await sleep(200); await sleep(800);
    console.log(ad, await js(`(()=>{const [x,z]=sc.gel.xz(${la},${lo});let e=null;for(const t of sc.sehir.parca.values())for(const y of t.veri?.y||[]){if(${ad === "sokak" ? "y.k!==1" : `!(sc.sehir.M.adlar[y.n]||'').startsWith(${JSON.stringify(ad)})`})continue;for(let i=2;i<y.p.length;i+=2){const X=(y.p[i]+y.p[i-2])/2+t.i*400,Z=(y.p[i+1]+y.p[i-1])/2+t.j*400,d=Math.hypot(X-x,Z-z);if(!e||d<e.d)e={d,X,Z,yon:Math.atan2(y.p[i]-y.p[i-2],y.p[i+1]-y.p[i-1]),w:y.w,s:y.s,ad:sc.sehir.M.adlar[y.n]}}}Object.assign(sc.sur,{x:e.X,z:e.Z,yon:e.yon,vx:0,vz:0,hiz:0,y:sc.sehir.yer(e.X,e.Z)+.2});return JSON.stringify({ad:e.ad,uzak:e.d|0,en:e.w,serit:e.s})})()`));
    await sleep(2200); await shot(`E:/askergame/samsuncity/.indir/gel/z${i}.png`);
  }
  console.log(await js("JSON.stringify(sc.durum())"));
};
