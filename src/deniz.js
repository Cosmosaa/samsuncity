// Karadeniz: saydam sığ su, kıyıya yürüyen dalga, gidip gelen su çizgisi, araç ve yaya izi, su sıçraması, deniz sesi
import * as THREE from "three";

/** Dalga eğimi dokusu: 110 dalganın eğimi yarım kayan noktalı yazılır; 8 bitlik doku denizde kumaş gibi çizgi bırakıyordu */
function egimDokusu() {
  const S = 512, d = new Uint16Array(S * S * 4), gx = new Float32Array(S * S), gy = new Float32Array(S * S), yp = THREE.DataUtils.toHalfFloat; let r = 7, n = 0;
  const ras = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  while (n < 110) {
    const k = 2 * Math.pow(24, Math.pow(ras(), 0.8)), y = 0.9 + (ras() + ras() + ras() - 1.5) * 2.1, a = Math.round(Math.cos(y) * k), b = Math.round(Math.sin(y) * k), q = ras() * 6.2832; if (!a && !b) continue; n++;
    const g = 0.155 / Math.pow(Math.hypot(a, b) / 8, 0.25) / Math.hypot(a, b), ka = (a * 6.2832) / S, kb = (b * 6.2832) / S;
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const c = Math.cos(x * ka + y * kb + q) * g; gx[i] -= a * c; gy[i] -= b * c; }
  }
  for (let i = 0; i < S * S; i++) { d[i * 4] = yp(gx[i] * 0.5 + 0.5); d[i * 4 + 1] = yp(gy[i] * 0.5 + 0.5); d[i * 4 + 2] = d[i * 4 + 3] = yp(1); }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat, THREE.HalfFloatType);
  return Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, needsUpdate: true });
}

// Kabarcık hücreleri: en yakın iki merkeze uzaklık. Gürültünün ızgarası yakın köpükte göze batıyordu
const KABARCIK = `
  vec2 kh2(vec2 p){ p = mod(p, 256.); vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  vec2 hucre(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), r = g + kh2(i + g) - f; float m = dot(r, r); if (m < a) { b = a; a = m; } else if (m < b) b = m; } return sqrt(vec2(a, b)); }
`;
const IZ = 20, EGIM = 0.055; // kıyı eğimi: haritadaki dip 1 m'de 5,5 cm iner

// Köşe ve piksel gölgelendiricisinin ortak dalgası. kiyi = su çizgisine metre
const ORTAK = `uniform sampler2D uDerin; uniform float uZaman; uniform vec4 uKutu;
  float dh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 dg(vec2 i){ float a = dh(i) * 6.2832; return vec2(cos(a), sin(a)); }
  float dq(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(dg(i), f), dot(dg(i+vec2(1,0)), f-vec2(1,0)), u.x), mix(dot(dg(i+vec2(0,1)), f-vec2(0,1)), dot(dg(i+vec2(1,1)), f-vec2(1,1)), u.x), u.y); }
  float dn(vec2 p){ return clamp(.5 + .62 * dq(mat2(.92,.39,-.39,.92) * p) + .42 * dq(mat2(.55,-.84,.84,.55) * p * 1.73 + 19.3), 0., 1.); }
  float dip(vec2 w){ return (texture2D(uDerin, (w - uKutu.xy + 12.5) / uKutu.zw).r * 255. - 128.) / 25.; }
  float evre(vec2 w, float kiyi){ return kiyi / 15. + uZaman * .1 + dn(w * .012) * 1.5; }
  float guc(float kiyi){ return smoothstep(75., 20., kiyi) * smoothstep(0., 7., kiyi); }
  float gel(vec2 w){ return .05 * sin(uZaman * .55 + w.x * .021 + sin(w.y * .017) * 1.6) + .02 * sin(uZaman * 1.07 - w.x * .047 + w.y * .03); }
  vec3 olu(vec2 w){ vec2 a = vec2(.085, .045), b = vec2(-.04, .11), c = vec2(.19, -.13); float p = dot(w, a) + uZaman * 1.0, q = dot(w, b) + uZaman * 1.25, r = dot(w, c) + uZaman * 1.6; return vec3(a * cos(p) * .10 + b * cos(q) * .07 + c * cos(r) * .035, sin(p) * .10 + sin(q) * .07 + sin(r) * .035); }
`;

export function denizKur(scene, sehir) {
  const { W, H, G, GX, GZ } = sehir.M, zaman = { value: 0 }, oyuncu = { value: new THREE.Vector4() }, iz = { value: Array.from({ length: IZ }, () => new THREE.Vector4(0, 0, 0, 0)) };
  const d = new Uint8Array(W * H); for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) d[k] = Math.max(0, Math.min(255, 128 - sehir.yer(GX + i * G, GZ + j * G) * 25)); // 0,04 m adım, -5..+5 m
  const derin = Object.assign(new THREE.DataTexture(d, W, H, THREE.RedFormat), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });

  // Renk, saydamlıkla önceden çarpılmış yazılır: yansıma sığ suda da tam güçte kalır
  const mat = new THREE.MeshStandardMaterial({ color: "#000000", roughness: 0.12, metalness: 0, normalMap: egimDokusu(), transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDerin: { value: derin }, uZaman: zaman, uKutu: { value: new THREE.Vector4(GX, GZ, W * G, H * G) }, uOyuncu: oyuncu, uIz: iz });
    s.vertexShader = "varying vec2 vYer; varying float vKabar;\n" + ORTAK + s.vertexShader.replace("#include <begin_vertex>", `
      vec2 p = position.xz; float r = length(p); vec2 wp = p * (95. + 19905. * r * r * r);
      vec3 transformed = vec3(wp.x, 0., wp.y); vYer = (modelMatrix * vec4(transformed, 1.)).xz;
      float d0 = dip(vYer), kiyi = max(d0, 0.) / ${EGIM}, uz = length(wp), f = fract(evre(vYer, kiyi)), yk = 1. - smoothstep(150., 420., uz);
      // Dalga sırtı: önü dik, arkası yatık; kıyıya yaklaştıkça yükselir, son metrelerde söner
      vKabar = gel(vYer) * (1. - smoothstep(300., 900., uz)) + yk * (guc(kiyi) * .2 * (smoothstep(.62, 1., f) + smoothstep(.34, 0., f) * (1. - step(.62, f)) - .22) + smoothstep(.3, 2.6, d0) * olu(vYer).z);
      transformed.y = vKabar;`);
    s.fragmentShader = "varying vec2 vYer; varying float vKabar; uniform vec4 uOyuncu, uIz[" + IZ + "]; float kopuk, yamac, der, kiyi, g1, gec, yirt; vec2 izEgim;\n" + ORTAK + KABARCIK + s.fragmentShader
      .replace("#include <map_fragment>", `float d0 = dip(vYer); der = max(d0 + vKabar, 0.); kiyi = max(d0, 0.) / ${EGIM}; g1 = dn(vYer * .06 + uZaman * .03); kopuk = 0.; yamac = 0.; izEgim = vec2(0.);
        float ag1 = abs(dq(mat2(.8,.6,-.6,.8) * vYer * .9 + uZaman * .05)), ag2 = abs(dq(mat2(.5,-.87,.87,.5) * vYer * 2.1 - uZaman * .08)), ag = ag1 + ag2 * .7; // köpüğün ağ dokusu
        if (kiyi < 75.) {
          float g2 = .6 * dn(mat2(.8,.6,-.6,.8) * vYer * .55 - uZaman * .2) + .4 * dn(mat2(.36,-.93,.93,.36) * vYer * 1.7 + uZaman * .3);
          float fz = evre(vYer, kiyi) + (g2 - .5) * .016, no = floor(fz), f = fz - no, gu = guc(kiyi);
          float kir = smoothstep(.47, .66, dn(vYer * .031 + no * 17.3) + .1 * smoothstep(30., 8., kiyi)) * smoothstep(46., 20., kiyi);
          yamac = gu * (smoothstep(.62, .95, f) * smoothstep(1., .92, f) * .2 - smoothstep(0., .05, f) * smoothstep(.4, .1, f) * .08);
          float yas = f / (.25 + .5 * g1), on = smoothstep(0., .012, f) * smoothstep(.11, .02, f) * smoothstep(.2, .55, g2 + .12), ar = smoothstep(0., .03, f) * smoothstep(1., .1, yas) * smoothstep(.34 - .26 * yas, .05, ag);
          // Su çizgisi: gelgit eden ince su tabakasının ucunda dar köpük, gerisinde seyrek ağ
          float uc = smoothstep(.0, .012, der) * smoothstep(.055, .018, der), ince = smoothstep(.2, .04, der) * smoothstep(.2, .05, ag);
          kopuk = clamp(kir * (on * .95 + ar * .75) + (uc * .8 + ince * .55) * smoothstep(.15, .5, g2 + .1), 0., 1.);
        }
        // Araç veya yayanın çevresinde halka dalga; geçtiği yolda yavaş yavaş dağılan köpük izi
        if (uOyuncu.w > 0.) { vec2 dp = vYer - uOyuncu.xy; float m = length(dp);
          if (m < 60.) { float hz = min(1., uOyuncu.z / 7.); izEgim = dp / max(m, .3) * sin(m * (uOyuncu.w > 1.5 ? 11. : 3.6) - uZaman * (uOyuncu.w > 1.5 ? 9. : 7.)) * exp(-m * (uOyuncu.w > 1.5 ? .9 : .3)) * (.1 + hz * .2) * smoothstep(uOyuncu.w > 1.5 ? .1 : .6, uOyuncu.w > 1.5 ? .4 : 1.6, m); } }
        { float t = 0.; for (int i = 0; i < ${IZ}; i++) { vec4 q = uIz[i], o = uIz[i == 0 ? ${IZ - 1} : i - 1]; if (q.w <= 0.) continue; vec2 a = vYer - q.xy, b = o.xy - q.xy; if (o.w <= 0. || dot(b, b) > 9.) b = vec2(0.);
            float h = clamp(dot(a, b) / max(dot(b, b), 1e-4), 0., 1.), w = mix(q.w, o.w, h), m = length(a - b * h), R = q.z + (1. - w) * 2.; t = max(t, (1. - smoothstep(R * .55, R, m)) * (.5 + .5 * smoothstep(.1, R * .6, m)) * w); } // iki tekerlek hattı ortadan yoğun
          if (t > 0.) { vec2 k = vYer + .5 * vec2(dq(vYer * 1.3), dq(vYer.yx * 1.3 + 9.)) + .2 * vec2(dq(vYer * 3.7 + 2.), dq(vYer.yx * 3.7 + 5.)), h1 = hucre(k * 2.1), h2 = hucre(mat2(.8,.6,-.6,.8) * k * 5.3); // açıldıkça incelen köpük ağı
            float ag3 = min(h1.y - h1.x, (h2.y - h2.x) * .8 + .08), par = dn(vYer * .9 + 4.), es = (.02 + t * .36) * (.35 + par); kopuk = max(kopuk, (1. - smoothstep(es * .3, es + .12, ag3)) * smoothstep(0., .45, t) * smoothstep(.12, .5, par + t * .35) * .8); } }
        { float yk = 1. - smoothstep(5., 26., length(vViewPosition)); if (yk > 0. && kopuk > .01) { float b = hucre(vYer * 11.).x, c = hucre(mat2(.6,.8,-.8,.6) * vYer * 23.).x; kopuk *= mix(1., clamp(1.25 - b * .75 - c * .35, .25, 1.) , yk); } } // yakında köpük kabarcık kabarcık görünür
        kopuk *= smoothstep(0., .012, der); diffuseColor.rgb = vec3(.74, .78, .77) * kopuk;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(.13, .36, smoothstep(20., 600., length(vViewPosition))), .9, kopuk);")
      .replace("#include <normal_fragment_maps>", `vec2 q = vYer; float uz = length(vViewPosition);
        vec2 d1 = texture2D(normalMap, mat2(.87,.5,-.5,.87) * q * .021 + uZaman * vec2(.011,.006)).xy * 2. - 1., d2 = texture2D(normalMap, mat2(.34,-.94,.94,.34) * q * .077 + uZaman * vec2(-.013,.017)).xy * 2. - 1.;
        vec2 d3 = texture2D(normalMap, mat2(-.6,.8,-.8,-.6) * q * .0057 + uZaman * .003).xy * 2. - 1., d4 = texture2D(normalMap, mat2(.95,.31,-.31,.95) * q * .19 + uZaman * vec2(.03,-.024)).xy * 2. - 1.;
        float sig = mix(.45, 1., smoothstep(.1, 1.4, der)); // sığda kırışık küçülür
        vec2 e = (d1 * .32 + d2 * .5 * smoothstep(300., 30., uz) + d4 * .4 * smoothstep(110., 8., uz) + d3 * .14) * mix(.27, .11, smoothstep(40., 900., uz)) * sig;
        e -= olu(q).xy * smoothstep(.3, 2.6, der) * smoothstep(420., 120., uz);
        if (yamac != 0.) { vec2 h = (vYer - uKutu.xy + 12.5) / uKutu.zw, b = 25. / uKutu.zw, k = vec2(texture2D(uDerin, h + vec2(b.x, 0.)).r - texture2D(uDerin, h - vec2(b.x, 0.)).r, texture2D(uDerin, h + vec2(0., b.y)).r - texture2D(uDerin, h - vec2(0., b.y)).r); e -= k / max(length(k), 1e-4) * yamac; }
        e = (e + izEgim) * (1. - .55 * kopuk); vec3 V = normalize(vViewPosition);
        normal = normalize((viewMatrix * vec4(normalize(vec3(e.x, 1., e.y)), 0.)).xyz);
        // Kameraya sırtını dönen dalga yüzü görünmez: açı sıfırda kırpılınca düz açık leke bırakıyordu
        { float a = dot(normal, V), k = .5 * (a + .13 + sqrt((a - .13) * (a - .13) + .012)); normal = normalize(normal + V * (k - a)); }`)
      .replace("#include <emissivemap_fragment>", `{ float nv = clamp(dot(normal, V), 0., 1.), fr = .02 + .98 * pow(1. - nv, 5.), dik = max(dot((viewMatrix * vec4(0., 1., 0., 0.)).xyz, V), .0);
          // Suyun içinden geçen yol: kırılma yüzünden en yatık bakışta bile derinliğin 1,5 katı
          float yol = der / max(sqrt(1. - (1. - dik * dik) * .565), .3); gec = exp(-yol * 1.55) * (1. - fr) * (1. - kopuk * .92);
          vec3 su = mix(vec3(.075, .128, .1), vec3(.012, .054, .066), smoothstep(.2, 4., der)) * (.88 + .24 * g1);
          su += vec3(.03, .075, .06) * smoothstep(.02, .16, yamac) * smoothstep(160., 20., uz); // ince dalga sırtından geçen ışık
          float gunes = 0.; if (der < 1.1 && uz < 45.) { vec2 w = .16 * vec2(dq(vYer * 1.7 + uZaman * .3), dq(vYer.yx * 1.7 - uZaman * .26)), a = hucre((vYer + w) * 1.9 + uZaman * vec2(.11, .07)), b = hucre(mat2(.6,.8,-.8,.6) * (vYer - w) * 2.6 - uZaman * vec2(.09, .12)); gunes = pow(1. - clamp((a.y - a.x) * 1.5, 0., 1.), 4.) * .6 + pow(1. - clamp((b.y - b.x) * 1.5, 0., 1.), 4.) * .6; gunes *= gunes; }
          float isil = gunes * smoothstep(.05, .25, der) * smoothstep(1.1, .3, der) * smoothstep(45., 10., uz); // dipte oynayan güneş ağı
          totalEmissiveRadiance += su * (1. - fr) * (1. - exp(-yol * 1.55)) * (1. - kopuk) + vec3(.13, .125, .095) * isil * gec;
          diffuseColor.a = 1. - gec; }`)
      // Gök yansıması pürüzlü okunur: bulutlar denizde keskin kenarlı leke bırakmaz; güneş parıltısı kendi pürüzüyle kalır
      .replace("#include <lights_fragment_maps>", THREE.ShaderChunk.lights_fragment_maps.replace("getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )", "getIBLRadiance( geometryViewDir, geometryNormal, max(material.roughness, .46) )"))
      // Su çizgisinde kararmadan incelir
      .replace("#include <opaque_fragment>", "outgoingLight *= smoothstep(0., .01, der);\n diffuseColor.a *= smoothstep(0., .01, der);\n#include <opaque_fragment>");
  };
  mat.normalScale.set(1, 1);
  const yuz = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 180, 180).rotateX(-Math.PI / 2), mat); yuz.renderOrder = 3; yuz.frustumCulled = false; scene.add(yuz);

  // ---- Sıçrama: ağır damla ve havada asılı kalan su sisi, ikisi de yumuşak kenarlı ----
  const tv = document.createElement("canvas"); tv.width = tv.height = 64; { const g = tv.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.35, "rgba(255,255,255,.55)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const benek = new THREE.CanvasTexture(tv);
  // Su sisi: düzgün daire değil, parçalı öbek
  const tv2 = document.createElement("canvas"); tv2.width = tv2.height = 128; { const g = tv2.getContext("2d"); for (let i = 0; i < 260; i++) { const a = i * 2.4, r = Math.sqrt(i / 260) * 56 * (0.8 + ((i * 53) % 20) / 100), iri = i % 9 === 0, b = iri ? 9 + (i % 7) : 1 + ((i * 37) % 22) / 10, al = (iri ? 0.16 : 0.75) * (1 - r / 64); g.globalAlpha = al; g.drawImage(tv, 64 + Math.cos(a) * r - b, 64 + Math.sin(a) * r * 0.8 - b, b * 2, b * 2); } }
  const pus = new THREE.CanvasTexture(tv2);
  function bulut(N, boy, agirlik, surtun, guc, gor = benek) {
    const pos = new Float32Array(N * 3).fill(-999), renk = new Float32Array(N * 4).fill(1), v = new Float32Array(N * 3), om = new Float32Array(N), top = new Float32Array(N), g = new THREE.BufferGeometry(); let i0 = 0;
    for (let i = 0; i < N; i++) renk[i * 4 + 3] = 0;
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(renk, 4));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map: gor, color: "#dfe9ea", size: boy, vertexColors: true, transparent: true, depthWrite: false })); p.frustumCulled = false; p.renderOrder = 4; p.visible = false; scene.add(p);
    return { ekle(x, y, z, vx, vy, vz, sn) { const k = i0 * 3; pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; v[k] = vx; v[k + 1] = vy; v[k + 2] = vz; om[i0] = top[i0] = sn; i0 = (i0 + 1) % N; },
      guncelle(dt) { let var_ = false; const s = Math.exp(-dt * surtun); for (let i = 0; i < N; i++) { if (om[i] <= 0) continue; const k = i * 3; om[i] -= dt; v[k] *= s; v[k + 2] *= s; v[k + 1] = v[k + 1] * s - agirlik * dt; pos[k] += v[k] * dt; pos[k + 1] += v[k + 1] * dt; pos[k + 2] += v[k + 2] * dt; if (om[i] <= 0 || (pos[k + 1] < -0.05 && v[k + 1] < 0)) { om[i] = 0; pos[k + 1] = -999; renk[i * 4 + 3] = 0; } else { var_ = true; renk[i * 4 + 3] = guc * Math.min(1, (om[i] / top[i]) * 1.6); } }
        if (var_ || p.visible) { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; } p.visible = var_; } };
  }
  /** Damlalar uçuş yönünde uzayan ince su çizgileridir */
  function damlalar(N) {
    const pos = new Float32Array(N * 6).fill(-999), renk = new Float32Array(N * 8).fill(1), v = new Float32Array(N * 3), om = new Float32Array(N), g = new THREE.BufferGeometry(); let i0 = 0; for (let i = 0; i < N * 2; i++) renk[i * 4 + 3] = 0;
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(renk, 4));
    const p = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#e6eeee", vertexColors: true, transparent: true, depthWrite: false })); p.frustumCulled = false; p.renderOrder = 5; p.visible = false; scene.add(p);
    return { ekle(x, y, z, vx, vy, vz, sn) { const k = i0 * 6; pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; v[i0 * 3] = vx; v[i0 * 3 + 1] = vy; v[i0 * 3 + 2] = vz; om[i0] = sn; i0 = (i0 + 1) % N; },
      guncelle(dt) { let var_ = false; const s = Math.exp(-dt * 0.6); for (let i = 0; i < N; i++) { if (om[i] <= 0) continue; const k = i * 6, q = i * 3, c = i * 8; om[i] -= dt; v[q] *= s; v[q + 2] *= s; v[q + 1] -= 9.8 * dt; for (let e = 0; e < 3; e++) { pos[k + e] += v[q + e] * dt; pos[k + 3 + e] = pos[k + e] - v[q + e] * 0.028; }
          if (om[i] <= 0 || (pos[k + 1] < -0.05 && v[q + 1] < 0)) { om[i] = 0; pos[k + 1] = pos[k + 4] = -999; renk[c + 3] = renk[c + 7] = 0; } else { var_ = true; const a = Math.min(1, om[i] * 4); renk[c + 3] = 0.75 * a; renk[c + 7] = 0.12 * a; } }
        if (var_ || p.visible) { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; } p.visible = var_; } };
  }
  const damla = damlalar(2200), sis = bulut(520, 0.85, 7, 1.2, 0.5, pus);

  // ---- Ses: kayıt yok, gürültüden üretilir. Kıyıya yaklaşınca dalga uğultusu, suda giderken şırıltı ----
  let ses = null;
  const baslat = () => {
    if (ses) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      const c = new A(), n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), q = b.getChannelData(0); let k = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; k = k * 0.96 + w * 0.04; q[i] = k * 2.2 + w * 0.12; } for (let i = 0; i < 4000; i++) { const a = i / 4000; q[i] = q[i] * a + q[n - 4000 + i] * (1 - a); }
      const hat = (tip, hz, Q, don) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / c.sampleRate; s.playbackRate.value = don; f.type = tip; f.frequency.value = hz; f.Q.value = Q; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(0, Math.random() * 2); return { f, g }; };
      ses = { c, ugultu: hat("lowpass", 420, 0.4, 0.8), kirilma: hat("bandpass", 1500, 0.5, 1), sirilti: hat("bandpass", 2300, 0.6, 1.25), govde: hat("lowpass", 520, 0.7, 1) };
    } catch { ses = null; }
  };
  for (const o of ["keydown", "pointerdown"]) addEventListener(o, baslat, { once: true });
  addEventListener("visibilitychange", () => { if (ses) document.hidden ? ses.c.suspend() : ses.c.resume(); });

  let izT = 0, son = [1e9, 1e9], onceki = 0, birikim = 0, kiyiUz = 1e9, kiyiT = 0;
  /** o: {x, z, yon, hiz}; suDer: bulunduğu yerin derinliği; yaya */
  function guncelle(t, dt, kam, o, suDer, yaya, dur) {
    zaman.value = t / 1000; yuz.position.set(kam.position.x, 0, kam.position.z);
    const hiz = Math.abs(o.hiz), suda = suDer > 0.02, S = Math.sin(o.yon), C = Math.cos(o.yon), ileri = Math.sign(o.hiz) || 1;
    oyuncu.value.set(o.x, o.z, yaya ? hiz * 2.5 : hiz, suda ? (yaya ? 2 : 1) : 0);
    for (const q of iz.value) if (q.w > 0) q.w = Math.max(0, q.w - dt / (yaya ? 2.6 : 5));
    if (suda && !dur) {
      const ara = yaya ? 0.55 : 1.15; if (Math.hypot(o.x - son[0], o.z - son[1]) > ara) { son = [o.x, o.z]; iz.value[izT].set(o.x - (yaya ? 0 : S * 1.2 * ileri), o.z - (yaya ? 0 : C * 1.2 * ileri), yaya ? 0.16 : 1.15, yaya ? Math.min(0.3, hiz * 0.09) : Math.min(1, 0.4 + hiz * 0.09)); izT = (izT + 1) % IZ; }
      const dal = Math.min(1, suDer / 0.3), derinlik = Math.max(0, Math.min(1, (suDer - 0.35) / 0.4)), R = Math.random;
      if (hiz > 0.7) {
        birikim += dt * (yaya ? 22 * Math.min(1.6, hiz) : Math.min(1900, 190 * hiz) * (0.35 + 0.65 * dal) * (1 - 0.7 * derinlik)); let n = Math.min(190, birikim | 0); birikim -= birikim | 0;
        while (n--) { const yan = R() < 0.5 ? 1 : -1, on = yaya ? 0.15 : R() < 0.7 ? 1.35 * ileri : -1.25 * ileri, g = yaya ? 0.16 : 0.86, x = o.x + S * (on + (on * o.hiz > 0 ? 0.55 * derinlik * ileri : 0)) + C * yan * g * (1 - 0.5 * derinlik * R()), z = o.z + C * on - S * yan * g;
          // Tekerlek suyu yana ve geriye iner kalkar bir yelpaze olarak atar
          const y = yaya ? 0.5 + R() * 0.8 : (0.9 + hiz * 0.34) * (0.5 + R() * 0.8), i = yaya ? hiz * 0.6 : hiz * (0.25 + R() * 0.4), u = yaya ? 0.8 + R() : (1.3 + hiz * 0.24) * (0.25 + R());
          damla.ekle(x, 0.04, z, S * i * ileri + C * yan * y, u, C * i * ileri - S * yan * y, 0.5 + R() * 0.6);
          if (!yaya && hiz > 2.5 && R() < 0.24 - 0.12 * derinlik) sis.ekle(x, 0.25, z, S * i * 0.6 * ileri + C * yan * y * 0.7, u * 0.9, C * i * 0.6 * ileri - S * yan * y * 0.7, 0.5 + R() * 0.45); }
      }
      // Suya ilk çarpış: önde iki yana açılan büyük sıçrama
      if (!yaya && onceki <= 0.06 && suDer > 0.06 && hiz > 5) for (let i = 0; i < 170; i++) { const a = (R() - 0.5) * 2.6, v = hiz * (0.3 + R() * 0.45), q = o.yon + a, x = o.x + S * 1.9 * ileri + C * a * 0.6, z = o.z + C * 1.9 * ileri - S * a * 0.6; damla.ekle(x, 0.05, z, Math.sin(q) * v * ileri, 1 + R() * hiz * 0.32, Math.cos(q) * v * ileri, 0.7 + R() * 0.6); if (i % 7 === 0) sis.ekle(x, 0.4, z, Math.sin(q) * v * 0.6 * ileri, 1 + R(), Math.cos(q) * v * 0.6 * ileri, 1 + R() * 0.7); }
    }
    onceki = suDer; damla.guncelle(dt); sis.guncelle(dt);
    if (ses) {
      if (t > kiyiT) { kiyiT = t + 400; kiyiUz = 1e9; for (let r = 0; r <= 320 && kiyiUz > 1e8; r += r < 60 ? 12 : 40) for (let a = 0; a < 12; a++) if (sehir.yer(o.x + Math.cos(a * 0.5236) * r, o.z + Math.sin(a * 0.5236) * r) < -0.05) { kiyiUz = r; break; } }
      const z = ses.c.currentTime, yk = dur ? 0 : 1 / (1 + (kiyiUz / 38) ** 1.7) * (kiyiUz > 400 ? 0 : 1), s = t / 1000, kab = 0.5 + 0.5 * Math.sin(s * 0.628), kab2 = Math.max(0, Math.sin(s * 0.628 - 0.7)) ** 2, su = suda && !dur ? Math.min(1, hiz / 8) * Math.min(1, suDer / 0.12) : 0;
      for (const [h, g] of [[ses.ugultu, yk * (0.16 + 0.1 * kab)], [ses.kirilma, yk * (0.02 + 0.09 * kab2)], [ses.sirilti, su * 0.2], [ses.govde, su * 0.34]]) h.g.gain.setTargetAtTime(g, z, 0.12);
      ses.sirilti.f.frequency.setTargetAtTime(1500 + hiz * 130, z, 0.1);
    }
  }
  /** Su yüzünün o noktadaki yüksekliği (yaklaşık): araç ve yaya suyla birlikte oynar */
  const salin = (x, z) => { const t = zaman.value; return Math.sin(x * 0.085 + z * 0.045 + t) * 0.1 + Math.sin(x * -0.04 + z * 0.11 + t * 1.25) * 0.07; };
  return { guncelle, salin, zaman };
}
