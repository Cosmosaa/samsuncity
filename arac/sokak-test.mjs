// F8/F9: gerçek tuşla, Google'a gitmeden; açılacak adresi ve yol boyunca ilerlemeyi sınar
export default async ({ send, js, sleep }) => {
  await send("Page.navigate", { url: "http://localhost:4400/?x=-5760&z=-5765" }); for (let i = 0; i < 200 && !(await js("!!window.hazir&&!!sc.gel&&!sc.sehir.mesgul()")); i++) await sleep(250);
  await js("window.acilan=[];window.open=(u,a)=>{acilan.push(u);return {}};1"); const bas = async (k, c) => { for (const type of ["rawKeyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: c }); await sleep(900); };
  await bas("F8", 119); for (let i = 0; i < 6; i++) await bas("F9", 120);
  const l = (await js("acilan")).map((u) => { const q = new URL(u).searchParams, [a, b] = q.get("viewpoint").split(",").map(Number); return [a, b, +q.get("heading")]; });
  l.forEach((p, i) => { const m = i ? Math.hypot((p[0] - l[i - 1][0]) * 111070, (p[1] - l[i - 1][1]) * 83600) : 0, h = i ? (Math.atan2((p[1] - l[i - 1][1]) * 83600, (p[0] - l[i - 1][0]) * 111070) * 180 / Math.PI + 360) % 360 : 0; console.log(p.join(" "), "adım", m.toFixed(1), "gidiş yönü", h.toFixed(0)); });
  console.log("yolda", JSON.stringify(await js("(()=>{const d=sc.durum(),y=sc.sehir.yol(d.x,d.z,40);return{x:d.x,z:d.z,ad:y&&y.ad,uzak:y&&y.d}})()")));
};
