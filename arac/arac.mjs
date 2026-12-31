// Araçları pişirir: vite 4401'de çalışırken cek.mjs ile. Kaynak modeller .indir/varlik/glb içinde (künyeleri veri/KAYNAKLAR.md)
import fs from "fs";
export default async ({ send, js, sleep }) => {
  await send("Page.navigate", { url: "http://localhost:4401/arac/arac.html" }); for (let i = 0; i < 80 && !(await js("!!window.hazir")); i++) await sleep(300);
  await js("araclar().then(r=>window.R=r,e=>window.R='HATA '+e.stack);1"); for (let i = 0; i < 200 && !(await js("!!window.R")); i++) await sleep(300); const r = await js("window.R"); console.log(r); if (!r || r.startsWith("HATA")) return;
  for (const [i, u] of ["bin", "webp"].entries()) fs.writeFileSync(`E:/askergame/samsuncity/public/varlik/arac.${u}`, Buffer.from(await js(`window.sonuc[${i}]`), "base64"));
};
