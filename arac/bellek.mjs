// Bellek: merkez, Atakum, sonra şehirde altı yer arasında gidip gelme; ekran kartı kaybı var mı
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?yer=" + encodeURIComponent("Cumhuriyet Meydanı") }); for (let i = 0; i < 110 && !(await js("!!window.hazir")); i++) await sleep(250);
  const o = "E:/askergame/samsuncity/.indir/m"; await sleep(5000); await shot(o + "0.png");
  const B = async (ad) => console.log(ad, await js("JSON.stringify({...sc.bellek(),fps:sc.durum().fps,geo:sc.renderer.info.memory.geometries,tex:sc.renderer.info.memory.textures,js:Math.round(performance.memory.usedJSHeapSize/1e6)})"));
  await B("merkez");
  for (const [ad, x, z] of [["Büyük Cami", 40, -571], ["Gar", 837, 339], ["Piazza", 1685, 1328], ["Atakum", -5261, -5516], ["Türk-İş", -5163, -4754], ["merkez", 0, 0]]) { await js(`sc.git(${x},${z});1`); await sleep(4200); await B(ad); }
  await shot(o + "1.png");
};
