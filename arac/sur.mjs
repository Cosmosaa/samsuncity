// Gerçek tuşlarla sürüş ve arabaya yakın bakış
export default async ({ send, js, shot, key, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?yer=" + encodeURIComponent(process.argv[3] || "Samsun Garı") });
  for (let i = 0; i < 80 && !(await js("!!window.hazir")); i++) await sleep(250);
  const o = "E:/askergame/samsuncity/.indir/s";
  await js("window.kameraEl=(c,s)=>{c.position.set(s.x+Math.sin(s.yon+2.4)*4.6,s.y+1.5,s.z+Math.cos(s.yon+2.4)*4.6);c.lookAt(s.x,s.y+.6,s.z);c.fov=50;c.updateProjectionMatrix()}"); await sleep(800); await shot(o + "0.png");
  await js("window.kameraEl=(c,s)=>{c.position.set(s.x+Math.sin(s.yon+.6)*4.6,s.y+1.3,s.z+Math.cos(s.yon+.6)*4.6);c.lookAt(s.x,s.y+.6,s.z)}"); await sleep(300); await shot(o + "1.png");
  await js("window.kameraEl=null;1");
  await key("keyDown", "KeyW"); const iz = [];
  for (let i = 0; i < 6; i++) { await sleep(1300); iz.push(await js("[sc.durum().x,sc.durum().z,sc.durum().hiz,sc.sur.asfalt,sc.durum().fps].join()")); if (i === 1) await shot(o + "2.png"); }
  await shot(o + "3.png"); await key("keyUp", "KeyW"); console.log(iz.join(" | "), JSON.stringify(await js("sc.durum()")));
};
