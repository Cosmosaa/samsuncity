// Geliştirici modu testi: F1-F7 gerçek tuş basışıyla, ölçüm doğruluğu, ekran görüntüleri .indir/gel/
import fs from "fs";
export default async ({ send, js, shot, sleep }) => {
  const o = "E:/askergame/samsuncity/.indir/gel/"; fs.mkdirSync(o, { recursive: true });
  const bas = async (k) => { const v = 111 + +k.slice(1); for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: v }); await sleep(150); };
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js("window.hatalar=[];addEventListener('error',e=>hatalar.push(e.message));const ce=console.error;console.error=(...a)=>{hatalar.push(a.join(' ').slice(0,600));ce(...a)};1");
  await bas("F1"); await sleep(2500); await shot(o + "f1.png");
  await bas("F2"); await sleep(3500); await shot(o + "f2.png"); await bas("F2");
  await bas("F3"); await bas("F4"); await sleep(2500); await shot(o + "f34.png"); await bas("F3"); await bas("F4");
  await bas("F5"); await bas("F6"); await sleep(1500); await shot(o + "f5.png"); await bas("F5"); await bas("F1"); await bas("F6");
  await bas("F7"); await sleep(3500); await shot(o + "f7.png");
  console.log(await js(`(()=>{const g=sc.gel,a=g.xz(41.339,36.268),b=g.xz(41.339,36.270);g.D.olc=true;g.olcEkle(...a);const r=g.olcEkle(...b);g.D.olc=false;return JSON.stringify({olcum:r,karo:g.karo.size,yol:g.veri?.yol.length,bina:g.veri?.bina.length,ortho:sc.durum(),hatalar})})()`));
  await bas("F7"); await sleep(800); await shot(o + "son.png"); console.log(await js("JSON.stringify({kus:sc.gel.kus,d:sc.durum(),panel:document.getElementById('gel').hidden})"));
};
