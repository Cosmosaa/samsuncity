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
/** Doku dizisinden "kat" özniteliğine göre okuyan malzeme */
export async function diziMalzeme(kind, extra = {}) {
  const [renk, kab] = await Promise.all([katmanlar(`/varlik/${kind}_renk.webp`, SAY[kind], 1024), katmanlar(`/varlik/${kind}_kabartma.webp`, SAY[kind], 512, false)]);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...extra });
  m.onBeforeCompile = (s) => {
    s.uniforms.uDizi = { value: renk }; s.uniforms.uKab = { value: kab };
    s.vertexShader = "attribute float kat; attribute vec2 doku; varying float vKat; varying vec2 vDoku;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vKat = kat; vDoku = doku;");
    s.fragmentShader = `precision highp sampler2DArray; uniform sampler2DArray uDizi, uKab; varying float vKat; varying vec2 vDoku;\n` + s.fragmentShader
      .replace("void main() {", `vec3 egim(vec3 N, vec2 e) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec2 s = dFdx(vDoku), t = dFdy(vDoku); vec3 p = cross(b, N), q = cross(N, a), T = p * s.x + q * t.x, B = p * s.y + q * t.y; float k = max(dot(T, T), dot(B, B)); if (k < 1e-20) return N; k = inversesqrt(k); return normalize(T * e.x * k + B * e.y * k + N * sqrt(max(.05, 1. - dot(e, e)))); }\nvoid main() {`)
      .replace("#include <map_fragment>", `vec3 dk = texture(uDizi, vec3(vDoku, floor(vKat + .5))).rgb, kb = texture(uKab, vec3(vDoku, floor(vKat + .5))).rgb; ${kind === "yol" ? "if (vKat > 6.5 && vKat < 7.5) dk = mix(dk, vec3(dot(dk, vec3(.333))), .55) * vec3(1.62, 1.56, 1.42);" : ""} float camlik = ${kind === "bina" ? "1. - smoothstep(.12, .3, kb.b)" : "0."}; diffuseColor.rgb *= mix(dk, dk / max(vColor.rgb, vec3(.3)), camlik);`) // cam sıva rengine boyanmaz
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = kb.b;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = camlik * .35;")
      .replace("#include <normal_fragment_maps>", "normal = egim(normal, kb.rg * 2. - 1.004);");
  };
  m.userData.renk = renk;
  m.customProgramCacheKey = () => "dizi-" + kind;
  return m;
}
