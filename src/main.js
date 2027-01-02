// Samsun City: gerçek Samsun haritasında serbest sürüş
import * as THREE from "three";
import { sehirKur } from "./sehir.js";
import { surus } from "./araba.js";
import { canliKur } from "./canli.js";
import { sahilKur } from "./sahil.js";
import { wind } from "./ortak.js";
import { goruntuKur } from "./goruntu.js";
import { havaKur } from "./hava.js";
import { SEHIR } from "./ilce.js";
import varsayilan from "../ilce/varsayilan.json";
import { ciziciVer } from "./doku.js";

const $ = (id) => document.getElementById(id), par = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
const azami = Math.min(devicePixelRatio, 1.5);
const oran = azami; // çözünürlük hız için düşürülmez
renderer.setPixelRatio(oran);
// Ekran kartı belleği biterse oyun aynı yerde yeniden açılır (dakikada en çok bir kez)
renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!window.sc) { const y = $("yukle")?.querySelector("p"); if (y) y.textContent = "Ekran kartı belleği yetmedi. Oyunun açık olduğu başka sekme varsa kapatıp sayfayı yenile."; return; } const s = +sessionStorage.getItem("kayip") || 0; if (Date.now() - s < 60000) return duyur("Ekran kartı belleği yetmedi. Sayfayı yenile."); sessionStorage.setItem("kayip", Date.now()); const o = yaya ? ben : sur; location.search = `?x=${Math.round(o.x)}&z=${Math.round(o.z)}`; });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; ciziciVer(renderer);
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
$("sahne").append(renderer.domElement);

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.4, 16000);
const hava = havaKur(scene, renderer, varsayilan.hava), goruntu = goruntuKur(renderer, varsayilan.hava); renderer.info.autoReset = false;

// Karadeniz
const dalga = (() => { const S = 512, d = new Uint16Array(S * S * 4), gx = new Float32Array(S * S), gy = new Float32Array(S * S); let r = 7, n = 0; const ras = () => ((r = (r * 16807) % 2147483647) / 2147483647), yp = THREE.DataUtils.toHalfFloat;
  // 110 dalganın eğimi doğrudan, yarım kayan noktalı yazılır: 8 bitlik doku denizde kumaş gibi çizgi bırakıyordu. Dalgaların yönü rüzgârın çevresinde geniş dağılır
  while (n < 110) { const k = 2 * Math.pow(24, Math.pow(ras(), 0.8)), y = 0.9 + (ras() + ras() + ras() - 1.5) * 2.1, a = Math.round(Math.cos(y) * k), b = Math.round(Math.sin(y) * k), q = ras() * 6.2832; if (!a && !b) continue; n++; const g = 0.155 / Math.pow(Math.hypot(a, b) / 8, 0.25) / Math.hypot(a, b), ka = (a * 6.2832) / S, kb = (b * 6.2832) / S;
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const c = Math.cos(x * ka + y * kb + q) * g; gx[i] -= a * c; gy[i] -= b * c; } }
  for (let i = 0; i < S * S; i++) { d[i * 4] = yp(gx[i] * 0.5 + 0.5); d[i * 4 + 1] = yp(gy[i] * 0.5 + 0.5); d[i * 4 + 2] = d[i * 4 + 3] = yp(1); }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat, THREE.HalfFloatType); Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, needsUpdate: true }); return t; })();
dalga.repeat.set(1400, 1400);
const deniz = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 140, 140).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#000000", roughness: 0.12, metalness: 0.0, normalMap: dalga, normalScale: new THREE.Vector2(0.35, 0.35) }));
deniz.receiveShadow = false; deniz.renderOrder = 3; deniz.frustumCulled = false; // karanın örttüğü deniz pikselleri hesaplanmaz
const zaman = { value: 0 }, suOyuncu = { value: new THREE.Vector4() }, suYon = { value: new THREE.Vector2(0, 1) };
scene.add(deniz);

// Su sıçraması parçacıkları: sığ suda yürürken veya araç sürerken tekerlek/ayak çevresinde su damlaları fırlar
const suSici = (() => {
  const N = 120, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), omur = new Float32Array(N);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: "#d6e6e8", size: 0.32, transparent: true, opacity: 0.72, depthWrite: false, sizeAttenuation: true });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 4; scene.add(p);
  let idx = 0;
  return {
    ekle(x, y, z, vx, vy, vz) { const i = idx * 3; pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; vel[i] = vx; vel[i + 1] = vy; vel[i + 2] = vz; omur[idx] = 0.45 + Math.random() * 0.35; idx = (idx + 1) % N; },
    guncelle(dt) {
      let aktif = false;
      for (let i = 0; i < N; i++) {
        if (omur[i] <= 0) { pos[i * 3 + 1] = -999; continue; }
        aktif = true; omur[i] -= dt; const k = i * 3; vel[k + 1] -= 9.8 * dt;
        pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
        if (pos[k + 1] < 0) omur[i] = 0;
      }
      p.visible = aktif; if (aktif) g.attributes.position.needsUpdate = true;
    },
  };
})();

const sehir = await sehirKur(scene, { yari: Number(par.get("yari")) || 3 });
// Deniz: 3B yüzey dalgası, titreşimsiz Fresnel yansıması, derinliğe göre su altı rengi, kıyı köpüğü ve oyuncu izi
{ const { W, H, G, GX, GZ } = sehir.M, d = new Uint8Array(W * H); for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) d[k] = Math.max(0, Math.min(255, 128 - sehir.yer(GX + i * G, GZ + j * G) * 25)); // 0,04 m adım, -5..+5 m
  const t = new THREE.DataTexture(d, W, H, THREE.RedFormat); Object.assign(t, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
  deniz.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uDerin: { value: t }, uZaman: zaman, uKutu: { value: new THREE.Vector4(GX, GZ, W * G, H * G) }, uOyuncu: suOyuncu, uOyuncuYon: suYon });
    s.vertexShader = "varying vec2 vYer;\nuniform sampler2D uDerin;\nuniform float uZaman;\nuniform vec4 uKutu;\n" + s.vertexShader.replace("#include <begin_vertex>", `
      vec2 p = position.xz; float r = length(p); vec2 wp = p * (160. + 19840. * r * r * r);
      vec3 transformed = vec3(wp.x, 0., wp.y);
      vec2 wPos = (modelMatrix * vec4(transformed, 1.)).xz;
      vYer = wPos;
      float vDer = (texture2D(uDerin, (wPos - uKutu.xy + 12.5) / uKutu.zw).r * 255. - 128.) / 25.;
      float acik = smoothstep(.15, 2.2, vDer) * (1. - smoothstep(120., 380., length(wp)));
      transformed.y += acik * (sin(wPos.x * .085 + wPos.y * .045 + uZaman * 1.45) * .09 + sin(wPos.x * -.04 + wPos.y * .11 + uZaman * 1.9) * .06);`);
    s.fragmentShader = `varying vec2 vYer; uniform sampler2D uDerin; uniform float uZaman; uniform vec4 uKutu, uOyuncu; uniform vec2 uOyuncuYon; float kopuk, yamac, der, kiyi, g1, izKopuk; vec2 izEgim;
      float dh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec2 dg(vec2 i){ float a = dh(i) * 6.2832; return vec2(cos(a), sin(a)); }
      float dq(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(dg(i), f), dot(dg(i+vec2(1,0)), f-vec2(1,0)), u.x), mix(dot(dg(i+vec2(0,1)), f-vec2(0,1)), dot(dg(i+vec2(1,1)), f-vec2(1,1)), u.x), u.y); }
      // Eğimli gürültü, iki döndürülmüş kat: düz gürültünün ızgarası denizi kareli gösteriyordu
      float dn(vec2 p){ return clamp(.5 + .62 * dq(mat2(.92,.39,-.39,.92) * p) + .42 * dq(mat2(.55,-.84,.84,.55) * p * 1.73 + 19.3), 0., 1.); }
      ` + s.fragmentShader.replace("#include <map_fragment>", `der = (texture2D(uDerin, (vYer - uKutu.xy + 12.5) / uKutu.zw).r * 255. - 128.) / 25.; g1 = dn(vYer * .06 + uZaman * .03); float g2 = .45 * dn(mat2(.8,.6,-.6,.8) * vYer * .55 - uZaman * .2) + .33 * dn(mat2(.36,-.93,.93,.36) * vYer * 1.4 + uZaman * .3) + .22 * dn(mat2(-.7,.71,-.71,-.7) * vYer * 3.7); kiyi = max(der, 0.) / .055;
        // Kıyıya yürüyen dalgalar: önü dik, köpüğü ardında (açık tarafta) dağılır. Her dalga kıyı boyunca parça parça kırılır
        kopuk = 0.; yamac = 0.; izKopuk = 0.; izEgim = vec2(0.); if (kiyi < 75.) {
          float fz = kiyi / 15. + uZaman * .1 + dn(vYer * .012) * 1.5 + (g1 - .5) * .4 + (g2 - .5) * .05, no = floor(fz), f = fz - no;
          float guc = smoothstep(70., 22., kiyi) * smoothstep(-.5, 4., kiyi), kir = smoothstep(.47, .66, dn(vYer * .031 + no * 17.3) + .1 * smoothstep(30., 8., kiyi)) * smoothstep(46., 20., kiyi);
          yamac = guc * (smoothstep(.55, .98, f) * smoothstep(1., .985, f) * .3 - smoothstep(.0, .05, f) * smoothstep(.5, .05, f) * .16);
          float ag = abs(dq(mat2(.8,.6,-.6,.8) * vYer * .9 + no * 3.1 + uZaman * .05)) + abs(dq(mat2(.5,-.87,.87,.5) * vYer * 2.1 - uZaman * .08)) * .7, yas = f / (.25 + .5 * g1);
          float on = smoothstep(.0, .012, f) * smoothstep(.11, .02, f) * smoothstep(.2, .55, g2 + .12), iz = smoothstep(.0, .03, f) * smoothstep(1., .1, yas) * smoothstep(.34 - .26 * yas, .05, ag);
          float gel = 1.6 + 1.5 * sin(uZaman * .55 + dn(vYer * .025) * 9.) + g1 * 1.5, kenar = smoothstep(.9, .1, abs(kiyi - gel)) * .55 + smoothstep(gel + .4, gel - 1.2, kiyi) * smoothstep(.24, .06, ag) * .7;
          kopuk = clamp(kir * (on * .95 + iz * .75) + kenar * smoothstep(.1, .5, g2 + .1), 0., 1.);
        }
        // Suya giren araç veya yayanın çevresinde halka dalga ve V biçimli köpük izi
        if (uOyuncu.w > 0.) {
          vec2 dp = vYer - uOyuncu.xy; float d = length(dp);
          if (d < 22.) {
            vec2 yan = vec2(uOyuncuYon.y, -uOyuncuYon.x);
            float ileri = dot(dp, uOyuncuYon), yanU = abs(dot(dp, yan)), hiz = min(1., uOyuncu.z / 7.);
            float halka = sin(d * 4.5 - uZaman * 8.) * exp(-d * .26) * (.18 + hiz * .24);
            izEgim = (dp / max(d, .2)) * halka * smoothstep(22., 1., d);
            float vIz = smoothstep(2.6, .0, abs(yanU - max(-ileri, 0.) * .42 - .6)) * smoothstep(16., 0., -ileri) * smoothstep(1.2, -1., ileri) * hiz;
            izKopuk = clamp(smoothstep(2.4, .2, d) * (.25 + .55 * hiz) * (1. - .5 * g2) + vIz * .85, 0., 1.);
          }
        }
        kopuk = clamp(kopuk + izKopuk, 0., 1.);
        // Temiz su mat diffuse yansıma yapmaz (plastik/boya görünümünü önler); yalnız köpük mat ışık alır
        diffuseColor.rgb = vec3(.56, .6, .59) * (kopuk * .85);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(.10, .32, smoothstep(20., 450., length(vViewPosition))), .88, kopuk);")
      // Çok ölçekli, mipmap'li dalga normalleri: uzakta ve eğik açıda sönümlenir ki ufukta titreşim olmasın
      .replace("#include <normal_fragment_maps>", `vec2 q = vYer; float uz = length(vViewPosition);
        vec3 d1 = texture2D(normalMap, mat2(.87,.5,-.5,.87) * q * .021 + uZaman * vec2(.011,.006)).xyz * 2. - 1.;
        vec3 d2 = texture2D(normalMap, mat2(.34,-.94,.94,.34) * q * .077 + uZaman * vec2(-.013,.017)).xyz * 2. - 1.;
        vec3 d3 = texture2D(normalMap, mat2(-.6,.8,-.8,-.6) * q * .0057 + uZaman * .003).xyz * 2. - 1.;
        vec2 d4 = texture2D(normalMap, mat2(.95,.31,-.31,.95) * q * .19 + uZaman * vec2(.03,-.024)).xy * 2. - 1.;
        vec2 e = (d1.xy * .32 + d2.xy * .42 * smoothstep(240., 25., uz) + d4 * .22 * smoothstep(85., 8., uz) + d3.xy * .18) * mix(.20, .06, smoothstep(35., 600., uz));
        if (yamac != 0.) { vec2 h = (vYer - uKutu.xy + 12.5) / uKutu.zw, b = 25. / uKutu.zw, k = vec2(texture2D(uDerin, h + vec2(b.x, 0.)).r - texture2D(uDerin, h - vec2(b.x, 0.)).r, texture2D(uDerin, h + vec2(0., b.y)).r - texture2D(uDerin, h - vec2(0., b.y)).r); e -= k / max(length(k), 1e-4) * yamac; }
        e = (e + izEgim) * (1. - .6 * kopuk);
        // Eğik bakış açısında alt-piksel dalga titreşimini bastır
        { vec3 V = normalize(vViewPosition); float nv = clamp(V.y, 0., 1.); e *= smoothstep(.02, .38, nv); }
        normal = normalize((viewMatrix * vec4(normalize(vec3(e.x, 1., e.y)), 0.)).xyz);
        // Kameraya sırtını dönen dalga yüzü görünmez: açı sıfırda kırpılınca düz açık leke bırakıyordu
        { vec3 V = normalize(vViewPosition); float a = dot(normal, V), k = .5 * (a + .13 + sqrt((a - .13) * (a - .13) + .012)); normal = normalize(normal + V * (k - a)); }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.), fr = .02 + .98 * pow(1. - nv, 5.);
          vec3 su = mix(vec3(.028, .072, .068), vec3(.008, .032, .042), smoothstep(.15, 4.2, der));
          su = mix(su, vec3(.11, .115, .085), smoothstep(6.5, 0., kiyi) * .65) * (.85 + .3 * g1);
          su += vec3(.015, .055, .048) * pow(1. - nv, 2.) * smoothstep(0., .15, max(yamac, 0.) + (1. - g1) * .08) * smoothstep(150., 15., length(vViewPosition));
          su *= 1. - max(yamac, 0.) * .35;
          totalEmissiveRadiance += su * (1. - fr) * (1. - kopuk * .85); }`)
      .replace("#include <lights_fragment_maps>", THREE.ShaderChunk.lights_fragment_maps.replace("getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )", "getIBLRadiance( geometryViewDir, geometryNormal, max(material.roughness, .12) )")); };
  deniz.material.needsUpdate = true; }
const canli = await canliKur(scene, sehir, SEHIR.canli), sahil = await sahilKur(scene, sehir), sur = surus(sehir, canli);
// Oyuncunun arabası ve kendisi
const benim = { plaka: 8, /* 55 XD 580 */ tip: "suv", boya: new THREE.Color("#b3261e") }, ben = { kim: 7, faz: 0, dur: true, boy: 1, x: 0, y: 0, z: 0, yon: 0, hiz: 0, yaya: true };
let yaya = false;
function arabaAl(a) { const t = canli.AM.tip[a.tip]; Object.assign(benim, { tip: a.tip, boya: a.boya, taksi: a.taksi }); Object.assign(sur, { on: t.on, arka: -t.arka, boy: t.boy }); }
arabaAl(benim);
/** F: arabadan in, en yakın araca bin */
function inBin() {
  if (bekle) return;
  if (!yaya) {
    if (Math.abs(sur.hiz) > 3) return duyur("Önce dur");
    const c = Math.cos(sur.yon), s = Math.sin(sur.yon);
    for (const u of [1.6, -1.6, 2.4, -2.4]) { const x = sur.x + c * u, z = sur.z - s * u; if (sehir.carp(x, z, 0.35) || canli.carp(x, z, 0.35)) continue; Object.assign(ben, { x, z, y: sehir.yer(x, z), yon: sur.yon, hiz: 0 }); yaya = true; canli.birak({ ...benim, x: sur.x, y: sur.y, z: sur.z, yon: sur.yon, egimX: sur.egimX, egimZ: sur.egimZ }); return; }
    return duyur("Burada inecek yer yok");
  }
  const a = canli.bin(ben.x, ben.z);
  if (!a) return duyur("Yakında araç yok");
  arabaAl(a); Object.assign(sur, { x: a.x, y: a.y, z: a.z, yon: a.yon, vx: 0, vz: 0, hiz: 0, dum: 0 }); yaya = false;
}
function yuru(dt, gir) {
  ben.yon += gir.yon * dt * 2.6;
  const suY = sehir.yer(ben.x, ben.z), suD = Math.max(0, -suY), yavas = 1 - Math.min(0.48, suD * 1.1);
  const v = (gir.gaz ? (gir.kos ? 4.6 : 1.7) : gir.fren ? -1 : 0) * yavas; ben.hiz += (v - ben.hiz) * Math.min(1, dt * 9);
  let x = ben.x + Math.sin(ben.yon) * ben.hiz * dt, z = ben.z + Math.cos(ben.yon) * ben.hiz * dt;
  for (const kim of [sehir, canli, { carp: sehir.engel }]) { const k = kim.carp(x, z, 0.32); if (k) { x += k.nx * k.it; z += k.nz * k.it; } }
  if (sehir.yer(x, z) > -0.45 || sehir.iskelede(x, z)) { ben.x = x; ben.z = z; }
  const y = sehir.yol(ben.x, ben.z, 12); ben.y += (sehir.yuzey(ben.x, ben.z, y) - ben.y) * Math.min(1, dt * 14);
  ben.dur = Math.abs(ben.hiz) < 0.15; ben.faz = (ben.faz + (ben.dur ? dt / 4 : (ben.hiz * dt) / (gir.kos ? 2.2 : 1.55)) + 1) % 1;
}

// Geliştirici modu yalnız bu bilgisayarda açılır; yayında hiç yüklenmez
let gel = null;
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) import("./gelistirici.js").then((m) => { gel = window.sc.gel = m.gelistiriciKur({ scene, renderer, sehir, sahil, oyuncu: () => (yaya ? ben : sur), duyur }); });

// ---- Yer seçme ----
let bekle = null, son = null, bakis = 0, isindi = false;
/** İlk çizimden önce gölgelendiriciler tek tek derlenir: hepsi birden derlenince zayıf ekran kartının bağlantısı kopuyordu */
let isit = async () => {
  isit = () => {}; const gor = new Set(), l = [], son = performance.now() + 15000;
  while (!scene.environment && performance.now() < son) await new Promise((r) => setTimeout(r, 50));
  if (scene.environment) canli.AM.ortam(scene.environment);
  scene.traverse((o) => { if (!o.material || Array.isArray(o.material)) return; const k = [o.material.uuid, o.isInstancedMesh, !!o.instanceColor, o.receiveShadow].join(); if (!gor.has(k)) { gor.add(k); l.push(o); } });
  for (const o of l) try { renderer.setRenderTarget(goruntu.hedef); const p = renderer.compileAsync(o, camera, scene); renderer.setRenderTarget(null); await p; } catch (e) { renderer.setRenderTarget(null); console.warn("ısınma", e.message); }
  isindi = true;
};
/** Verilen yere en yakın araç yoluna bırakır; harita gelene kadar bekler */
function git(x, z, ad) { bekle = { x, z, ad, t: performance.now() }; Object.assign(sur, { x, z, vx: 0, vz: 0, dum: 0, y: sehir.yer(x, z) }); $("yukle").classList.remove("bitti"); $("yukle").querySelector("p").textContent = ad ? `${ad} yolunda…` : "Şehir kuruluyor…"; }
function yerles() {
  if (!bekle || sehir.mesgul()) return; if (!isindi) return isit();
  const y = sehir.yol(bekle.x, bekle.z, 390, true) || sehir.yol(bekle.x, bekle.z, 390);
  if (y) { Object.assign(sur, { x: y.x + Math.cos(y.yon) * -y.w * 0.22, z: y.z + Math.sin(y.yon) * y.w * 0.22, yon: y.yon }); }
  sur.adim(2e-3, { yon: 0 });
  sur.y = sehir.yer(sur.x, sur.z) + 0.2;
  ilk = true; yaya = false; canli.bosalt();
  if (bekle.ad) duyur(bekle.ad);
  bekle = null;
  $("yukle").classList.add("bitti");
  window.hazir = true;
}
const liste = $("git").querySelector("div");
for (const y of sehir.M.yer) { const b = document.createElement("button"); b.textContent = y.ad; b.onclick = () => { $("git").hidden = true; git(y.x, y.z, y.ad); }; liste.append(b); }
let duyuru = 0;
function duyur(t) { $("bilgi").textContent = t; duyuru = performance.now() + 2600; }

// ---- Girdi ----
const tus = new Set(), es = { ArrowUp: "KeyW", ArrowDown: "KeyS", ArrowLeft: "KeyA", ArrowRight: "KeyD" };
let kam = 0;
addEventListener("keydown", (e) => {
  const k = es[e.code] || e.code;
  if (k === "KeyG" && !e.repeat) { $("git").hidden = !$("git").hidden; if (!$("git").hidden) liste.firstChild.focus(); }
  else if (k === "Escape") $("git").hidden = true;
  else if (k === "KeyC" && !e.repeat) kam = (kam + 1) % 3;
  else if (k === "KeyF" && !e.repeat) inBin();
  else if (k === "KeyR" && !e.repeat) { const o = yaya ? ben : sur; git(o.x, o.z); }
  else tus.add(k);
  if ((k === "Space" || e.code.startsWith("Arrow")) && $("git").hidden) e.preventDefault();
});
addEventListener("keyup", (e) => tus.delete(es[e.code] || e.code));
addEventListener("blur", () => tus.clear());

// ---- Kamera ----
let ilk = true;
const bak = new THREE.Vector3(), yerK = new THREE.Vector3(), hK = new THREE.Vector3(), hB = new THREE.Vector3();
function kamera(dt) {
  if (window.kameraEl) return window.kameraEl(camera, yaya ? ben : sur);
  if (yaya) {
    let d = ben.yon - bakis; d = Math.atan2(Math.sin(d), Math.cos(d)); bakis += d * (1 - Math.exp(-dt * 5));
    const s = Math.sin(bakis), c = Math.cos(bakis), g = [3.4, 6, 1.6][kam];
    hK.set(ben.x - s * g - c * 0.45, 0, ben.z - c * g + s * 0.45); const e = sehir.carp(hK.x, hK.z, 0.3); if (e) { hK.x += e.nx * e.it; hK.z += e.nz * e.it; }
    hK.y = Math.max(ben.y + 1.95, sehir.yer(hK.x, hK.z) + 0.5); hB.set(ben.x + s * 2 - c * 0.3, ben.y + 1.45, ben.z + c * 2 + s * 0.3);
    yerK.lerp(hK, 1 - Math.exp(-dt * 9)); bak.lerp(hB, 1 - Math.exp(-dt * 12)); camera.position.copy(yerK); camera.lookAt(bak);
    camera.fov += (58 - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); return;
  }
  const [geri, yuk, bakY] = [[6.4, 2.5, 1.15], [11, 5, 1.2], [-0.35, 1.32, 1.2]][kam], v = Math.abs(sur.hiz), k = ilk ? 1 : 1 - Math.exp(-dt * 6);
  let d = sur.yon - bakis; d = Math.atan2(Math.sin(d), Math.cos(d));
  bakis += d * (ilk || kam === 2 ? 1 : 1 - Math.exp(-dt * 4.5));
  const s = Math.sin(bakis), c = Math.cos(bakis), g = geri + (kam === 2 ? 0 : v * 0.03);
  hK.set(sur.x - s * g, 0, sur.z - c * g);
  hK.y = Math.max(sur.y + yuk, sehir.yer(hK.x, hK.z) + 0.9);
  hB.set(sur.x + s * (kam === 2 ? 20 : 3), sur.y + bakY + Math.sin(sur.egimX) * (kam === 2 ? 20 : 3), sur.z + c * (kam === 2 ? 20 : 3));
  if (kam < 2) { const e = sehir.carp(hK.x, hK.z, 0.5); if (e) { hK.x += e.nx * e.it; hK.z += e.nz * e.it; } }
  // Araçla aynı hızda taşınır, yalnız yön ve yükseklik yumuşar
  yerK.lerp(hK, kam === 2 || ilk ? 1 : Math.max(k, 1 - Math.exp(-dt * (6 + v * 0.5)))); bak.lerp(hB, kam === 2 || ilk ? 1 : 1 - Math.exp(-dt * (9 + v * 0.6)));
  ilk = false;
  camera.position.copy(yerK);
  camera.lookAt(bak);
  camera.fov += (60 + v * 0.42 - camera.fov) * Math.min(1, dt * 3);
  camera.updateProjectionMatrix();
}

// ---- Göstergeler ----
const mini = $("harita").getContext("2d");
let hudAt = 0;
// Harita OSM'deki gibi: kuzey yukarıda, deniz mavi, kumsal, yeşil alan, bina ve yollar kendi renginde
function parcaHaritasi(p) {
  if (p.kucuk) return p.kucuk;
  const T = sehir.M.T, K = 0.8, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }), X = p.i * T, Z = p.j * T, A = 10; c.width = c.height = T * K; g.scale(K, K);
  g.fillStyle = "#f2efe9"; g.fillRect(0, 0, T, T); g.fillStyle = "#aad3df";
  for (let x = 0; x < T; x += A) for (let z = 0; z < T; z += A) if (sehir.yer(X + x + A / 2, Z + z + A / 2) < 0) g.fillRect(x, z, A + 0.5, A + 0.5);
  const cok = (l, b) => { g.beginPath(); for (let i = b; i < l.length; i += 2) g[i > b ? "lineTo" : "moveTo"](l[i], l[i + 1]); g.closePath(); g.fill(); };
  const AL = ["#e6e2da", "#e4e4ea", "#c8e6b4", "#dcdcdc", "#c8e6b4", "#d9d0c4", "#aae0cb", "#f3e6c8", "#ecc9c4", "#ddd8d0", "#ddd8d0", "#c8e6b4"];
  for (const a of p.veri.p) { g.fillStyle = AL[a[0]] || "#e6e2da"; cok(a, 1); }
  g.lineCap = g.lineJoin = "round"; const cizgi = (l, w, r) => { g.lineWidth = w; g.strokeStyle = r; g.beginPath(); for (let i = 0; i < l.length; i += 2) g[i ? "lineTo" : "moveTo"](l[i], l[i + 1]); g.stroke(); };
  const Y = p.veri.y; for (const y of Y) if (y.k === 1) cizgi(y.p, y.w + 2.5, "#c4beb4"); for (const y of Y) if (y.k === 0) cizgi(y.p, y.w + 3, "#c98a3c");
  for (const y of Y) if (y.k === 2) cizgi(y.p, 1.8, y.b ? "#7a7af0" : "#f0a08c"); for (const y of Y) if (y.k === 1) cizgi(y.p, y.w, "#ffffff"); for (const y of Y) if (y.k === 0) cizgi(y.p, y.w, "#fcd6a4");
  for (const r of p.veri.r || []) cizgi(r, 1.6, "#4a4a4a");
  g.lineWidth = 0.7; g.strokeStyle = "#b3a596"; g.fillStyle = "#d9d0c9"; for (const b of p.veri.b) { cok(b, 5); g.stroke(); }
  return (p.kucuk = c);
}
function haritaCiz(g, N, O, o, buyuk) {
  const T = sehir.M.T, H = N / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#e3e0da"; g.fillRect(0, 0, N, N); g.setTransform(O, 0, 0, O, H - o.x * O, H - o.z * O);
  const yakin = [...sehir.parca.values()].filter((p) => p.veri && Math.abs((p.i + 0.5) * T - o.x) < H / O + T / 2 && Math.abs((p.j + 0.5) * T - o.z) < H / O + T / 2);
  for (const p of yakin) g.drawImage(parcaHaritasi(p), p.i * T, p.j * T, T + 0.6, T + 0.6);
  if (buyuk) { // sokak adları: her ad bir kez, en uzun düz parçasına yazılır
    const en = new Map(); for (const p of yakin) for (const y of p.veri.y) { const ad = y.k < 2 && sehir.M.adlar[y.n]; if (!ad) continue; for (let i = 2; i < y.p.length; i += 2) { const a = [y.p[i - 2] + p.i * T, y.p[i - 1] + p.j * T, y.p[i] + p.i * T, y.p[i + 1] + p.j * T], L = Math.hypot(a[2] - a[0], a[3] - a[1]), x = (a[0] + a[2]) / 2, z = (a[1] + a[3]) / 2; if (Math.abs(x - o.x) > H / O - 60 || Math.abs(z - o.z) > H / O - 30) continue; if (L > (en.get(ad)?.L || 0)) en.set(ad, { L, a, x, z, k: y.k }); } }
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; const dolu = [];
    for (const [ad, e] of [...en].sort((a, b) => a[1].k - b[1].k || b[1].L - a[1].L)) { const px = (e.k ? 10 : 13) / O, w = ad.length * px * 0.28; if (dolu.some((d) => Math.hypot(d[0] - e.x, d[1] - e.z) < (d[2] + w) * 0.75)) continue; dolu.push([e.x, e.z, w]); let a = Math.atan2(e.a[3] - e.a[1], e.a[2] - e.a[0]); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; g.save(); g.translate(e.x, e.z); g.rotate(a); g.font = `600 ${px}px "Segoe UI",Arial`; g.lineWidth = 3 / O; g.strokeStyle = "rgba(255,255,255,.9)"; g.strokeText(ad, 0, 0); g.fillStyle = "#3a3a3a"; g.fillText(ad, 0, 0); g.restore(); }
  }
  g.setTransform(1, 0, 0, 1, H, H); g.rotate(Math.PI - o.yon); g.fillStyle = "#e0261b"; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 5); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke();
  g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"; g.font = '700 13px "Segoe UI",Arial'; g.lineWidth = 3; g.strokeStyle = "#fff"; g.fillStyle = "#b3122a"; g.strokeText("K", H, 13); g.fillText("K", H, 13);
}
addEventListener("keydown", (e) => { if (e.code === "KeyM" && !e.repeat && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || "")) $("buyuk").hidden = !$("buyuk").hidden; });
function hud(t) {
  if (t < hudAt) return;
  hudAt = t + 100;
  const o = yaya ? ben : sur;
  $("hiz").firstChild.textContent = Math.round(Math.abs(o.hiz) * 3.6);
  const y = sehir.yol(o.x, o.z, 30);
  $("sokak").textContent = y ? y.ad || "Adsız yol" : ""; // OSM'de adı yoksa eskisi ekranda kalmaz
  $("semt").textContent = sehir.semt(o.x, o.z);
  if (duyuru && t > duyuru) { $("bilgi").textContent = ""; duyuru = 0; }
  haritaCiz(mini, 220, 0.42, o, false);
  if (!$("buyuk").hidden) { const c = $("buyuk"), k = Math.round(Math.min(innerWidth, innerHeight) * 0.9); if (c.width !== k) c.width = c.height = k; haritaCiz(c.getContext("2d"), k, k / 1500, o, true); }
  if (Math.abs(o.hiz) > 8) $("tuslar").classList.add("sil");
}

addEventListener("resize", () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

let kare = 0, kareAt = performance.now(), fps = 0;
function ayarla() {
  kare++;
  const g = performance.now() - kareAt;
  if (g < 2000) return;
  fps = (kare * 1000) / g; kare = 0; kareAt = performance.now();
}

const saat = new THREE.Clock();
{ const m = sehir.M.yer.find((y) => y.ad === par.get("yer")) || sehir.M.yer.find((y) => y.ad === SEHIR.baslangic) || sehir.M.yer[0]; par.has("x") ? git(+par.get("x"), +par.get("z")) : git(m.x, m.z, m.ad); }
let guvenli = 0;
renderer.setAnimationLoop((t) => {
  const dt = Math.min(0.1, saat.getDelta());
  const kus = !!gel?.kus, o = yaya ? ben : sur, mk = kus && !bekle ? gel.mrk : o, kamR = kus ? gel.kamera : camera; // kuş bakışında harita merkezi çevresi yüklenir
  sehir.guncelle(mk.x, mk.z);
  if (bekle) yerles();
  else {
    const gir = kus ? { yon: 0, el: true } : window.surucu ? window.surucu(sur) : { gaz: tus.has("KeyW"), fren: tus.has("KeyS"), el: tus.has("Space"), kos: tus.has("ShiftLeft") || tus.has("ShiftRight"), yon: (tus.has("KeyA") ? 1 : 0) - (tus.has("KeyD") ? 1 : 0) };
    if (yaya) yuru(dt, gir); else {
    const n = Math.max(1, Math.ceil(dt / 0.02));
    for (let i = 0; i < n; i++) sur.adim(dt / n, gir);
    // Son güvenli yol: denize düşünce oraya dönülür
    if (sur.asfalt && t > guvenli) { son = { x: sur.x, z: sur.z, yon: sur.yon }; guvenli = t + 1500; }
    if (sur.y < -1 && son) { Object.assign(sur, { ...son, vx: 0, vz: 0, y: sehir.yer(son.x, son.z) + 0.2 }); ilk = true; duyur("Denize düştün, yola geri kondun"); }
    benim.fren = gir.el || (gir.fren && sur.hiz > 0.3) ? 1 : 0;
    }
  }
  const suDer = yaya ? Math.max(0, -sehir.yer(ben.x, ben.z)) : (sur.su || 0);
  suOyuncu.value.set(o.x, o.z, Math.abs(o.hiz), suDer > 0.02 || sehir.yer(o.x, o.z) < 0.15 ? suDer + 0.05 : 0);
  suYon.value.set(Math.sin(o.yon), Math.cos(o.yon));
  if (!bekle && suDer > 0.02 && Math.abs(o.hiz) > 0.8) {
    const k = Math.min(4, Math.ceil(Math.abs(o.hiz) * 0.4));
    for (let i = 0; i < k; i++) {
      const a = Math.random() * 6.28, r = yaya ? 0.25 : 0.95;
      suSici.ekle(o.x + Math.cos(a) * r, 0.06, o.z + Math.sin(a) * r, Math.cos(a) * (1.2 + Math.random() * 1.5), 1.4 + Math.min(2.5, Math.abs(o.hiz) * 0.25) * Math.random(), Math.sin(a) * (1.2 + Math.random() * 1.5));
    }
  }
  suSici.guncelle(dt);
  Object.assign(benim, { x: sur.x, y: sur.y, z: sur.z, yon: sur.yon, egimX: sur.egimX + THREE.MathUtils.clamp((sur.ivme || 0) * 0.003, -0.03, 0.03) + (sur.su > 0.05 ? Math.sin(t * 0.004) * 0.018 : 0), egimZ: sur.egimZ + sur.don * sur.hiz * 0.005 + (sur.su > 0.05 ? Math.cos(t * 0.0033) * 0.022 : 0), yol: sur.yol, dum: sur.dum });
  kamera(dt);
  camera.updateMatrixWorld();
  gel?.guncelle(dt, tus, camera, o);
  if (!bekle) { sahil.guncelle(dt, mk.x, mk.z, o); canli.ek.length = 0; canli.ek.push(...sahil.parcalar); }
  if (!bekle) canli.guncelle(dt, mk.x, mk.z, yaya ? [ben] : [sur], kamR, yaya ? null : benim, yaya ? ben : null);
  hava.guncelle(kamR, mk.x, kus ? sehir.yer(mk.x, mk.z) : o.y, mk.z, kus); deniz.position.set(kamR.position.x, 0, kamR.position.z);
  wind.value = t / 1000; zaman.value = t / 1000; dalga.offset.set((t * 0.00006) % 1, (t * 0.00004) % 1);
  hud(t);
  ayarla(); // tuvali sildiği için çizimden önce
  if (window.sc?.sabit) { const k = window.sc.sabit; camera.position.set(k[0], sehir.yer(k[0], k[1]) + k[2], k[1]); camera.lookAt(k[3], sehir.yer(k[3], k[4]) + k[5], k[4]); } // sınama kamerası
  if (!isindi) return; renderer.info.reset(); kus ? renderer.render(scene, kamR) : goruntu.ciz(scene, kamR);
});
setTimeout(() => $("tuslar").classList.add("sil"), 25000);
window.sc = { scene, renderer, bellek: () => { let g = 0, d = 0; const v = new Set(); scene.traverse((o) => { if (o.geometry && !v.has(o.geometry)) { v.add(o.geometry); for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) if (a) g += a.count * a.itemSize * (a.array?.BYTES_PER_ELEMENT || 1); } const m = o.material?.map; if (m?.image && !v.has(m)) { v.add(m); d += (m.image.width || 0) * (m.image.height || 0) * 5.3; } }); return { geoMB: Math.round(g / 1e6), dokuMB: Math.round(d / 1e6), kayip: renderer.getContext().isContextLost() }; }, canli, sahil, ben, benim, inBin, yayaMi: () => yaya, sur, sehir, camera, scene, renderer, git, THREE, durum: () => ({ fps: Math.round(fps), oran, ucgen: renderer.info.render.triangles, cizim: renderer.info.render.calls, x: sur.x | 0, z: sur.z | 0, hiz: Math.round(sur.hiz * 3.6), mesgul: sehir.mesgul(), trafik: canli.trafik.length, insan: canli.insan.length }) };
