// Boş kare avı: inip binerken ve dolaşırken tuvalin ortalama rengi ve tek renge düşüp düşmediği
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?yer=" + encodeURIComponent("Cumhuriyet Meydanı") }); for (let i = 0; i < 90 && !(await js("!!window.hazir")); i++) await sleep(250);
  await sleep(1000);
  await js(`window.olc=()=>new Promise(r=>requestAnimationFrame(()=>{const s=document.querySelector("#sahne canvas"),c=document.createElement("canvas");c.width=64;c.height=36;const g=c.getContext("2d");g.drawImage(s,0,0,64,36);const d=g.getImageData(0,0,64,36).data;let a=1e9,b=0,t=0;for(let i=0;i<d.length;i+=4){const v=d[i]+d[i+1]+d[i+2];a=Math.min(a,v);b=Math.max(b,v);t+=v}r({fark:b-a,ort:Math.round(t/2304/3),lost:sc.renderer.getContext().isContextLost()})}));1`);
  let bos = 0;
  for (let i = 0; i < 24; i++) {
    if (i % 4 === 0) await js("sc.inBin();1");
    if (i % 4 === 2) await js(`(()=>{const l=sc.canli.insan,a=l[${i}%l.length];window.kameraEl=(c)=>{c.position.set(a.x+Math.sin(a.yon+.5)*4,a.y+1.6,a.z+Math.cos(a.yon+.5)*4);c.lookAt(a.x,a.y+1,a.z)}})()`); else await js("window.kameraEl=null;1");
    await sleep(500);
    const o = await js("olc()"); if (o.fark < 40) { bos++; await shot(`E:/askergame/samsuncity/.indir/bos${bos}.png`); }
    console.log(i, JSON.stringify(o), await js("JSON.stringify([sc.yayaMi(),sc.camera.position.toArray().map(v=>+v.toFixed(1)),sc.camera.quaternion.toArray().map(v=>+v.toFixed(2)),+sc.camera.fov.toFixed(1)])"));
  }
  console.log("bos", bos);
};
