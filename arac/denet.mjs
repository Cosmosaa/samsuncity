// Trafik denetimi: 24 sn akış, üst üste binme, yoldan çıkma, araca çarpma, araca binme, dükkân görüntüsü
export default async ({ send, js, shot, sleep }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://localhost:4400/?yer=" + encodeURIComponent("Cumhuriyet Meydanı") }); for (let i = 0; i < 90 && !(await js("!!window.hazir")); i++) await sleep(250);
  const o = "E:/askergame/samsuncity/.indir/d";
  for (let k = 0; k < 4; k++) { await sleep(6000); console.log(await js(`(()=>{const t=sc.canli.trafik;let ic=0,dis=0,bina=0,yaya=0;t.forEach((a,i)=>{const y=sc.sehir.yol(a.x,a.z,30,true);if(!y||y.d>y.w/2+.3)dis++;if(sc.sehir.carp(a.x,a.z,.5))bina++;for(let j=i+1;j<t.length;j++){const b=t[j];if(Math.hypot(a.x-b.x,a.z-b.z)<2.2)ic++}});for(const a of sc.canli.insan)if(sc.sehir.carp(a.x,a.z,.1))yaya++;return JSON.stringify({arac:t.length,ustUste:ic,yolDisi:dis,binada:bina,yayaBinada:yaya,duran:t.filter(a=>a.hiz<.5).length,bekleyen:t.filter(a=>a.bekle>8).length,fps:sc.durum().fps})})()`)); }
  // Park etmiş araca sür
  console.log("carpma", await js(`new Promise(r=>{const l=[...sc.canli.park.values()].flat().filter(a=>Math.hypot(a.x-sc.sur.x,a.z-sc.sur.z)<300);const a=l[5],s=Math.sin(a.yon),c=Math.cos(a.yon),u=sc.sur;Object.assign(u,{x:a.x-s*11,z:a.z-c*11,yon:a.yon,vx:s*12,vz:c*12});u.y=sc.sehir.yer(u.x,u.z)+.3;window.surucu=()=>({gaz:true,yon:0});setTimeout(()=>{window.surucu=null;r(JSON.stringify({mesafe:+Math.hypot(u.x-a.x,u.z-a.z).toFixed(1),hiz:+(u.hiz*3.6).toFixed(0)}))},2500)})`));
  await js("window.surucu=()=>({fren:0,el:true,yon:0});1"); await sleep(1500); await shot(o + "0.png");
  console.log("in/bin", await js("(()=>{const l=[];sc.inBin();l.push(sc.yayaMi());sc.inBin();l.push(sc.yayaMi(),sc.benim.tip);return JSON.stringify(l)})()"));
  // Dükkân: vitrin katmanını bul, karşısına geç
  console.log(await js(`(()=>{const V=new sc.THREE.Vector3();for(const t of sc.sehir.parca.values()){for(const m of t.kok.children){const g=m.geometry?.attributes;if(!g?.kat||!m.castShadow)continue;for(let i=0;i<g.kat.count;i+=4){if(g.kat.getX(i)!==3)continue;const L=Math.hypot(g.position.getX(i+1)-g.position.getX(i),g.position.getZ(i+1)-g.position.getZ(i));if(L<12)continue;const x=(g.position.getX(i)+g.position.getX(i+1))/2+t.i*400,z=(g.position.getZ(i)+g.position.getZ(i+1))/2+t.j*400,y=g.position.getY(i),nx=g.normal.getX(i),nz=g.normal.getZ(i);if([3,6,9,11].some(q=>sc.sehir.carp(x+nx*q,z+nz*q,.8)))continue;window.kameraEl=c=>{c.position.set(x+nx*11,y+2.2,z+nz*11);c.lookAt(x,y+2.6,z);c.fov=62;c.updateProjectionMatrix()};return "dukkan "+[x|0,z|0]}}}return "yok"})()`));
  await sleep(1200); await shot(o + "1.png");
};
