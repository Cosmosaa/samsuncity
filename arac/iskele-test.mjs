// İskele sınaması: rampadan uca sürüş, korkuluk/kafe/direk çarpışması, yüzey sıçraması
export default async ({ send, js, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 640, height: 400, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 110 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  const git = async (x, z, yon, sn, hiz) => { await js(`window.surucu=s=>({gaz:s.hiz<${hiz},fren:false,yon:0});Object.assign(sc.sur,{x:${x},z:${z},yon:${yon},vx:0,vz:0,y:sc.sehir.yuzey(${x},${z})});1`); for (let k = 0; k < 20 && (await js("sc.sehir.mesgul()")); k++) await sleep(200); const l = []; for (let i = 0; i < sn * 2; i++) { await sleep(500); l.push(await js("(()=>{try{const s=sc.sur;return [+s.x.toFixed(1),+s.z.toFixed(1),+(s.y||0).toFixed(2)]}catch(e){return String(e)}})()")); } return l; };
  await git(-5884.6, -5926, Math.PI, 1, 1);
  console.log("yüzey", await js(`(()=>{let m=0,o=null,a=[];for(let z=-5925;z>-6326;z-=.25){const y=sc.sehir.yuzey(-5884.6,z);if(o!==null&&Math.abs(y-o)>m){m=Math.abs(y-o);a=[z,o,y]}o=y}return JSON.stringify({enBuyukBasamak:m,a})})()`));
  // Nokta, engel itmesiyle hedefe yürütülür; geçebiliyorsa geçiş sayılır
  console.log("yürüyüş", await js(`(()=>{const S=sc.sehir,y=(x,z,X,Z)=>{for(let i=0;i<4000;i++){const d=Math.hypot(X-x,Z-z);if(d<.15)return"vardı";x+=(X-x)/d*.08;z+=(Z-z)/d*.08;for(let k=0;k<2;k++){const e=S.engel(x,z,.32);if(e){x+=e.nx*e.it;z+=e.nz*e.it}}}return"durdu "+x.toFixed(1)+","+z.toFixed(1)};return JSON.stringify({giris:y(-5884.6,-5926,-5884.6,-6226),yanPlatform:y(-5884.6,-6266,-5870,-6266),havuz:y(-5875,-6266,-5875,-6273),batiKorkuluk:y(-5884.6,-6100,-5895,-6100),doguKorkuluk:y(-5884.6,-6100,-5875,-6100),uc:y(-5900,-6326.5,-5900,-6340),kafe:y(-5886,-6315,-5886,-6322),kafeDogusu:y(-5883,-6315,-5883,-6327),harf:y(-5912,-5938,-5914,-5953)})})()`));
  const l = await git(-5884.6, -5928, Math.PI, 22, 14); console.log("sürüş", JSON.stringify(l.filter((_, i) => i % 4 === 0)), "son", JSON.stringify(l.at(-1)));
  console.log("yana sürüş", JSON.stringify((await git(-5884.6, -6150, Math.PI / 2, 4, 12)).at(-1)));
};
