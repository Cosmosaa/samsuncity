// Oyuncunun gördüğü ilk ekran ve mini harita
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1100, height: 650, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 160 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await sleep(3000); await shot("E:/askergame/samsuncity/.indir/kiyas/ekran.png"); for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "m", code: "KeyM", windowsVirtualKeyCode: 77 }); await sleep(2500); await shot("E:/askergame/samsuncity/.indir/kiyas/buyuk.png");
};
