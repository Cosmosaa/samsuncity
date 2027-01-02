// Bulvarda yaklaşık 40 sn dolaşır: ekran kartı kaybı, geometri belleği ve bulvar ile ön yüzlerin üçgen payı
export default async ({ send, js, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?x=-5735&z=-5760" }); for (let i = 0; i < 160 && !(await js("!!window.hazir")); i++) await sleep(250);
  for (const [x, z] of [[-5735, -5760], [-5800, -5803], [-5868, -5838], [-5905, -5862], [-5943, -5887], [-5800, -5803], [-5905, -5862]]) { await js(`sc.git(${x},${z});1`); await sleep(5500); console.log(x, await js("JSON.stringify({...sc.bellek(),fps:sc.durum().fps,ucgen:sc.durum().ucgen,js:Math.round(performance.memory.usedJSHeapSize/1e6)})")); }
  console.log(await js(`(()=>{const l=[];sc.scene.traverse((m)=>{if(!m.isMesh||!m.geometry?.attributes.position)return;const g=m.geometry,t=(g.index?g.index.count:g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);l.push([Math.round(t/1000),g.type,m.isInstancedMesh?m.count:0,m.visible&&m.parent.visible])});return JSON.stringify(l.sort((a,b)=>b[0]-a[0]).slice(0,14))})()`));
};
