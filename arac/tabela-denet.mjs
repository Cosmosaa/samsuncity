// Tabela yüzü renk şeridinin (0,17 m) arkasında kalıyor mu? Oyunda yüklenen bütün parçalar ölçülür
export default async ({ send, js, sleep }) => {
  await send("Page.navigate", { url: "http://localhost:4400/?x=-5484&z=-5400" }); for (let i = 0; i < 160 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  for (const [x, z] of [[-5484, -5400], [-4900, -4700], [-3500, -4600]]) { await js(`sc.git(${x},${z})`); await sleep(3500); console.log(x, z, await js(`(()=>{let n=0,k22=0,k29=0,en=9,logo=0;for(const t of sc.sehir.parca.values())for(const q of t.veri?.s||[]){if(!q.serit?.length)continue;n++;let m=9;for(const [ax,az] of q.serit)m=Math.min(m,(q[0]-ax)*q[2]+(q[1]-az)*q[3]);en=Math.min(en,m);if(m+.22<.175)k22++;if(m+.29<.175)k29++}return JSON.stringify({tabela:n,eskidenKapanan:k22,simdiKapanan:k29,enIceride_m:+en.toFixed(3)})})()`)); }
};
