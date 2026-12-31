// pisir <araclar|insanlar>: vite 4401'de çalışırken cek.mjs ile
import fs from "fs";
export default async ({ send, js, sleep }) => {
  const t = process.argv[3]; await send("Page.navigate", { url: "http://localhost:4401/arac/pisir.html" }); for (let i = 0; i < 80 && !(await js("!!window.hazir")); i++) await sleep(300);
  let arg = ""; if (t === "insanlar") { const D = "E:/askergame/samsuncity/.indir/varlik/ins/", l = {}; for (const f of fs.readdirSync(D)) { const m = /^(.+_Adult_\d+)__\w+_(body|head|opacity)_color\.png$/.exec(f); if (m) (l[m[1]] ??= {})[m[2]] = "/.indir/varlik/ins/" + f; } arg = JSON.stringify(Object.entries(l).map(([ad, dokular]) => ({ ad, dokular }))); }
  console.log(await js(`${t}(${arg}).catch(e=>'HATA '+e.stack)`));
  for (const [i, u] of ["bin", "webp"].entries()) { const s = await js(`window.sonuc?.[${i}]`); if (s) fs.writeFileSync(`E:/askergame/samsuncity/public/varlik/${t === "araclar" ? "arac" : "insan"}.${u}`, Buffer.from(s, "base64")); }
};
