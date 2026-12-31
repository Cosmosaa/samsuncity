// Oyuncunun aracı refüj çitinden, palmiyeden ve ağaçtan geçebiliyor mu (dört hızda, iki yönden)
export default async ({ send, js, sleep }) => {
  await send("Page.navigate", { url: "http://localhost:4400/" }); for (let i = 0; i < 160 && !(await js("!!window.hazir&&!!sc.gel")); i++) await sleep(250);
  await js(`sc.git(${process.argv[3] || "-6225,-5860"});1`); await sleep(1500); for (let q = 0; q < 40 && (await js("sc.sehir.mesgul()")); q++) await sleep(200);
  console.log(await js(`(()=>{const E=sc.sehir.engel,sonuc={};const N=[],A=[];for(const t of sc.sehir.parca.values()){const n=t.veri?.n||[],a=t.veri?.a||[];for(let i=0;i<n.length;i+=4)if(n[i]===14||n[i]===4)N.push([n[i],n[i+1]+t.i*400,n[i+2]+t.j*400,n[i+3]]);for(let i=0;i<a.length;i+=3)A.push([0,a[i]+t.i*400,a[i+1]+t.j*400,0])}
    for(const [ad,L] of [["cit",N.filter(q=>q[0]===14)],["palmiye",N.filter(q=>q[0]===4)],["agac",A]]){let gec=0,den=0;for(let k=0;k<L.length;k+=Math.max(1,L.length/60|0)){const [,x,z,yon]=L[k];for(const hiz of [3,14,28,50])for(const s of [1,-1]){const ux=Math.sin(yon)*s,uz=Math.cos(yon)*s;let X=x-ux*6,Z=z-uz*6,vx=ux*hiz,vz=uz*hiz;den++;const dt=1/60;for(let i=0;i<12/hiz/dt;i++){X+=vx*dt;Z+=vz*dt;const c=E(X,Z,.95);if(c){X+=c.nx*c.it;Z+=c.nz*c.it;const g=vx*c.nx+vz*c.nz;if(g<0){vx-=c.nx*g;vz-=c.nz*g}}}
      if(ad==="cit"&&(X-x)*ux+(Z-z)*uz>1&&Math.abs((X-x)*uz-(Z-z)*ux)<1)gec++;if(ad!=="cit"&&Math.hypot(X-x,Z-z)<.9)gec++}}sonuc[ad]={sayi:L.length,deneme:den,gecen:gec}}
    const y=[];for(const t of sc.sehir.parca.values())for(const q of t.veri?.y||[]){if(q.k>1)continue;for(let i=2;i<q.p.length;i+=2){const ax=q.p[i-2]+t.i*400,az=q.p[i-1]+t.j*400,bx=q.p[i]+t.i*400,bz=q.p[i+1]+t.j*400;for(const u of [.25,.5,.75]){const X=ax+(bx-ax)*u,Z=az+(bz-az)*u;y.push(!!E(X,Z,.95))}}}
    sonuc.yolOrtasi={nokta:y.length,engelli:y.filter(Boolean).length};return JSON.stringify(sonuc)})()`));
};
