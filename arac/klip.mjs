// Tanıtım klibi çekimi: saat elle ilerletilir, her kare tam kalitede çizilir, tuvalden alınır.
// cek.mjs ile: klip.mjs <sahne,sahne> [bak]   bak: yalnız baş, orta, son kare. Çıktı .indir/klip/<sahne>/0000.jpg
import fs from "fs"; import { SAHNE } from "./klip-sahne.mjs";
export default async ({ send, js, sleep }) => {
  const sec = (process.argv[3] || "").split(","), bak = process.argv[4] === "bak", K = "E:/askergame/samsuncity/.indir/klip/", son = Date.now() + (+process.argv[5] || 100) * 1000;
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{const raf=window.requestAnimationFrame.bind(window),now=performance.now.bind(performance);let on=false,t=0,q=new Map(),id=1e6;performance.now=()=>on?t:now();window.requestAnimationFrame=(f)=>{if(!on)return raf(f);q.set(++id,f);return id};const caf=window.cancelAnimationFrame.bind(window);window.cancelAnimationFrame=(i)=>q.delete(i)||caf(i);
    window.kuy=()=>q.size;window.elle=()=>{t=now();on=true};window.serbest=()=>{on=false;const l=[...q.values()];q.clear();l.forEach(raf)};window.adim=(ms)=>{t+=ms;const l=[...q.values()];q.clear();for(const f of l)f(t)};let s=5;Math.random=()=>(s=(s*1664525+1013904223)>>>0)/4294967296})()` });
  await send("Emulation.setDeviceMetricsOverride", { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
  let ilk = true;
  for (const s of SAHNE.filter((q) => sec.includes(q.ad))) {
    const N = Math.round(s.sn * 30), D = K + s.ad + (bak ? "-bak" : ""); fs.mkdirSync(D, { recursive: true }); const ist = bak ? [0, N >> 2, N >> 1, N - 1] : null;
    if (!bak && fs.readdirSync(D).length >= N) { console.log(s.ad, "hazır"); continue; }
    if (ilk) { await send("Page.navigate", { url: "http://localhost:4400/?x=-5180&z=-4760" }); for (let i = 0; i < 200 && !(await js("!!window.hazir&&!!(window.sc&&sc.gel)")); i++) await sleep(250); ilk = false; } else await js("serbest();1");
    await js(`window.kameraEl=null;window.surucu=null;(()=>{const a=sc.gel.xz(${s.yer});sc.git(a[0],a[1]);window.hazir=false})();1`); for (let i = 0; i < 120 && !(await js("!!window.hazir&&!sc.sehir.mesgul()")); i++) await sleep(250);
    await js("elle();1"); for (let i = 0; i < 80 && !(await js("kuy()")); i++) await sleep(50); await js(`window.LL=(a,b)=>sc.gel.xz(a,b);window.Y=(x,z)=>Math.max(0,sc.sehir.yer(x,z));window.kt=0;(()=>{${s.kur || ""}})();window.kameraEl=(c,o)=>{(${s.kam})(c,window.kt,o);c.updateProjectionMatrix()};1`);
    for (let i = 0; i < (s.isin ?? 20); i++) await js(`kt=${(i - (s.isin ?? 20)) / 30 * (s.hiz || 1)};adim(${33.333 * (s.hiz || 1)});1`);
    for (let i = 0; i < 60 && (await js("sc.sehir.mesgul()")); i++) { await sleep(200); }
    const t0 = Date.now(); let n = 0;
    for (let i = 0; i < N; i++) {
      const f = `${D}/${String(i).padStart(4, "0")}.jpg`, al = ist ? ist.includes(i) : true;
      const r = await js(`kt=${(i / 30) * (s.hiz || 1)};adim(${33.333 * (s.hiz || 1)});${al ? "sc.renderer.domElement.toDataURL('image/jpeg',.95)" : "1"}`);
      if (al) { if (!/^data:image/.test(r || "")) throw new Error(s.ad + " kare alınamadı " + i + " " + (await js("(()=>{try{adim(33);return \"adım tamam, bağlam kayıp: \"+sc.renderer.getContext().isContextLost()}catch(e){return e.stack.slice(0,300)}})()"))); fs.writeFileSync(f, Buffer.from(r.slice(23), "base64")); n++; }
    }
    console.log(s.ad, n, "kare", ((Date.now() - t0) / 1000).toFixed(0), "sn", s.bilgi ? await js(s.bilgi) : "");
    if (Date.now() > son) { console.log("süre doldu"); break; }
  }
};
