// Yakın plan: araç teması, bordür, balkon, temel, yaya geçidi, hız
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir")); i++) await sleep(250);
  const o = "E:/askergame/samsuncity/.indir/h"; await sleep(3500); await shot(o + "0.png"); console.log(await js("JSON.stringify(sc.durum())"));
  await js("window.kameraEl=c=>{const u=sc.sur,s=Math.sin(u.yon),k=Math.cos(u.yon);c.position.set(u.x-k*4.5+s*1.5,u.y+.7,u.z+s*4.5+k*1.5);c.lookAt(u.x,u.y+.5,u.z);c.fov=55;c.updateProjectionMatrix()};1"); await sleep(600); await shot(o + "1.png");
  const en = (kod) => js(`(()=>{const g=(px,py,pz,x,y,z)=>{window.kameraEl=c=>{c.position.set(px,py,pz);c.lookAt(x,y,z);c.fov=60;c.updateProjectionMatrix()}};const Y=sc.sehir.yer,P=[...sc.sehir.parca.values()].filter(t=>t.veri).sort((a,b)=>Math.hypot((a.i+.5)*400-sc.sur.x,(a.j+.5)*400-sc.sur.z)-Math.hypot((b.i+.5)*400-sc.sur.x,(b.j+.5)*400-sc.sur.z));${kod}})()`);
  console.log(await en(`for(const t of P)for(const [x,z,yon,w] of t.veri.g||[]){const X=x+t.i*400,Z=z+t.j*400,s=Math.sin(yon),k=Math.cos(yon);if(sc.sehir.carp(X-s*11+k*3,Z-k*11-s*3,1))continue;g(X-s*11+k*3,Y(X,Z)+2.6,Z-k*11-s*3,X,Y(X,Z)+.4,Z);return "geçit "+[X|0,Z|0]}return "geçit yok"`)); await sleep(900); await shot(o + "2.png");
  console.log(await en(`for(const t of P){const d=t.balkon;for(let i=0;i<d.length;i+=70){const X=d[i]+t.i*400,Z=d[i+2]+t.j*400,yo=d[i+3],s=Math.sin(yo),k=Math.cos(yo);if(Math.hypot(X-sc.sur.x,Z-sc.sur.z)>120||[4,9,14].some(q=>sc.sehir.carp(X+s*q+k*q*.4,Z+k*q-s*q*.4,.8)))continue;g(X+s*14+k*6,Y(X,Z)+2.2,Z+k*14-s*6,X,Y(X,Z)+4,Z);return "balkon "+sc.sehir.parca.size}}return "balkon yok"`)); await sleep(900); await shot(o + "3.png");
  await js("window.kameraEl=null;1"); await js("sc.git(-3300,-1500)"); await sleep(6500); await shot(o + "4.png"); console.log(await js("JSON.stringify(sc.durum())"));
  await js("window.surucu=()=>({gaz:true,yon:0});1"); await sleep(3000); await shot(o + "5.png"); console.log(await js("JSON.stringify(sc.durum())"));
};
