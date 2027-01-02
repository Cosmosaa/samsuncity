// Samsun klibinin yazıları: saydam 1080x1920 PNG -> .indir/klip/y-*.png
import fs from "fs";
export default async ({ send, js, sleep }) => {
  const f = (w) => fs.readFileSync(`E:/askergame/yayla-kupasi/node_modules/@fontsource/barlow-condensed/files/${w}.woff2`, "base64");
  const face = ["latin", "latin-ext"].map((k) => `@font-face{font-family:B;font-style:italic;font-weight:800;src:url(data:font/woff2;base64,${f(`barlow-condensed-${k}-800-italic`)});unicode-range:${k === "latin" ? "U+0000-00FF,U+0131,U+2000-206F" : "U+0100-0130,U+0132-024F"}}`).join("");
  await send("Emulation.setDeviceMetricsOverride", { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false }); await send("Page.navigate", { url: "about:blank" }); await sleep(300);
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  await js(`document.head.innerHTML=${JSON.stringify(`<style>${face}
    body{margin:0;width:1080px;height:1920px;font:italic 800 120px/1 B;color:#fff;text-align:center;overflow:hidden}
    div{position:absolute;left:60px;right:60px;top:270px;text-shadow:0 4px 0 #0008,0 6px 34px #000b}
    b{color:#ffcf3f} .buyuk{font-size:250px;line-height:.86;letter-spacing:-4px} .ilk{font-size:96px}
    .son p{font-size:82px;margin:44px 0 0} .rozet{top:auto;bottom:330px;font-size:40px} .rozet i{display:inline-block;background:#111a;padding:8px 24px 12px;border-radius:8px;text-shadow:none} .kunye{top:auto;bottom:250px;font-size:30px}</style>`)};1`);
  const T = {
    acilis: '<div class="ilk"><span class="buyuk">SAMSUN</span><br><br style="line-height:.2">Bu oyun <b>senin şehrinde</b></div>', sahil: "<div>Atakum <b>sahili</b></div>", sokak: "<div>Gerçek <b>yollar</b></div>", cadde: "<div>Gerçek <b>sokaklar</b></div>", tram: "<div>Tramvay<br><b>yanından geçiyor</b></div>",
    gaz: "<div>Atla arabaya</div>", arka: "<div><b>Bas gaza!</b></div>", mahalle: "<div>Senin sokağın da<br><b>burada olabilir</b></div>",
    iskele: '<div class="buyuk">SAMSUN<br><b>CITY</b></div>', soru: '<div class="son" style="top:760px"><p style="margin:0">Önce nereyi<br>görmek istersin?<br><b>Yoruma yaz</b></p></div><div class="kunye">Harita: © OpenStreetMap katkıcıları. Zemin: Copernicus Sentinel</div>',
    rozet: '<div class="rozet"><i>YAPIM AŞAMASINDA</i></div>',
  };
  for (const [k, v] of Object.entries(T)) { await js(`document.body.innerHTML=${JSON.stringify(v)};document.fonts.ready.then(()=>1)`); await sleep(250); fs.writeFileSync(`E:/askergame/samsuncity/.indir/klip/y-${k}.png`, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64")); }
};
