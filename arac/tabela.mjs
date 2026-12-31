// Gerçek tabelalar: en kalabalık üç cephe ve Mastika/Mikel gibi adla arananlar
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir")); i++) await sleep(250);
  await sleep(2500); const o = "E:/askergame/samsuncity/.indir/g";
  console.log(await js(`(()=>{const L=[];window.L=L;for(const t of sc.sehir.parca.values())for(const q of t.veri?.s||[])L.push({X:q[0]+t.i*400,Z:q[1]+t.j*400,q,ad:sc.sehir.M.adlar[q[5]]});return "yakın tabela "+L.length+": "+L.slice(0,25).map(a=>a.ad).join(", ")})()`));
  const git = (i, sec) => js(`(()=>{const c=L.filter(a=>${sec}).map(a=>({a,n:L.filter(b=>Math.hypot(a.X-b.X,a.Z-b.Z)<22&&a.q[2]*b.q[2]+a.q[3]*b.q[3]>.9).length})).filter(({a})=>[5,9,14].every(d=>!sc.sehir.carp(a.X+a.q[2]*d+a.q[3]*d*.5,a.Z+a.q[3]*d-a.q[2]*d*.5,.6))).sort((a,b)=>b.n-a.n);const e=c[${i}%Math.max(1,c.length)];if(!e)return "yok";const {X,Z,q}=e.a,y=q[7];window.kameraEl=c=>{const px=X+q[2]*13+q[3]*7,pz=Z+q[3]*13-q[2]*7;c.position.set(px,Math.max(y+2.3,sc.sehir.yer(px,pz)+1.6),pz);c.lookAt(X,y+3.4,Z);c.fov=62;c.updateProjectionMatrix()};return e.a.ad+" x"+e.n})()`);
  for (const [i, s] of [[0, "true"], [9, "true"], [0, "/mastika|mikel|taşocak|deniz k/i.test(a.ad)"], [1, "/mastika|mikel|taşocak|deniz k|restaurant hut|bafra pide/i.test(a.ad)"]].entries()) { console.log(await git(...s)); await sleep(700); await shot(o + i + ".png"); }
  await js("window.kameraEl=null;1"); await sleep(2500); console.log(await js("JSON.stringify(sc.durum())"));
};
