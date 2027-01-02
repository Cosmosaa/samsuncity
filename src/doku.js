// Bina ve yol yüzeyleri: tek doku dizisinde katmanlar, böylece her harita parçası tek çizimde biter.
// Görselleri arac/yuzey.html üretir: renk (1024) ve kabartma (512; kırmızı-yeşil eğim, mavi pürüz)
import * as THREE from "three";

// Zeminde dünya ölçeğinde renk oynaması: çimde kuru ve gür yerler, asfaltta solma, kumda ıslak kıyı. Kaplama tekrarı böyle örtülür
/** Kumsal: iki açıda okunan kum taraması, yakında tane, suya yakın ıslak bant. d: kaplama dizisi, p: dünya konumu */
export const KUM = `float kh(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  float kn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(kh(i), kh(i + vec2(1, 0)), f.x), mix(kh(i + vec2(0, 1)), kh(i + vec2(1, 1)), f.x), f.y); }
  vec3 kumRenk(sampler2DArray d, vec3 p, float uz) { vec2 q = p.xz; vec3 a = texture(d, vec3(q / 2.3, 7.)).rgb, b = texture(d, vec3(mat2(.77, .64, -.64, .77) * q / 3.1 + .37, 7.)).rgb;
    float g = kn(q * .047), h = kn(q.yx * .19 + 5.), s = kn(q * .6 + 9.), is = smoothstep(.1, .8, p.y + h * .35);
    vec3 c = mix(a, b, smoothstep(.3, .7, kn(q * .31 + 3.))); c = mix(c, vec3(dot(c, vec3(.333))) * vec3(1.13, 1.02, .82), .6);
    c *= .84 + g * .16 + h * .1 + s * .06; c *= 1. + (kh(floor(q * 190.)) - .5) * .2 * smoothstep(9., 2., uz);
    return c * mix(vec3(.5, .47, .43), vec3(1.), is); }`;
const ZEMIN = KUM + `float zh(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  float zn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(zh(i), zh(i + vec2(1, 0)), f.x), mix(zh(i + vec2(0, 1)), zh(i + vec2(1, 1)), f.x), f.y); }
  vec3 zeminRenk(vec3 c, float kt, vec3 p) { float a = zn(p.xz * .021), b = zn(p.zx * .11 + 5.), e = zn(p.xz * .63 + 9.), v = a * .5 + b * .32 + e * .18;
    if (kt > 4.5 && kt < 5.5) { float kuru = smoothstep(.5, .78, a * .55 + b * .45); c *= .8 + v * .42; c = mix(c, dot(c, vec3(.3, .6, .1)) * vec3(1.32, 1.08, .5), kuru * .6); }
    else if (kt < 2.5) c *= .82 + v * .34; else c *= .87 + v * .26; return c; }`;
const SAY = { bina: 15, yol: 10 };
let cizici; /** Dokular doğrudan bu çiziciye yüklenir; sehirKur'dan önce çağrılır */
export const ciziciVer = (r) => (cizici = r);
/** Büyük katmanlar: her görsel tek başına açılıp ekran kartına konur, ana bellekte birikmez. src: adres listesi ya da alt alta dizilmiş tek görsel */
// ?bol=4: yalnız sınama içindir, başka bir oyun penceresi açıkken ekran kartı belleğine sığmak için kaplamaları küçültür
const BOL = Math.max(1, Number(new URLSearchParams(location.search).get("bol")) || 1);
export async function buyukKatman(src, N, W0, H0, renk = true, sarma = THREE.RepeatWrapping) {
  const W = W0 / BOL, H = H0 / BOL;
  const t = new THREE.DataArrayTexture(null, W, H, N); t.source.dataReady = false;
  Object.assign(t, { colorSpace: renk ? THREE.SRGBColorSpace : THREE.NoColorSpace, wrapS: THREE.RepeatWrapping, wrapT: sarma, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 16, needsUpdate: true });
  cizici.initTexture(t); const gl = cizici.getContext(), id = cizici.properties.get(t).__webglTexture;
  const koy = (i, r) => { cizici.state.bindTexture(gl.TEXTURE_2D_ARRAY, id); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RGBA, gl.UNSIGNED_BYTE, r); r.close(); };
  const oku = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u + " " + r.status); return r.blob(); }, sec = { colorSpaceConversion: "none", premultiplyAlpha: "none", ...(BOL > 1 && { resizeWidth: W, resizeHeight: H }) };
  if (Array.isArray(src)) for (let i = 0; i < N; i++) koy(i, await createImageBitmap(await oku(src[i]), sec));
  else { const b = await oku(src); for (let i = 0; i < N; i++) koy(i, await createImageBitmap(b, 0, i * H0, W0, H0, sec)); }
  cizici.state.bindTexture(gl.TEXTURE_2D_ARRAY, id); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); return t;
}
/** Alt alta dizilmiş kareleri doku dizisine çevirir; satır satır okunur ki bellek şişmesin */
export async function katmanlar(src, N, S, renk = true) {
  const im = await new THREE.ImageLoader().loadAsync(src), c = document.createElement("canvas"), veri = new Uint8Array(S * S * 4 * N);
  c.width = c.height = S;
  const g = c.getContext("2d", { willReadFrequently: true });
  for (let i = 0; i < N; i++) { g.clearRect(0, 0, S, S); g.drawImage(im, 0, i * S, S, S, 0, 0, S, S); veri.set(g.getImageData(0, 0, S, S).data, S * S * 4 * i); }
  const t = new THREE.DataArrayTexture(veri, S, S, N);
  // Ekran kartına gidince ana bellekteki kopya bırakılır
  t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };
  return Object.assign(t, { colorSpace: renk ? THREE.SRGBColorSpace : THREE.NoColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, needsUpdate: true });
}
// Vitrin içi: bakış ışını camın arkasındaki 6,4 x 7 m'lik odanın duvarına kadar izlenir, renk oradan 360° fotoğraftan okunur
const ODA = `float gurh(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  float gur(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gurh(i), gurh(i + vec2(1, 0)), f.x), mix(gurh(i + vec2(0, 1)), gurh(i + vec2(1, 1)), f.x), f.y); }
  vec3 odaRenk = vec3(0.); float odaVar = 0.;
  vec3 odaBak(vec2 uv, vec3 U, vec3 W, vec3 N, vec3 V, float kt, float uz) {
    float lu = length(U), lw = length(W), w = .5 * lu, h = .25 * lw, D = 7.; vec3 u = U / lu, y = W / lw; float yon = dot(u, cross(y, N)) < 0. ? -1. : 1.;
    vec3 p = vec3((fract(uv.x * 2.) - .5) * w * yon, fract(uv.y * 4.) * h, 0.), d = vec3(dot(V, u) * yon, dot(V, y), max(-dot(V, N), .02)); float X = w * .5 + 1.6;
    float t = min(min(((d.x > 0. ? X : -X) - p.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), ((d.y > 0. ? h : 0.) - p.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y)), D / d.z);
    vec3 q = p + d * t - vec3(0., 1.5, D * .42); float sat = floor(fract(uv.y) * 4.), s = floor(uv.x * 2.), k, a;
    if (kt < 5.) { k = sat < .5 ? 7. : sat < 1.5 ? 6. : sat < 2.5 ? 4. : 0.; a = sat < 1.5 ? .5 : sat < 2.5 ? .1 : .88; }
    else { k = sat < .5 ? 2. : sat < 1.5 ? 5. : sat < 2.5 ? 5. : 1.; a = sat < .5 ? .76 : sat < 1.5 ? .5 : sat < 2.5 ? .62 : .45; }
    if (vOda > .5) { k = floor(vOda + .5); a = .5; } // türe özel oda
    vec3 c = textureLod(uOda, vec3(atan(q.x, q.z) / 6.2831853 + a, .5 - asin(clamp(q.y / length(q), -1., 1.)) / 3.14159265, k), clamp(log2(uz / 7.), 0., 6.)).rgb;
    return c * mix(1., .55, clamp(t / 12., 0., 1.)); }`;
// Cephe derinliği: cam, çerçevenin 16 cm gerisinde çizilir; yandan bakınca pervazın içi görünür. Yakında sıvaya ince pütür eklenir
const DERIN = `
  float kt = floor(vKat + .5); vec2 dg = dFdx(vDoku), dh = dFdy(vDoku), uv2 = vDoku; vec3 kb = texture(uKab, vec3(vDoku, kt)).rgb, dk; float yan = 0.;
  { float uz = length(vViewPosition); bool pen = kt < 1.5 || kt > 7.5 && kt < 9.5 || kt > 10.5;
    if (pen && uz < 90. && kb.b < .3) {
      vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), N = normalize(cross(a, b)), V = normalize(-vViewPosition); float det = dg.x * dh.y - dg.y * dh.x;
      if (abs(det) > 1e-12) { vec3 U = (a * dh.y - b * dg.y) / det, W = (b * dg.x - a * dh.x) / det; float c = max(abs(dot(V, N)), .22);
        vec2 kay = vec2(dot(V, U) / dot(U, U), dot(V, W) / dot(W, W)) / c * .16 * (1. - smoothstep(50., 90., uz));
        vec3 k2 = textureGrad(uKab, vec3(vDoku + kay, kt), dg, dh).rgb; yan = smoothstep(.2, .45, k2.b); uv2 += kay; kb = mix(k2, vec3(.5, .5, .85), yan); } }
    if ((abs(kt - 3.) < .5 || abs(kt - 10.) < .5) && fract(vDoku.y * 4.) > .03 && fract(vDoku.y * 4.) < .75 && kb.b < .3) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), N = normalize(cross(a, b)); float det = dg.x * dh.y - dg.y * dh.x;
      if (abs(det) > 1e-12) { odaVar = 1. - smoothstep(.16, .3, kb.b); odaRenk = odaBak(vDoku, (a * dh.y - b * dg.y) / det, (b * dg.x - a * dh.x) / det, N, normalize(-vViewPosition), kt, uz) * odaVar * .62; } }
    dk = textureGrad(uDizi, vec3(uv2, kt), dg, dh).rgb; dk = mix(dk, vec3(.42, .41, .39), yan);
    if (kt < 1.5 || kt > 3.5 && kt < 4.5 || kt > 7.5 && kt < 9.5 || kt > 10.5) { float p = dot(texture(uDizi, vec3(vDoku * 7.3, 6.)).rgb, vec3(.333)), l = dot(texture(uDizi, vec3(vDoku * .37 + .13, 6.)).rgb, vec3(.333)); dk *= mix(1., clamp(p * 1.9 + .42, .72, 1.22), (1. - smoothstep(6., 45., uz)) * step(.3, kb.b) * .32) * mix(1., clamp(l * 1.7 + .48, .82, 1.1), .8);
      // Yağmur izi: denizliğin ve kat silmesinin altından aşağı süzülen dikey koyuluk; zemin katta sıçrayan çamur. Yeri dokudan, gücü bölgeden bölgeye değişir
      if (kt < 1.5 || kt > 7.5) { float iz = gur(vec2(vDoku.x * 46., vDoku.y * 1.7)) * .6 + gur(vec2(vDoku.x * 131., vDoku.y * 3.1 + 7.)) * .4, bl = gur(vDoku * vec2(2.7, 3.3) + 11.), uzk = 1. - smoothstep(45., 130., uz), f = fract(vDoku.y * 4.);
        float alt = smoothstep(.0, .24, f) * (1. - smoothstep(.24, .3, f)) + .55 * smoothstep(.72, .98, f), g = smoothstep(.52, .8, iz) * smoothstep(.3, .75, bl) * uzk;
        float duv = step(.3, kb.b); dk *= 1. - duv * (.42 * g * alt + .09 * smoothstep(.4, .9, bl)); dk = mix(dk, dk * vec3(.74, .70, .63), duv * (1. - smoothstep(.03, .24, vDoku.y)) * .55); } } }`;
/** Doku dizisinden "kat" özniteliğine göre okuyan malzeme */
export async function diziMalzeme(kind, extra = {}) {
  const bina = kind === "bina", sira = (ad, n) => Array.from({ length: n }, (_, i) => `/varlik/${ad}_${i}.webp`);
  const renk = await (bina ? buyukKatman(sira("bina_renk", 15), 15, 2048, 2048) : katmanlar(`/varlik/${kind}_renk.webp`, SAY[kind], 1024)), kab = await (bina ? buyukKatman("/varlik/bina_kabartma.webp", 15, 1024, 1024, false) : katmanlar(`/varlik/${kind}_kabartma.webp`, SAY[kind], 512, false)), oda = bina && (await buyukKatman(sira("oda", 14), 14, 2048, 1024, true, THREE.ClampToEdgeWrapping));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...extra });
  m.onBeforeCompile = (s) => {
    s.uniforms.uDizi = { value: renk }; s.uniforms.uKab = { value: kab }; if (oda) s.uniforms.uOda = { value: oda };
    s.vertexShader = "attribute vec2 kat; attribute vec2 doku; varying float vKat, vOda; varying vec2 vDoku; varying vec3 vYer;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vYer = (modelMatrix * vec4(position, 1.)).xyz; vKat = kat.x; vOda = kat.y; vDoku = doku;");
    s.fragmentShader = `precision highp sampler2DArray; uniform sampler2DArray uDizi, uKab${bina ? ", uOda" : ""}; varying float vKat, vOda; varying vec2 vDoku; varying vec3 vYer; ${bina ? ODA : ZEMIN}\n` + s.fragmentShader
      .replace("void main() {", `vec3 egim(vec3 N, vec2 e) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec2 s = dFdx(vDoku), t = dFdy(vDoku); vec3 p = cross(b, N), q = cross(N, a), T = p * s.x + q * t.x, B = p * s.y + q * t.y; float k = max(dot(T, T), dot(B, B)); if (k < 1e-20) return N; k = inversesqrt(k); return normalize(T * e.x * k + B * e.y * k + N * sqrt(max(.05, 1. - dot(e, e)))); }\nvoid main() {`)
      .replace("#include <map_fragment>", `${kind === "bina" ? DERIN + " if (vOda > 89.5) { dk = vec3(.34); kb = vec3(.502, .502, .05); }" /* kat.y 90: renkli giydirme camı (simge.js) */ : "vec3 dk = texture(uDizi, vec3(vDoku, floor(vKat + .5))).rgb, kb = texture(uKab, vec3(vDoku, floor(vKat + .5))).rgb;"} ${kind === "yol" ? "if (vKat > 6.5 && vKat < 7.5) { dk = kumRenk(uDizi, vYer, length(vViewPosition)); kb.b = mix(.35, kb.b, smoothstep(.15, .6, vYer.y)); } else dk = zeminRenk(dk, floor(vKat + .5), vYer);" : ""} float camlik = ${kind === "bina" ? "1. - smoothstep(.12, .3, kb.b)" : "0."}; diffuseColor.rgb *= mix(dk, dk / max(vColor.rgb, vec3(.3)), camlik * step(vOda, 89.5));`) // cam sıva rengine boyanmaz
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = kb.b;").replace("#include <metalnessmap_fragment>", bina ? "float metalnessFactor = camlik * .35 * (1. - odaVar);" : "float metalnessFactor = 0.;").replace("#include <emissivemap_fragment>", bina ? "totalEmissiveRadiance += odaRenk;" : "")
      .replace("#include <normal_fragment_maps>", bina ? "vec2 ek = kb.rg * 2. - 1.004; normal = egim(normal, ek * mix(.3, 1., smoothstep(.3, .65, length(ek))));" : "normal = egim(normal, kb.rg * 2. - 1.004);");
  };
  m.userData.renk = renk; m.userData.kab = kab;
  m.customProgramCacheKey = () => "dizi-" + kind;
  return m;
}
