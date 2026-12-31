// Trafik ve yaya denetimi: sayılar, hızlar, sıkışma, görüntüler
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?yer=" + encodeURIComponent(process.argv[3] || "Samsun Garı") }); for (let i = 0; i < 90 && !(await js("!!window.hazir")); i++) await sleep(250);
  const o = "E:/askergame/samsuncity/.indir/c", S = () => js("(()=>{const t=sc.canli.trafik,v=t.map(a=>a.hiz);return JSON.stringify({...sc.durum(),ort:+(v.reduce((a,b)=>a+b,0)/v.length*3.6).toFixed(0),duran:v.filter(q=>q<.5).length,cokBekleyen:t.filter(a=>a.bekle>8).length,park:[...sc.canli.park.values()].reduce((a,l)=>a+l.length,0)})})()");
  await sleep(1500); console.log(await S()); await shot(o + "0.png"); await sleep(5000); console.log(await S());
  await js("(()=>{let e=null;for(const a of sc.canli.trafik){const n=sc.canli.trafik.filter(b=>Math.hypot(a.x-b.x,a.z-b.z)<45).length;if(!e||n>e.n)e={n,a}}const a=e.a;window.kameraEl=(c)=>{c.position.set(a.x-Math.sin(a.yon)*9+Math.cos(a.yon)*4,a.y+3.2,a.z-Math.cos(a.yon)*9-Math.sin(a.yon)*4);c.lookAt(a.x+Math.sin(a.yon)*4,a.y+.8,a.z+Math.cos(a.yon)*4);c.fov=60;c.updateProjectionMatrix()}})()"); await sleep(1200); await shot(o + "1.png");
  await js("(()=>{let e=null;for(const a of sc.canli.insan){const n=sc.canli.insan.filter(b=>Math.hypot(a.x-b.x,a.z-b.z)<14).length;if(!e||n>e.n)e={n,a}}const a=e.a;window.kameraEl=(c)=>{c.position.set(a.x+Math.sin(a.yon+.5)*4,a.y+1.6,a.z+Math.cos(a.yon+.5)*4);c.lookAt(a.x,a.y+1,a.z);c.fov=52;c.updateProjectionMatrix()}})()"); await sleep(900); await shot(o + "2.png");
  await js("window.kameraEl=null;sc.inBin();1"); await sleep(1500); console.log("yaya", await js("sc.yayaMi()"), await js("bilgi.textContent")); await shot(o + "3.png"); console.log(await S());
};
