// logo: vite 4401'de çalışırken; önce arac/logo-indir.mjs. Yerel dükkân görselleri veri/logo-yerel içinden, dosya adı = dükkân adı
import fs from "fs";
export default async ({ send, js, sleep }) => {
  await send("Page.navigate", { url: "http://localhost:4401/arac/logo.html" }); for (let i = 0; i < 60 && !(await js("!!window.hazir")); i++) await sleep(200);
  const yerel = fs.readdirSync("E:/askergame/samsuncity/veri/logo-yerel").filter((f) => /\.(png|jpe?g|webp|svg)$/i.test(f));
  console.log(await js(`kur(${JSON.stringify(yerel)}).catch(e=>String(e.stack))`)); const P = "E:/askergame/samsuncity/public/varlik/"; fs.writeFileSync(P + "logo.webp", Buffer.from(await js("sonuc[0]"), "base64")); fs.writeFileSync(P + "logo.json", await js("JSON.stringify(sonuc[1])")); console.log(fs.statSync(P + "logo.webp").size);
};
