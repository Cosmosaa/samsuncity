// Yukarıdan ve yerden görünüş
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?yer=" + encodeURIComponent("Cumhuriyet Meydanı") });
  const L = [["Cumhuriyet Meydanı", "c.position.set(520,230,-620);c.lookAt(-200,10,100)"], ["Büyük Cami", "c.position.set(120,42,-640);c.lookAt(40,8,-571)"], ["Atakum Sahil", ""], ["Amisos Tepesi", ""]];
  for (const [k, [ad, kam]] of L.entries()) {
    if (k) await js(`(()=>{window.hazir=false;const y=sc.sehir.M.yer.find(q=>q.ad===${JSON.stringify(ad)});sc.git(y.x,y.z,y.ad)})()`);
    for (let i = 0; i < 60 && !(await js("!!window.hazir")); i++) await sleep(250);
    await js(kam ? `window.kameraEl=(c)=>{${kam}};1` : "window.kameraEl=null;1"); await sleep(1500); await shot(`E:/askergame/samsuncity/.indir/t${k}.png`); console.log(ad, JSON.stringify(await js("sc.durum()")));
  }
};
