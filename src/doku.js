// Bina ve yol yüzeyleri: tek doku dizisinde katmanlar, böylece her harita parçası tek çizimde biter.
// Görselleri arac/yuzey.html üretir: renk (1024) ve kabartma (512; kırmızı-yeşil eğim, mavi pürüz)
import * as THREE from "three";

const SAY = { bina: 12, yol: 10 };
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
// Cephe derinliği: cam, çerçevenin 16 cm gerisinde çizilir; yandan bakınca pervazın içi görünür. Yakında sıvaya ince pütür eklenir
const DERIN = `
  float kt = floor(vKat + .5); vec2 dg = dFdx(vDoku), dh = dFdy(vDoku), uv2 = vDoku; vec3 kb = texture(uKab, vec3(vDoku, kt)).rgb, dk; float yan = 0.;
  { float uz = length(vViewPosition); bool pen = kt < 1.5 || kt > 7.5 && kt < 9.5 || kt > 10.5;
    if (pen && uz < 90. && kb.b < .3) {
      vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), N = normalize(cross(a, b)), V = normalize(-vViewPosition); float det = dg.x * dh.y - dg.y * dh.x;
      if (abs(det) > 1e-12) { vec3 U = (a * dh.y - b * dg.y) / det, W = (b * dg.x - a * dh.x) / det; float c = max(abs(dot(V, N)), .22);
        vec2 kay = vec2(dot(V, U) / dot(U, U), dot(V, W) / dot(W, W)) / c * .16 * (1. - smoothstep(50., 90., uz));
        vec3 k2 = textureGrad(uKab, vec3(vDoku + kay, kt), dg, dh).rgb; yan = smoothstep(.2, .45, k2.b); uv2 += kay; kb = mix(k2, vec3(.5, .5, .85), yan); } }
    dk = textureGrad(uDizi, vec3(uv2, kt), dg, dh).rgb; dk = mix(dk, vec3(.42, .41, .39), yan);
    if (kt < 1.5 || kt > 3.5 && kt < 4.5 || kt > 7.5 && kt < 9.5 || kt > 10.5) { float p = dot(texture(uDizi, vec3(vDoku * 7.3, 6.)).rgb, vec3(.333)), l = dot(texture(uDizi, vec3(vDoku * .37 + .13, 6.)).rgb, vec3(.333)); dk *= mix(1., clamp(p * 1.9 + .42, .72, 1.22), (1. - smoothstep(6., 45., uz)) * step(.3, kb.b) * .75) * mix(1., clamp(l * 1.7 + .48, .82, 1.1), .8); } }`;
/** Doku dizisinden "kat" özniteliğine göre okuyan malzeme */
export async function diziMalzeme(kind, extra = {}) {
  const [renk, kab] = await Promise.all([katmanlar(`/varlik/${kind}_renk.webp`, SAY[kind], 1024), katmanlar(`/varlik/${kind}_kabartma.webp`, SAY[kind], 512, false)]);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...extra });
  m.onBeforeCompile = (s) => {
    s.uniforms.uDizi = { value: renk }; s.uniforms.uKab = { value: kab };
    s.vertexShader = "attribute float kat; attribute vec2 doku; varying float vKat; varying vec2 vDoku;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vKat = kat; vDoku = doku;");
    s.fragmentShader = `precision highp sampler2DArray; uniform sampler2DArray uDizi, uKab; varying float vKat; varying vec2 vDoku;\n` + s.fragmentShader
      .replace("void main() {", `vec3 egim(vec3 N, vec2 e) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec2 s = dFdx(vDoku), t = dFdy(vDoku); vec3 p = cross(b, N), q = cross(N, a), T = p * s.x + q * t.x, B = p * s.y + q * t.y; float k = max(dot(T, T), dot(B, B)); if (k < 1e-20) return N; k = inversesqrt(k); return normalize(T * e.x * k + B * e.y * k + N * sqrt(max(.05, 1. - dot(e, e)))); }\nvoid main() {`)
      .replace("#include <map_fragment>", `${kind === "bina" ? DERIN : "vec3 dk = texture(uDizi, vec3(vDoku, floor(vKat + .5))).rgb, kb = texture(uKab, vec3(vDoku, floor(vKat + .5))).rgb;"} ${kind === "yol" ? "if (vKat > 6.5 && vKat < 7.5) dk = mix(dk, vec3(dot(dk, vec3(.333))), .55) * vec3(1.62, 1.56, 1.42);" : ""} float camlik = ${kind === "bina" ? "1. - smoothstep(.12, .3, kb.b)" : "0."}; diffuseColor.rgb *= mix(dk, dk / max(vColor.rgb, vec3(.3)), camlik);`) // cam sıva rengine boyanmaz
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = kb.b;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = camlik * .35;")
      .replace("#include <normal_fragment_maps>", "normal = egim(normal, kb.rg * 2. - 1.004);");
  };
  m.userData.renk = renk;
  m.customProgramCacheKey = () => "dizi-" + kind;
  return m;
}
