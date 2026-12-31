// Kare süresini aynı yerde, parçaları tek tek kapatarak ölçer
export default async ({ send, js, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?yer=Atakum Sahil" }); for (let i = 0; i < 160 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  for (let q = 0; q < 40 && (await js("sc.sehir.mesgul()")); q++) await sleep(200); await sleep(2500);
  const olc = async (ad) => { await sleep(500); await js("window.__n=0;window.__t=performance.now();(function f(){window.__n++;if(performance.now()-window.__t<2500)requestAnimationFrame(f);else window.__s=(performance.now()-window.__t)/window.__n})();1"); await sleep(2800); console.log(ad.padEnd(22), (+(await js("window.__s"))).toFixed(1), "ms"); };
  await js("window.sabit=1;sc.renderer.setPixelRatio(1);window.__S=sc.scene;1");
  await olc("hepsi"); const T = async (ad, ac, kapa) => { await js(kapa + ";1"); await olc(ad + " kapalı"); await js(ac + ";1"); };
  await T("gölge", "window.__S.traverse(o=>{if(o.isDirectionalLight)o.castShadow=true})", "window.__S.traverse(o=>{if(o.isDirectionalLight)o.castShadow=false})");
  await T("bütün parçalar", "for(const p of sc.sehir.parca.values())p.kok.visible=true", "for(const p of sc.sehir.parca.values())p.kok.visible=false");
  const G = async (ad, sart) => T(ad, `window.__S.traverse(o=>{if(o.__k){o.visible=true;o.__k=0}})`, `window.__S.traverse(o=>{if(o.visible&&o.isMesh&&(${sart})){o.__k=1;o.visible=false}})`);
  await G("donatı+insan+araç", "o.isInstancedMesh&&!o.material.alphaTest||o.isSkinnedMesh");
  await G("deniz", "o.geometry.type==='PlaneGeometry'&&o.material.normalMap");
  await T("çizim", "sc.renderer.render=window.__r", "window.__r=sc.renderer.render;sc.renderer.render=()=>{}");
  await olc("hepsi tekrar");
  console.log(await js("JSON.stringify(sc.durum())"));
};
