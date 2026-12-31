// kiyas: üç nokta, vite 4401 açıkken
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
  for (const [i, [la, lo]] of [[41.33905, 36.26935], [41.3322, 36.2705], [41.3418, 36.2612]].entries()) { await send("Page.navigate", { url: `http://localhost:4401/arac/kiyas.html?la=${la}&lo=${lo}&uz=${process.argv[3] || 18}` }); await sleep(400); for (let k = 0; k < 50 && !(await js("!!window.hazir")); k++) await sleep(250); console.log(i, await js("JSON.stringify(window.hazir)")); await shot(`E:/askergame/samsuncity/.indir/kiyas/b${i}.png`); }
};
