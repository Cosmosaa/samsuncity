// Arabadan inme: her adımda konum ve kamera sayıları
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?yer=" + encodeURIComponent(process.argv[3] || "Cumhuriyet Meydanı") }); for (let i = 0; i < 90 && !(await js("!!window.hazir")); i++) await sleep(250);
  await sleep(1500); await js("window.__k=null;window.kameraEl=null;sc.inBin();1");
  for (let i = 0; i < 4; i++) { await sleep(500); console.log(await js("JSON.stringify({yaya:sc.yayaMi(),ben:sc.ben,kam:sc.camera?.position,carpK:sc.camera&&sc.sehir?.carp(sc.camera.position.x,sc.camera.position.z,.3)})")); }
  await shot("E:/askergame/samsuncity/.indir/in.png");
};
