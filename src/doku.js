// Bina ve yol yüzeyleri: tek doku dizisinde katmanlar, böylece her harita parçası tek çizimde biter
import * as THREE from "three";

const S = 512;
function tuval() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  return c.getContext("2d", { willReadFrequently: true });
}
let tohum = 3;
const r = () => (tohum = (tohum * 1664525 + 1013904223) >>> 0) / 4294967296;
function kir(g, n, koyu) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${koyu ? "0,0,0" : r() < 0.5 ? "0,0,0" : "255,255,255"},${0.02 + r() * 0.05})`;
    const w = 1 + r() * 26;
    g.fillRect(r() * S, r() * S, w, 1 + r() * (koyu ? 60 : 5));
  }
}
function cam(g, x, y, w, h, perde = r()) {
  g.fillStyle = "#e9e6df";
  g.fillRect(x - 4, y - 4, w + 8, h + 8);
  const d = g.createLinearGradient(x, y, x + w, y + h);
  d.addColorStop(0, "#56656f");
  d.addColorStop(1, "#2a343b");
  g.fillStyle = d;
  g.fillRect(x, y, w, h);
  if (perde > 0.45) {
    g.fillStyle = `rgba(226,216,196,${0.35 + perde * 0.3})`;
    g.fillRect(x, y, w * (0.25 + r() * 0.3), h);
  }
  g.fillStyle = "#e9e6df";
  g.fillRect(x + w / 2 - 2, y, 4, h);
  g.fillStyle = "rgba(0,0,0,.35)";
  g.fillRect(x - 4, y - 7, w + 8, 4);
  g.fillStyle = "#cfcac0";
  g.fillRect(x - 8, y + h + 4, w + 16, 5);
}
// 4 göz x 4 kat = 12,8 m x 12,2 m
const cephe = (balkon) => (g) => {
  g.fillStyle = "#e4e1da";
  g.fillRect(0, 0, S, S);
  kir(g, 260, true);
  for (let k = 0; k < 4; k++) {
    const y = k * 128;
    g.fillStyle = "rgba(0,0,0,.13)";
    g.fillRect(0, y + 125, S, 3);
    for (let i = 0; i < 4; i++) {
      const x = i * 128;
      if (balkon && i % 2) {
        cam(g, x + 22, y + 22, 84, 88);
        g.fillStyle = "rgba(0,0,0,.28)";
        g.fillRect(x + 4, y + 14, 120, 30);
        g.fillStyle = "#f1eee7";
        g.fillRect(x + 2, y + 76, 124, 44);
        g.fillStyle = "rgba(0,0,0,.22)";
        for (let q = 0; q < 12; q++) g.fillRect(x + 8 + q * 10, y + 82, 3, 34);
        g.fillStyle = "rgba(0,0,0,.4)";
        g.fillRect(x + 2, y + 120, 124, 6);
      } else {
        cam(g, x + 30, y + 34, 68, 62);
        if (r() < 0.22) { // klima dış ünitesi
          g.fillStyle = "#d8d6d0";
          g.fillRect(x + 100, y + 84, 22, 18);
          g.fillStyle = "#777";
          g.beginPath();
          g.arc(x + 109, y + 93, 7, 0, 7);
          g.fill();
        }
      }
    }
  }
};
const KAT = [
  cephe(false),
  cephe(true),
  (g) => { // sanayi: oluklu sac, üstte pencere şeridi
    g.fillStyle = "#cfd2d2";
    g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 16) { g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(x, 0, 5, S); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x + 6, 0, 4, S); }
    for (let x = 32; x < S; x += 128) cam(g, x, 70, 64, 44, 0);
    kir(g, 200, true);
  },
  (g) => { // zemin kat: dükkân vitrinleri, 12,8 m x 3,4 m bir sıra (dört kez yinelenir)
    const T = ["#9e2f27", "#24506e", "#2f6b46", "#c08a2c", "#45434f", "#7a3a5c", "#d6d0c4", "#325c62"];
    g.fillStyle = "#b9b3a8";
    g.fillRect(0, 0, S, S);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) {
      const x = i * 128, y = k * 128;
      g.fillStyle = T[(k * 3 + i * 5) % 8];
      g.fillRect(x + 4, y + 8, 120, 28);
      g.fillStyle = "rgba(255,255,255,.75)";
      for (let q = 0, a = x + 16; q < 7; q++) { const w = 6 + r() * 8; g.fillRect(a, y + 16, w, 12); a += w + 4; if (a > x + 108) break; }
      const d = g.createLinearGradient(0, y + 40, 0, y + 126);
      d.addColorStop(0, "#39444a");
      d.addColorStop(1, "#6f6553");
      g.fillStyle = d;
      g.fillRect(x + 8, y + 40, 112, 84);
      g.fillStyle = "#ddd8cc";
      g.fillRect(x + 62, y + 40, 3, 84);
      g.fillRect(x + 90, y + 40, 3, 84);
    }
  },
  (g) => { // kesme taş
    g.fillStyle = "#d9d2c1";
    g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < S; x += 64) { const v = 195 + r() * 35; g.fillStyle = `rgb(${v},${v - 6},${v - 20})`; g.fillRect(x + 1, y + 1, 62, 30); }
  },
  null, // kiremit fotoğrafı
  (g) => { // düz çatı
    g.fillStyle = "#8d8b86";
    g.fillRect(0, 0, S, S);
    kir(g, 900);
  },
  (g) => { // kurşun kubbe
    g.fillStyle = "#79868c";
    g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 64) { g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(x, 0, 4, S); }
    kir(g, 200);
  },
];
function asfalt(g, ton = 74) {
  g.fillStyle = `rgb(${ton},${ton + 1},${ton + 3})`;
  g.fillRect(0, 0, S, S);
  const d = g.getImageData(0, 0, S, S);
  for (let i = 0; i < d.data.length; i += 4) { const v = (r() - 0.5) * 26; d.data[i] += v; d.data[i + 1] += v; d.data[i + 2] += v; }
  g.putImageData(d, 0, 0);
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(20,20,24,${0.05 + r() * 0.1})`; g.fillRect(r() * S, r() * S, 40 + r() * 120, 60 + r() * 200); }
}
// Yolda yatay eksen genişlik (0-1), düşey eksen boyunca 12 m
const cizgi = (g, x, w, a = 0, b = S) => { g.fillStyle = "rgba(232,230,220,.82)"; g.fillRect(x - w / 2, a, w, b - a); };
const YOL = [
  (g) => { asfalt(g); cizgi(g, 14, 9); cizgi(g, S - 14, 9); cizgi(g, S / 2, 9, 0, S * 0.45); },
  (g) => { asfalt(g); cizgi(g, 14, 9); cizgi(g, S - 14, 9); cizgi(g, S / 3, 8, 0, S * 0.4); cizgi(g, (S * 2) / 3, 8, 0, S * 0.4); },
  (g) => asfalt(g, 84),
  (g) => { // kilit taşı kaldırım
    g.fillStyle = "#8f8a82";
    g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < S; x += 32) { const v = 146 + r() * 26; g.fillStyle = `rgb(${v},${v - 5},${v - 13})`; g.fillRect(x + 1, y + 1, 30, 14); }
  },
  (g) => { g.fillStyle = "#8a7355"; g.fillRect(0, 0, S, S); kir(g, 1600); },
  (g) => { g.fillStyle = "#4f7a3c"; g.fillRect(0, 0, S, S); kir(g, 2600); }, // saha
];

function dizi(cizimler, foto = {}) {
  const veri = new Uint8Array(S * S * 4 * cizimler.length);
  const t = new THREE.DataArrayTexture(veri, S, S, cizimler.length);
  Object.assign(t, { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, needsUpdate: true });
  const yaz = (g, k) => { veri.set(g.getImageData(0, 0, S, S).data, S * S * 4 * k); t.needsUpdate = true; };
  cizimler.forEach((ciz, k) => { if (!ciz) return; const g = tuval(); g.setTransform(1, 0, 0, -1, 0, S); ciz(g); yaz(g, k); });
  // putImageData dönüşüme uymaz ama asfalt gürültüsünde yön fark etmez
  for (const [k, src] of Object.entries(foto)) new THREE.ImageLoader().load(src, (im) => { const g = tuval(); g.drawImage(im, 0, 0, S, S); yaz(g, +k); });
  return t;
}
/** Doku dizisinden "kat" özniteliğine göre okuyan malzeme */
export function diziMalzeme(kind, extra = {}) {
  const map = kind === "bina" ? dizi(KAT, { 5: "/varlik/kiremit_renk.jpg" }) : dizi(YOL);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, ...extra });
  m.onBeforeCompile = (s) => {
    s.uniforms.uDizi = { value: map };
    s.vertexShader = "attribute float kat; attribute vec2 doku; varying float vKat; varying vec2 vDoku;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vKat = kat; vDoku = doku;");
    s.fragmentShader = "precision highp sampler2DArray; uniform sampler2DArray uDizi; varying float vKat; varying vec2 vDoku;\n" + s.fragmentShader.replace("#include <map_fragment>", "diffuseColor.rgb *= texture(uDizi, vec3(vDoku, floor(vKat + .5))).rgb;");
    if (kind === "bina") s.fragmentShader = s.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n { float k = floor(vKat + .5); vec3 q = diffuseColor.rgb / max(vColor.rgb, .01); if (k < 4. && k != 2. && dot(q, vec3(.333)) < .16) roughnessFactor = .18; }"); // camlar parlar
  };
  m.customProgramCacheKey = () => "dizi-" + kind;
  return m;
}
