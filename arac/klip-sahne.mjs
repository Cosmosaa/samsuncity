// Samsun klibinin sahneleri. kam(c: kamera, t: saniye, o: oyuncu); LL(enlem,boylam) -> [x,z]; Y(x,z) -> zemin
const koy = (c, a, h, b, k, fov) => `const A=${a},B=${b};c.position.set(A[0],Y(A[0],A[1])+${h},A[1]);c.lookAt(B[0],Y(B[0],B[1])+${k},B[1]);c.fov=${fov}`;
const arasi = (p, q, v) => `((p,q)=>[p[0]+(q[0]-p[0])*(${v}),p[1]+(q[1]-p[1])*(${v})])(LL(${p}),LL(${q}))`;
const gez = (p1, p2, h1, h2, b1, b2, k, fov, sn) => `(c,t)=>{const v=t/${sn};${koy("c", arasi(p1, p2, "v"), `(${h1}+(${h2}-${h1})*v)`, arasi(b1, b2, "v"), k, fov)}}`;
// Yolda kendi giden sürücü: yolun yönüne döner, sağ şeritte kalır
const SUR = (hedef) => `window.surucu=(s)=>{const y=sc.sehir.yol(s.x,s.z,14);if(!y)return{gaz:true,yon:0};let d=y.yon-s.yon;d=Math.atan2(Math.sin(d),Math.cos(d));let yon=y.yon;if(Math.abs(d)>Math.PI/2){yon+=Math.PI}let e=yon-s.yon;e=Math.atan2(Math.sin(e),Math.cos(e));const px=(s.x-y.x)*Math.cos(yon)-(s.z-y.z)*Math.sin(yon),h=-y.w*.25;e+=Math.max(-.3,Math.min(.3,(h-px)*.08));return{gaz:s.hiz<${hedef},fren:false,yon:Math.max(-1,Math.min(1,e*3))}}`;
export const SAHNE = [
  { ad: "acilis", sn: 3.4, yer: "41.3385,36.2690", kam: gez("41.3419,36.2712", "41.3401,36.2700", 52, 34, "41.3374,36.2672", "41.3366,36.2668", -20, 62, 3.4) },
  { ad: "sahil", sn: 2.4, yer: "41.3405,36.2650", kam: gez("41.34078,36.26498", "41.34098,36.26453", 1.9, 2.2, "41.3418,36.2628", "41.3420,36.2624", 2.4, 62, 2.4) },
  { ad: "sokak", sn: 2.6, yer: "41.3360,36.2690", kam: gez("41.3345,36.2690", "41.3362,36.2697", 55, 46, "41.3365,36.2698", "41.3382,36.2706", 0, 60, 2.6) },
  { ad: "tram", sn: 3, yer: "41.3322,36.2705", isin: 30, kur: `window.T0=null`, kam: `(c,t)=>{const h=sc.sahil.parcalar.find(p=>p.hiz>3)||sc.sahil.parcalar[0];if(!h)return;if(!window.T0){const s=Math.sin(h.yon),k=Math.cos(h.yon);T0=[h.x+s*34+k*8,h.z+k*34-s*8,h.x+s*6,h.z+k*6]}c.position.set(T0[0],Y(T0[0],T0[1])+1.3,T0[1]);c.lookAt(T0[2],Y(T0[2],T0[3])+2.4,T0[3]);c.fov=50}`, bilgi: "JSON.stringify(sc.sahil.parcalar.slice(0,3).map(p=>[p.x|0,p.z|0,p.hiz]))" },
  { ad: "gaz", sn: 3.4, yer: "41.3392,36.2680", isin: 60, kur: SUR(19), kam: `(c,t,o)=>{const s=Math.sin(o.yon),k=Math.cos(o.yon),d=6.2-t*.5,y=2.6-t*.6;c.position.set(o.x+s*d+k*y,o.y+.75+t*.12,o.z+k*d-s*y);c.lookAt(o.x-s*1.5,o.y+1.1,o.z-k*1.5);c.fov=62}`, bilgi: "JSON.stringify([sc.sur.x|0,sc.sur.z|0,sc.sur.hiz*3.6|0])" },
  { ad: "arka", sn: 3, yer: "41.3392,36.2680", isin: 45, kur: SUR(20), kam: `(c,t,o)=>{const s=Math.sin(o.yon),k=Math.cos(o.yon),d=7.5-t*.4;c.position.set(o.x-s*d-k*.8,o.y+1.7+t*.25,o.z-k*d+s*.8);c.lookAt(o.x+s*6,o.y+1.5,o.z+k*6);c.fov=70}` },
  { ad: "mahalle", sn: 3, yer: "41.3350,36.2740", kam: gez("41.3318,36.2760", "41.3326,36.2738", 95, 80, "41.3365,36.2735", "41.3366,36.2722", 0, 58, 3) },
  { ad: "cadde", sn: 2.4, yer: "41.3348,36.2710", kam: gez("41.33396,36.27055", "41.33425,36.27076", 4, 7, "41.33495,36.27114", "41.3355,36.27137", 4, 66, 2.4) },
  { ad: "iskele", sn: 5.2, yer: "41.3430,36.2618", kam: gez("41.34655,36.26215", "41.3459,36.2622", 9, 15, "41.3440,36.2618", "41.3430,36.2616", 2, 62, 4) },
];
