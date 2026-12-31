// Direksiyon, bina çarpması, denize düşme, uzun sürüşte parça akışı ve bellek
export default async ({ send, js, key, sleep }) => {
  await send("Page.navigate", { url: "http://localhost:4400/?yer=" + encodeURIComponent("Atakum Sahil") });
  const bek = async () => { for (let i = 0; i < 80 && !(await js("!!window.hazir&&!sc.durum().mesgul")); i++) await sleep(250); };
  await bek(); const d = () => js("[sc.sur.x.toFixed(1),sc.sur.z.toFixed(1),sc.sur.yon.toFixed(2),(sc.sur.hiz*3.6).toFixed(0)].join(' ')");
  console.log("başta", await d()); await key("keyDown", "KeyW"); await sleep(1500); await key("keyDown", "KeyA"); await sleep(900); await key("keyUp", "KeyA"); console.log("sola", await d());
  await key("keyUp", "KeyW"); await key("keyDown", "KeyS"); await sleep(2500); await key("keyUp", "KeyS"); console.log("fren/geri", await d());
  // En yakın binaya 60 km/sa ile
  console.log("bina", await js(`(async()=>{const S=sc.sehir,s=sc.sur;let e=null;for(const t of S.parca.values())for(const b of t.veri?.b||[]){const n=(b.length-5)/2;let x=0,z=0;for(let i=0;i<n;i++){x+=b[5+i*2]/n;z+=b[6+i*2]/n}x+=t.i*400;z+=t.j*400;const q=Math.hypot(x-s.x,z-s.z);if(b[1]>9&&(!e||q<e.q))e={q,x,z}}
    const a=Math.atan2(e.x-s.x,e.z-s.z),u=e.q;s.x=e.x-Math.sin(a)*40;s.z=e.z-Math.cos(a)*40;s.yon=a;s.vx=Math.sin(a)*17;s.vz=Math.cos(a)*17;let vur=0;window.surucu=()=>{vur=Math.max(vur,s.vur);return{gaz:true,yon:0}};await new Promise(r=>setTimeout(r,3000));const k=S.carp(s.x,s.z,.3);window.surucu=null;return JSON.stringify({vurus:+vur.toFixed(1),icinde:k?+k.it.toFixed(2):0,hiz:+(s.hiz*3.6).toFixed(0)})})()`));
  // Denize
  await js("sc.git(sc.sehir.M.yer[1].x,sc.sehir.M.yer[1].z);window.hazir=false;1"); await bek(); await sleep(600); const y = await d();
  await js("sc.sur.x+=140;sc.sur.z-=260;1"); let m = ""; for (let i = 0; i < 20 && !m.includes("Deniz"); i++) { await sleep(150); m = await js("bilgi.textContent"); } console.log("deniz:", m, "| önce", y, "| sonra", await d());
  // Yol boyunca hızlı gezi: 4 km
  await js("window.surucu=()=>({yon:0});1"); const b = []; for (let i = 0; i < 24; i++) { await js("sc.sur.x+=0;sc.sur.x-=170;1"); await sleep(330); b.push(await js("sc.durum().fps")); }
  await bek(); console.log("gezi fps", b.join(" "), await js("JSON.stringify({...sc.durum(),geo:sc.renderer.info.memory.geometries,parca:sc.sehir.parca.size,mb:Math.round(performance.memory.usedJSHeapSize/1e6)})"));
};
