// Düzeltme formu (yol ve bina, gerçek tıklama) ve iskelede yürüme
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("sc.gel.cevir('kus');sc.gel.cevir('yol');sc.gel.cevir('bina');1"); await sleep(2500);
  const tikla = async (x, z) => { await js(`Object.assign(sc.gel.mrk,{x:${x},z:${z},en:200});1`); await sleep(400); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: 640, y: 360, button: "left", clickCount: 1 }); await sleep(300); };
  const doldur = async (ad, v) => { await js(`document.querySelector('#gel form [name=${ad}]').value='${v}';document.querySelector('#gel form').requestSubmit();1`); await sleep(700); };
  const [bx, bz] = JSON.parse(await js("(()=>{const b=sc.gel.veri.bina.find(b=>b.k==='osm'&&Math.hypot(b.w[0]+5274,b.w[1]+5493)<150),w=b.w.slice(0,-2);let x=0,z=0;for(let i=0;i<w.length;i+=2){x+=w[i];z+=w[i+1]}return JSON.stringify([x/w.length*2,z/w.length*2])})()"));
  await tikla(bx, bz); console.log("bina formu:", await js("document.querySelector('#gel form').innerText.replace(/\\n/g,' | ')")); await doldur("kat", 7);
  const [yx, yz] = JSON.parse(await js("(()=>{const y=sc.sehir.yol(-5274,-5493,60,true);return JSON.stringify([y.x,y.z])})()"));
  await tikla(yx, yz); console.log("yol formu:", await js("document.querySelector('#gel form').innerText.replace(/\\n/g,' | ')")); await doldur("serit", 2); await shot("E:/askergame/samsuncity/.indir/gel/form.png");
  console.log("kayit:", await js("fetch('/gel/duzeltme').then(r=>r.text()).then(t=>t.replace(/\\s+/g,' '))"));
  console.log("gecersiz:", await js("fetch('/gel/duzeltme',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({tur:'yol',id:'../x',veri:{}})}).then(r=>r.status)"));
  await js("sc.gel.cevir('kus');sc.gel.cevir('yol');sc.gel.cevir('bina');1");
  // Halk İskelesi: kıyıdan denize yürü
  const [ax, az, cx, cz] = JSON.parse(await js("(()=>{let en=null;for(const t of sc.sehir.parca.values())for(const p of t.veri?.p||[])if(p[0]===5){const q=[];for(let i=1;i<p.length;i+=2)q.push([p[i]+t.i*400,p[i+1]+t.j*400]);q.sort((a,b)=>a[1]-b[1]);const L=q.at(-1)[1]-q[0][1];if(!en||L>en.L)en={L,a:q.slice(-2),c:q.slice(0,2)}}const o=l=>[(l[0][0]+l[1][0])/2,(l[0][1]+l[1][1])/2];return JSON.stringify([...o(en.a),...o(en.c)])})()"));
  await js(`sc.inBin();Object.assign(sc.ben,{x:${ax}+(${cx - ax})*.3,z:${az}+(${cz - az})*.3,yon:Math.atan2(${cx - ax},${cz - az})});(()=>{const b=sc.ben;for(let d=0;d<30;d+=.5)for(const s of [d,-d])if(sc.sehir.iskelede(b.x+s,b.z)&&sc.sehir.iskelede(b.x+s+.6,b.z)){b.x+=s+.3;return}})();window.surucu=()=>({gaz:true,kos:true,yon:0});1`); await sleep(6000);
  console.log("iskele:", await js("JSON.stringify({yaya:sc.yayaMi(),y:+sc.ben.y.toFixed(2),deniz:+sc.sehir.yer(sc.ben.x,sc.ben.z).toFixed(1),x:sc.ben.x|0,z:sc.ben.z|0})"), "bas", ax | 0, az | 0); await shot("E:/askergame/samsuncity/.indir/gel/iskele.png");
};
