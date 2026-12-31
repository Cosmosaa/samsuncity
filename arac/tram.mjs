// Tramvay ve hız: Türk-İş durağı, tramvay hareketi, sabit fps, çarpışma
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir")); i++) await sleep(250);
  const o = "E:/askergame/samsuncity/.indir/t"; await sleep(6000); console.log("sahil", await js("JSON.stringify(sc.durum())")); await shot(o + "0.png");
  await js("(()=>{const x=(36.2705-36.33225)*111320*Math.cos(41.28939*Math.PI/180),z=(41.28939-41.3322)*111070;sc.git(x,z);const t=sc.sahil.tram;})()"); await sleep(5000);
  console.log(await js(`(()=>{const u=sc.sur;const p=sc.sahil.parcalar;return JSON.stringify({...sc.durum(),yakinBolum:p.length,don:sc.sahil.TUR.map(t=>t.im.count)})})()`));
  for (let i = 0; i < 40 && !(await js("sc.sahil.parcalar.length>4")); i++) await sleep(400);
  const bak = `window.kameraEl=c=>{const h=sc.sahil.parcalar[0];if(!h)return;const s=Math.sin(h.yon),k=Math.cos(h.yon),X=h.x+s*12+k*6,Z=h.z+k*12-s*6;c.position.set(X,sc.sehir.yer(X,Z)+2.6,Z);c.lookAt(h.x-s*5,sc.sehir.yer(h.x,h.z)+1.6,h.z-k*5);c.fov=62;c.updateProjectionMatrix()};1`;
  await js(bak); await sleep(500); await shot(o + "1.png"); const a = await js("JSON.stringify(sc.sahil.parcalar.slice(0,1).map(p=>[p.x,p.z,p.hiz]))"); await sleep(2000); console.log(a, await js("JSON.stringify(sc.sahil.parcalar.slice(0,1).map(p=>[p.x,p.z,p.hiz]))"));
  console.log("durakta duran", await js("sc.sahil.tram.filter(t=>t.bekle>0).length"), "/", await js("sc.sahil.tram.length"));
  console.log(await js(`(()=>{const D=[];for(const t of sc.sehir.parca.values()){const n=t.veri?.n||[];for(let i=0;i<n.length;i+=4)if(n[i]===5)D.push([n[i+1]+t.i*400,n[i+2]+t.j*400,n[i+3]])}if(!D.length)return "durak yok";const [X,Z,a]=D[0],s=Math.sin(a),k=Math.cos(a),y=sc.sehir.yer(X,Z);window.kameraEl=c=>{c.position.set(X+s*7+k*11,y+3,Z+k*7-s*11);c.lookAt(X,y+1.2,Z);c.updateProjectionMatrix()};return "durak "+D.length})()`)); await sleep(700); await shot(o + "2.png");
  await js(`(()=>{const v=sc.sahil.parcalar[2];window.kameraEl=null})()`); await sleep(600); await shot(o + "3.png"); console.log(await js("JSON.stringify(sc.durum())"));
};
