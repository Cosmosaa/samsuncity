// Yerlerden ekran görüntüsü: cek.mjs ile çalışır. bak <önek> <yer|x,z,yon ...>
export default async ({ send, js, shot, sleep }) => {
  const [on, ...yer] = process.argv.slice(3);
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?yer=" + encodeURIComponent(yer[0]) });
  for (const [k, y] of yer.entries()) {
    if (k) await js(`(()=>{window.hazir=false;const y=sc.sehir.M.yer.find(q=>q.ad===${JSON.stringify(y)});sc.git(y.x,y.z,y.ad)})()`);
    for (let i = 0; i < 80 && !(await js("!!window.hazir")); i++) await sleep(250);
    await sleep(2200); await shot(`E:/askergame/samsuncity/.indir/${on}${k}.png`);
    console.log(y, JSON.stringify(await js("sc.durum()")));
  }
};
