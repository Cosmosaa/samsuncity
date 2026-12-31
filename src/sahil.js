// Donatı ve tramvay: lamba, tel direği, bank, şemsiye, palmiye, durak, mekân tabelaları ve OSM hattında giden tramvaylar
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { tabelaRenk, logoYukle, logoCiz, logoVar, markaRenk, tabelaMetin } from "./isyeri.js";
import { palmiyeKur, citKur } from "./palmiye.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
/** Hazır model: her malzeme için tek geometri, düğüm yerleri işlenmiş; ortalanır, tabanı (ya da sırtı) sıfıra oturur */
async function model(ad, sirt) {
  const g = await new GLTFLoader().loadAsync(`/varlik/${ad}.glb`), m = new Map(), k = new THREE.Box3(); g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => { if (!o.isMesh) return; const q = o.geometry.clone().applyMatrix4(o.matrixWorld); if (sirt) q.rotateY(Math.PI); for (const a of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(a)) q.deleteAttribute(a); (m.get(o.material) || m.set(o.material, []).get(o.material)).push(q); });
  const l = [...m].map(([mat, q]) => ({ mat, geo: q.length > 1 ? mergeGeometries(q) : q[0] })); for (const q of l) { q.geo.computeBoundingBox(); k.union(q.geo.boundingBox); }
  for (const q of l) q.geo.translate(-(k.min.x + k.max.x) / 2, sirt ? -(k.min.y + k.max.y) / 2 : -k.min.y, sirt ? -k.min.z : -(k.min.z + k.max.z) / 2); return l;
}

const R = (g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute("uv");
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
  const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
};
const kutu = (w, h, d) => new THREE.BoxGeometry(w, h, d), sil = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s);

// +Z yönü yola ya da raya bakar (yön 0 = +Z)
const lamba = () => mergeGeometries([R(sil(0.06, 0.1, 7.6), "#4b5157", 0, 3.8), R(sil(0.16, 0.2, 0.5), "#3d4247", 0, 0.25), R(sil(0.035, 0.045, 1.9, 6), "#4b5157", 0, 7.75, 0.85, 1.35), R(kutu(0.3, 0.1, 0.72), "#33383c", 0, 7.98, 1.95), R(kutu(0.22, 0.03, 0.55), "#fff3d2", 0, 7.92, 1.95)]);
const direk = () => mergeGeometries([R(kutu(0.2, 7, 0.2), "#7e878d", 0, 3.5), R(sil(0.03, 0.03, 2.5, 6), "#7e878d", 0, 6.1, 1.2, Math.PI / 2), R(sil(0.02, 0.02, 2.4, 6), "#7e878d", 0, 6.55, 1.15, 1.2), R(kutu(36, 0.025, 0.025), "#23282b", 0, 5.75, 2.1), R(kutu(36, 0.02, 0.02), "#23282b", 0, 6.5, 2.1)]);
const bank = () => { const l = []; for (let i = 0; i < 4; i++) l.push(R(kutu(1.8, 0.04, 0.1), "#8a5a34", 0, 0.45, -0.16 + i * 0.125)); for (let i = 0; i < 3; i++) l.push(R(kutu(1.8, 0.1, 0.035), "#8a5a34", 0, 0.6 + i * 0.13, -0.24 - i * 0.03)); for (const x of [-0.75, 0.75]) l.push(R(kutu(0.06, 0.45, 0.45), "#2c2f31", x, 0.22), R(kutu(0.06, 0.5, 0.05), "#2c2f31", x, 0.68, -0.28)); return mergeGeometries(l); };
const semsiye = () => { const l = [R(sil(0.03, 0.03, 2.3, 6), "#d9d4c8", 0, 1.15)]; for (let i = 0; i < 8; i++) { const g = new THREE.BufferGeometry(), a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, q = 1.35; g.setAttribute("position", new THREE.Float32BufferAttribute([0, 2.45, 0, Math.sin(a) * q, 1.98, Math.cos(a) * q, Math.sin(b) * q, 1.98, Math.cos(b) * q], 3)); g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute(6, 2)); l.push(R(g, i % 2 ? "#f6f2ea" : "#ffffff")); } for (const x of [-0.95, 0.95]) l.push(R(kutu(0.62, 0.05, 1.25), "#d2cfc6", x, 0.32, 0.35), R(kutu(0.62, 0.05, 0.72), "#d2cfc6", x, 0.5, -0.55, 0.6), R(kutu(0.5, 0.28, 0.05), "#c9c6bd", x, 0.15, 0.8), R(kutu(0.5, 0.28, 0.05), "#c9c6bd", x, 0.15, -0.2)); return mergeGeometries(l); };
const otobus = () => { const l = [R(kutu(3.6, 0.08, 1.5), "#3a4146", 0, 2.45), R(kutu(3.4, 1.9, 0.03), "#9db4bd", 0, 1.25, -0.68), R(kutu(0.03, 1.9, 1.2), "#9db4bd", -1.7, 1.25, -0.05), R(kutu(0.1, 1.95, 1.25), "#c9443a", 1.7, 1.25, -0.05), R(kutu(2.4, 0.06, 0.38), "#7a5233", -0.3, 0.5, -0.4)]; for (const x of [-1.7, 1.7]) for (const z of [-0.68, 0.6]) l.push(R(kutu(0.07, 2.42, 0.07), "#3a4146", x, 1.21, z)); l.push(R(sil(0.03, 0.03, 2.6, 6), "#7e878d", 2.4, 1.3, 0.4), R(kutu(0.5, 0.5, 0.04), "#1f5fa8", 2.4, 2.5, 0.4)); return mergeGeometries(l); };
const cop = () => mergeGeometries([R(sil(0.22, 0.18, 0.62, 10), "#2f5a3c", 0, 0.55), R(sil(0.24, 0.24, 0.05, 10), "#23432d", 0, 0.88), R(sil(0.03, 0.03, 0.5, 6), "#333", 0, 0.2)]);
const isik = () => mergeGeometries([R(sil(0.06, 0.08, 3.4), "#3b4146", 0, 1.7), R(kutu(0.32, 0.95, 0.24), "#16191b", 0, 3.5), R(sil(0.1, 0.1, 0.05, 12), "#3a0d0b", 0, 3.8, 0.14, Math.PI / 2), R(sil(0.1, 0.1, 0.05, 12), "#3d2f08", 0, 3.5, 0.14, Math.PI / 2), R(sil(0.1, 0.1, 0.05, 12), "#37e06a", 0, 3.2, 0.14, Math.PI / 2)]);
// Sahildeki çift kollu, kavisli lamba ve bulvar refüjündeki düz kollu lamba (Atakum fotoğraflarından)
const kol = (yay) => { const l = []; for (const s of [1, -1]) { const p = yay ? [[0, 6.6], [0.45, 7.5], [1.15, 8.1], [2, 8.3]] : [[0, 8.6], [1, 8.85], [2, 9.05]]; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); l.push(R(sil(0.035, 0.045, L + 0.03, 6), "#8d9396", 0, (a[1] + b[1]) / 2, (s * (a[0] + b[0])) / 2, s * Math.atan2(b[0] - a[0], b[1] - a[1]))); } const u = p.at(-1); l.push(R(kutu(0.26, 0.11, 0.7), "#6c7275", 0, u[1], s * (u[0] + 0.25)), R(kutu(0.2, 0.03, 0.52), "#fff3d2", 0, u[1] - 0.07, s * (u[0] + 0.27))); } return l; };
const ciftLamba = (yay) => mergeGeometries([R(sil(0.06, 0.11, yay ? 6.7 : 8.7), "#8d9396", 0, yay ? 3.35 : 4.35), R(sil(0.15, 0.19, 0.4), "#7a8083", 0, 0.2), ...kol(yay)]);
const kova = () => { const l = [R(sil(0.2, 0.17, 0.6, 10), "#3a2a20", 0, 0.42)]; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; l.push(R(kutu(0.09, 0.72, 0.025), "#6e4029", Math.sin(a) * 0.23, 0.44, Math.cos(a) * 0.23, 0, a)); } return mergeGeometries(l); };
// Kaldırım masası: yuvarlak masa ve dört sandalye. Tente: duvardan 1,5 m çıkan eğik kumaş, beyaz yüzü boyanır
const tente = () => { const l = [R(kutu(3.6, 0.03, 1.55), "#ffffff", 0, 1.98, 0.75, 0.27), R(kutu(3.6, 0.2, 0.02), "#ffffff", 0, 1.68, 1.49), R(kutu(3.6, 0.05, 0.05), "#3a3f42", 0, 2.19, 0.03)]; for (const x of [-1.7, 1.7]) l.push(R(kutu(0.03, 0.03, 1.4), "#3a3f42", x, 1.84, 0.72, 0.1)); return mergeGeometries(l); };
// Balkon: eni 1 birim (örnekte büyür), +Z dışarı. Beyaz yüzler bina rengine boyanır
// k: 0 yarım parapet üstünde demir, 1 açık cam, 2 boydan demir parmaklık, 3 dolu parapet ve saksı, 4 füme cam
const balkonG = (k) => {
  // 5: cam balkon; korkuluğun üstünü tavana kadar kapatan camlar, beyaz alüminyum doğrama (Panoramax, Eylül 2025 sokak fotoğrafları)
  if (k === 5) { const F = "#dfe1e0", l = [R(kutu(0.985, 1.66, 0.012), "#7f9aa3", 0, 1.87, 0.985)]; for (const s of [-1, 1]) l.push(R(kutu(0.005, 1.66, 0.96), "#7f9aa3", s * 0.493, 1.87, 0.5), R(kutu(0.013, 0.07, 1), F, s * 0.492, 2.74, 0.5)); for (const x of [-0.488, -0.244, 0, 0.244, 0.488]) l.push(R(kutu(0.011, 1.72, 0.035), F, x, 1.88, 0.99)); l.push(R(kutu(1, 0.09, 0.06), F, 0, 2.75, 0.985), R(kutu(1, 0.05, 0.055), F, 0, 1.05, 0.985), R(kutu(1, 0.1, 1.04), "#b9b6ae", 0, 2.85, 0.505)); return mergeGeometries(l); }
  const B = "#ffffff", BET = "#b9b6ae", D = "#2f3336", CM = "#7f9aa3", AL = "#a4abaf", l = [R(kutu(1, 0.13, 1.06), k === 1 || k === 4 ? B : BET, 0, -0.025, 0.505), R(kutu(1.004, 0.05, 0.05), "#8d8a83", 0, -0.1, 1.0)], yanlar = (h0, h1, w, c) => { for (const s of [-1, 1]) l.push(R(kutu(w, h1 - h0, 0.98), c, s * (0.5 - w / 2), (h0 + h1) / 2, 0.5)); };
  if (k === 1 || k === 4) { const c = k === 1 ? CM : "#2b3236"; l.push(R(kutu(0.985, 0.84, 0.014), c, 0, 0.53, 1.0)); yanlar(0.11, 0.95, 0.006, c); for (const x of [-0.488, -0.17, 0.17, 0.488]) l.push(R(kutu(0.012, 0.98, 0.045), AL, x, 0.53, 1.0)); l.push(R(kutu(1, 0.045, 0.06), AL, 0, 1.0, 1.0)); for (const s of [-1, 1]) l.push(R(kutu(0.014, 0.045, 1), AL, s * 0.492, 1.0, 0.5)); }
  else if (k === 2) { for (const h of [0.12, 0.98]) { l.push(R(kutu(1, h > 0.5 ? 0.045 : 0.03, 0.045), D, 0, h, 1.0)); for (const s of [-1, 1]) l.push(R(kutu(0.014, h > 0.5 ? 0.045 : 0.03, 1), D, s * 0.492, h, 0.5)); } for (let i = 0; i <= 26; i++) l.push(R(kutu(i % 13 ? 0.0048 : 0.012, 0.94, i % 13 ? 0.016 : 0.04), D, -0.49 + i * 0.0377, 0.53, 1.0)); for (let i = 1; i < 8; i++) for (const s of [-1, 1]) l.push(R(kutu(0.0048, 0.86, 0.016), D, s * 0.492, 0.55, i * 0.125)); }
  else { const h = k ? 0.94 : 0.5; l.push(R(kutu(1, h, 0.1), B, 0, h / 2 + 0.04, 0.97)); yanlar(0.04, h + 0.04, 0.032, B); l.push(R(kutu(1.012, 0.045, 0.15), BET, 0, h + 0.06, 0.97)); for (const s of [-1, 1]) l.push(R(kutu(0.044, 0.045, 1), BET, s * 0.484, h + 0.06, 0.5));
    if (!k) { l.push(R(kutu(1, 0.04, 0.05), D, 0, 1.0, 0.97), R(kutu(1, 0.02, 0.025), D, 0, 0.8, 0.97)); for (let i = 0; i <= 8; i++) l.push(R(kutu(0.008, 0.44, 0.025), D, -0.488 + i * 0.122, 0.78, 0.97)); for (const s of [-1, 1]) l.push(R(kutu(0.012, 0.04, 0.96), D, s * 0.488, 1.0, 0.5), R(kutu(0.008, 0.44, 0.025), D, s * 0.488, 0.78, 0.5)); }
    else for (const [x, c] of [[-0.3, "#5d7a3c"], [-0.18, "#6f8a44"], [0.31, "#54713a"]]) l.push(R(sil(0.034, 0.026, 0.17, 7), "#96502f", x, 1.11, 0.97), R(new THREE.IcosahedronGeometry(0.05, 0).scale(1, 3.2, 3), c, x, 1.3, 0.97)); }
  return mergeGeometries(l); };
// Klima dış ünitesi: arkası duvarda (z 0), konsol, fan ızgarası, boru
const klimaG = () => { const G = "#e4e3dd", K = "#24272a", l = [R(kutu(0.8, 0.54, 0.28), G, 0, 0, 0.22), R(sil(0.215, 0.215, 0.012, 22), K, -0.13, 0, 0.362, Math.PI / 2), R(new THREE.TorusGeometry(0.222, 0.012, 5, 22), G, -0.13, 0, 0.368), R(sil(0.06, 0.06, 0.02, 12), "#c4c3bd", -0.13, 0, 0.37, Math.PI / 2)]; for (const r of [0.1, 0.145, 0.188]) l.push(R(new THREE.TorusGeometry(r, 0.0035, 4, 20), "#b9b8b2", -0.13, 0, 0.372)); for (let i = 0; i < 4; i++) l.push(R(kutu(0.43, 0.007, 0.005), "#b9b8b2", -0.13, 0, 0.372, 0, 0, (i * Math.PI) / 4)); for (let i = 0; i < 9; i++) l.push(R(kutu(0.2, 0.008, 0.006), "#a9a8a2", 0.26, -0.18 + i * 0.045, 0.362)); for (const x of [-0.28, 0.28]) l.push(R(kutu(0.035, 0.035, 0.42), "#8b8d8e", x, -0.29, 0.21), R(kutu(0.035, 0.3, 0.03), "#8b8d8e", x, -0.4, 0.015)); l.push(R(kutu(0.05, 0.9, 0.045), "#eceae4", 0.45, 0.32, 0.03), R(kutu(0.1, 0.05, 0.16), "#eceae4", 0.42, -0.12, 0.08)); return mergeGeometries(l); };
const durak = () => { const l = [R(kutu(16, 0.28, 3), "#a5a29b", 0, 0.14, -0.6), R(kutu(16, 0.02, 0.35), "#e2b93b", 0, 0.29, 0.62), R(kutu(9, 0.12, 2.3), "#e8eaeb", 0, 2.85, -0.9)]; for (const x of [-4, 0, 4]) l.push(R(kutu(0.12, 2.6, 0.12), "#4d565c", x, 1.55, -1.7)); l.push(R(kutu(8.2, 1.9, 0.04), "#8fa9b3", 0, 1.6, -1.72), R(kutu(3, 0.07, 0.42), "#6b4a30", -1.9, 0.75, -1.35), R(kutu(3, 0.07, 0.42), "#6b4a30", 1.9, 0.75, -1.35), R(kutu(1.1, 1.8, 0.1), "#1c4f86", 6, 1.9, -1.2)); return mergeGeometries(l); };

// ---- Tramvay gövdesi: 5 bölüm, uçlarda eğimli burun (gerçek aracın birebir kopyası değil) ----
const W = 2.65, BOY = 6.4;
function govde(uc) {
  const s = new THREE.Shape(), L = BOY / 2;
  if (uc) { s.moveTo(-L, 0.35); s.lineTo(L - 0.1, 0.35); s.lineTo(L, 0.75); s.lineTo(L - 0.25, 1.5); s.lineTo(L - 1.15, 3.05); s.lineTo(L - 1.6, 3.35); s.lineTo(-L, 3.35); } else { s.moveTo(-L, 0.35); s.lineTo(L, 0.35); s.lineTo(L, 3.35); s.lineTo(-L, 3.35); }
  const g = new THREE.ExtrudeGeometry(s, { depth: W - 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 2 }); g.translate(0, 0, -(W - 0.2) / 2); g.rotateY(-Math.PI / 2);
  const l = [R(g, "#eceeee")], CAM = "#141b20", y = W / 2 + 0.012;
  for (const x of [-y, y]) { l.push(R(kutu(0.02, 1.15, BOY - (uc ? 2 : 0.35)), CAM, x, 2, uc ? -0.75 : 0), R(kutu(0.022, 0.34, BOY - 0.2), "#c22a2a", x, 0.72, uc ? -0.2 : 0)); for (const z of uc ? [-1.6] : [-1.4, 1.4]) { l.push(R(kutu(0.03, 2.2, 1.35), "#c9cdce", x, 1.6, z), R(kutu(0.035, 1.8, 0.58), CAM, x, 1.7, z - 0.32), R(kutu(0.035, 1.8, 0.58), CAM, x, 1.7, z + 0.32)); } }
  if (uc) l.push(R(kutu(W - 0.35, 1.72, 0.03), CAM, 0, 2.35, L - 0.575, -0.526), R(kutu(1.5, 0.24, 0.04), "#ffb03a", 0, 3.06, L - 0.985, -0.526), R(kutu(0.42, 0.16, 0.05), "#fffbe8", -0.85, 1.05, L + 0.02), R(kutu(0.42, 0.16, 0.05), "#fffbe8", 0.85, 1.05, L + 0.02));
  else l.push(R(kutu(1.6, 0.3, 3), "#a9afb2", 0, 3.55), R(kutu(0.05, 0.05, 2.2), "#3a4044", 0, 4.6, 0, 0.9), R(kutu(1.5, 0.05, 0.12), "#3a4044", 0, 5.65, 0.7));
  for (const z of [-1.5, 1.5]) l.push(R(kutu(W - 0.5, 0.5, 1.5), "#24282b", 0, 0.28, z));
  l.push(R(kutu(W - 0.35, 2.7, 0.5), "#2b3033", 0, 1.8, -L - 0.12)); // körük
  return mergeGeometries(l);
}

export async function sahilKur(scene, sehir) {
  const boya = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), cift = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), arac = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.1 });
  // Şemsiye rengi yalnız beyaz kumaşa uygulanır, şezlong ve sap kendi renginde kalır
  const kumas = cift.clone(); kumas.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <color_vertex>", "vColor = color;\n#ifdef USE_INSTANCING_COLOR\n if (color.r > .85) vColor *= instanceColor;\n#endif").replace("#include <begin_vertex>", "#include <begin_vertex>\n vCam = max(step(distance(color, vec3(.2122, .3231, .3663)), .02), step(distance(color, vec3(.0242, .0319, .0369)), .004)); vYer = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;").replace("void main() {", "varying float vCam; varying vec3 vYer;\nvoid main() {");
    // Balkon camı gökyüzünü yansıtır; sıvalı yüzde hafif kir ve pütür vardır
    s.fragmentShader = s.fragmentShader.replace("void main() {", "varying float vCam; varying vec3 vYer; float hs(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); } float gr(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hs(i), hs(i + vec3(1, 0, 0)), f.x), mix(hs(i + vec3(0, 1, 0)), hs(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hs(i + vec3(0, 0, 1)), hs(i + vec3(1, 0, 1)), f.x), mix(hs(i + vec3(0, 1, 1)), hs(i + vec3(1, 1, 1)), f.x), f.y), f.z); }\nvoid main() {")
      .replace("#include <color_fragment>", "#include <color_fragment>\n float yk = 1. - smoothstep(8., 40., length(vViewPosition)); diffuseColor.rgb *= vCam > .5 ? vec3(.55) : vec3(.86 + .16 * gr(vYer * vec3(1.1, .5, 1.1)) + (gr(vYer * 38.) - .5) * .1 * yk);").replace("#include <roughnessmap_fragment>", "float roughnessFactor = vCam > .5 ? .07 : roughness;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vCam > .5 ? .55 : 0.;")
      .replace("#include <emissivemap_fragment>", "if (vCam > .5) { vec3 bk = normalize(vViewPosition), yn = reflect(-bk, normal); float yuk = dot(yn, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)), fr = .13 + .6 * pow(1. - abs(dot(bk, normal)), 3.); float dal = gr(vYer * vec3(.9, .35, .9)); totalEmissiveRadiance += mix(vec3(.34, .33, .31) * (.55 + .5 * dal), vec3(.50, .64, .80), smoothstep(-.08, .3, yuk + (dal - .5) * .25)) * fr; }"); };
  // [geometri, malzeme, en çok, görünme uzaklığı, zemin payı]
  const [mMasa] = await Promise.all([model("masa"), logoYukle()]);
  const cokla = (l, n) => { const im = l.map((q) => { const m = new THREE.InstancedMesh(q.geo, q.mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; }); for (const m of im.slice(1)) m.instanceMatrix = im[0].instanceMatrix; return im; };
  const KLIMA = cokla([{ geo: klimaG(), mat: boya }], 220);
  // Renk belleği baştan açılır: sonradan, gölgesiz bir karede açılırsa three.js onu karta bağlamıyor ve boyalı yüzler siyah kalıyor
  const renkAc = (m) => m.setColorAt(0, new THREE.Color(1, 1, 1));
  const PALM = palmiyeKur(), demir = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 });
  const TUR = [[lamba(), boya, 420, 280], [direk(), boya, 160, 300], [bank(), boya, 160, 130], [semsiye(), kumas, 500, 260], [PALM.uzak, 0, 260, 520, PALM.yakin, 60], [durak(), boya, 12, 420], [otobus(), boya, 20, 300], [cop(), boya, 60, 120], [isik(), boya, 40, 260], [ciftLamba(true), boya, 60, 420], [ciftLamba(false), boya, 60, 420], [kova(), boya, 30, 110], [mMasa, 0, 24, 50], [tente(), kumas, 120, 240], [[{ geo: citKur(true), mat: demir }], 0, 420, 260, [{ geo: citKur(false), mat: demir }], 55]].map(([g, m, n, uz, yakin, ys]) => {
    if (Array.isArray(g)) { const l = cokla(g, n); if (yakin) for (const m of l) m.castShadow = uz > 300; return { im: l[0], kardes: l.slice(1), n, uz, yk: yakin && cokla(yakin, 90), ys }; }
    const im = new THREE.InstancedMesh(g, m, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; if (m === kumas) renkAc(im); scene.add(im); return { im, n, uz };
  });
  const BAL = [0, 1, 2, 3, 4, 5].map((k) => { const m = new THREE.InstancedMesh(balkonG(k), kumas, 1300); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; renkAc(m); scene.add(m); return m; }), BR = new THREE.Color();
  const TEN = ["#8c1f2b", "#23443a", "#f1e9d8", "#2b3a55", "#3a3a3c", "#b4552d"].map((c) => new THREE.Color(c)), SEM = ["#e24b3b", "#2f7fc1", "#f0b429", "#ffffff", "#2f9a78"].map((c) => new THREE.Color(c));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), B1 = new THREE.Vector3(1, 1, 1), T = sehir.M.T;
  // Tente dükkânın kendi renginde; markası bilinmeyende temsilî
  const tenteRenk = (t, d, i) => { const k = (t.tente ||= new Map()); if (!k.has(i)) { const s = t.veri.s?.find((q) => Math.hypot(q[0] - d[i + 1], q[1] - d[i + 2]) < 0.5), c = s && markaRenk(sehir.M.adlar[s[5]]); k.set(i, c ? new THREE.Color(c) : null); } return k.get(i); };
  let sx = 1e9, sz = 1e9, sn = -1, tahmini = false;
  function donat(x, z) {
    let n = 0; for (const t of sehir.parca.values()) if (t.veri) n++;
    if (Math.hypot(x - sx, z - sz) < 35 && n === sn) return;
    sx = x; sz = z; sn = n;
    { const l = BAL.map(() => []), U2 = 135; for (const t of sehir.parca.values()) { const d = t.balkon; if (!d || x < t.i * T - U2 || x > t.i * T + T + U2 || z < t.j * T - U2 || z > t.j * T + T + U2) continue; for (let i = 0; i < d.length; i += 7) { const X = d[i] + t.i * T, Z = d[i + 2] + t.j * T, u = Math.hypot(X - x, Z - z); if (u < U2) l[d[i + 5]].push([u, X, d[i + 1], Z, d[i + 3], d[i + 4], d[i + 6]]); } }
      BAL.forEach((m, k) => { const q = l[k]; if (q.length > 1300) q.sort((a, b) => a[0] - b[0]); m.count = Math.min(1300, q.length); m.visible = m.count > 0; for (let i = 0; i < m.count; i++) { const [, X, Y, Z, yon, en, c] = q[i]; m.setMatrixAt(i, M.compose(V.set(X, Y, Z), Q.setFromAxisAngle(U, yon), B1.set(en, 1, 1))); m.setColorAt(i, BR.setRGB(...c)); } B1.setScalar(1); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); }
    { const l = []; for (const t of sehir.parca.values()) { const d = t.klima; if (!d || x < t.i * T - 75 || x > t.i * T + T + 75 || z < t.j * T - 75 || z > t.j * T + T + 75) continue; for (let i = 0; i < d.length; i += 4) { const X = d[i] + t.i * T, Z = d[i + 2] + t.j * T, u = Math.hypot(X - x, Z - z); if (u < 75) l.push([u, X, d[i + 1], Z, d[i + 3]]); } }
      if (l.length > 220) l.sort((a, b) => a[0] - b[0]); const n = Math.min(220, l.length); for (let i = 0; i < n; i++) KLIMA[0].setMatrixAt(i, M.compose(V.set(l[i][1], l[i][2], l[i][3]), Q.setFromAxisAngle(U, l[i][4]), B1)); for (const m of KLIMA) (m.count = n), (m.visible = n > 0); KLIMA[0].instanceMatrix.needsUpdate = true; }
    const l = TUR.map(() => []);
    for (const t of sehir.parca.values()) { for (const d of [t.veri?.n, tahmini && t.veri?.m]) if (d) for (let i = 0; i < d.length; i += 4) { const X = d[i + 1] + t.i * T, Z = d[i + 2] + t.j * T, u = Math.hypot(X - x, Z - z); if (u < TUR[d[i]].uz) l[d[i]].push(d[i] === 13 ? [u, X, Z, d[i + 3], tenteRenk(t, d, i)] : [u, X, Z, d[i + 3]]); } }
    TUR.forEach((t, k) => {
      const q = l[k]; let yn = 0; if (t.yk || q.length > t.n) q.sort((a, b) => a[0] - b[0]);
      if (t.yk) { while (yn < q.length && yn < 90 && q[yn][0] < t.ys) yn++; for (const m of t.yk) (m.count = yn), (m.visible = yn > 0); }
      const yer = (i) => { const [, X, Z, yon] = q[i], b = k === 4 ? 0.58 + (Math.abs(X * 7.3 + Z * 3.1) % 1) * 0.5 : 1; return M.compose(V.set(X, sehir.yer(X, Z) + 0.2, Z), Q.setFromAxisAngle(U, yon), B1.setScalar(b)); };
      if (t.yk) { for (let i = 0; i < yn; i++) t.yk[0].setMatrixAt(i, yer(i)); t.yk[0].instanceMatrix.needsUpdate = true; q.splice(0, yn); }
      t.im.count = Math.min(q.length, t.n); t.im.visible = t.im.count > 0;
      for (let i = 0; i < t.im.count; i++) { const [, X, Z, yon] = q[i], b = 1; t.im.setMatrixAt(i, t.yk ? yer(i) : M.compose(V.set(X, sehir.yer(X, Z) + (k === 3 || k === 5 || k === 12 ? 0.05 : k === 2 || k === 9 || k === 11 ? 0.08 : 0.2), Z), Q.setFromAxisAngle(U, yon), B1.setScalar(b))); if (k === 3) t.im.setColorAt(i, SEM[Math.abs(Math.round(X / 25 + Z / 25)) % 5]); if (k === 13) t.im.setColorAt(i, q[i][4] || TEN[Math.abs(Math.round(X * 3 + Z * 7)) % 6]); }
      B1.setScalar(1); for (const q of t.kardes || []) (q.count = t.im.count), (q.visible = t.im.visible); t.im.instanceMatrix.needsUpdate = true; if (t.im.instanceColor) t.im.instanceColor.needsUpdate = true;
    });
  }

  // ---- Sahildeki harf yazısı: taş kaide üstünde beyaz kenarlı kırmızı harfler (kulüp ve belediye armaları konmadı) ----
  for (const y of sehir.M.yazi || []) {
    const g = new THREE.Group(), n = y.metin.length, c = document.createElement("canvas"); c.width = 1024; c.height = 176; const k = c.getContext("2d"); k.font = '900 158px "Arial Black",Impact,Arial'; k.letterSpacing = "9px"; k.textAlign = "center"; k.textBaseline = "middle"; k.lineJoin = "round"; const cek = (d) => { k.clearRect(0, 0, 1024, 176); k.save(); k.translate(512, 92); k.scale(Math.min(1, 980 / k.measureText(y.metin).width), 1); k.lineWidth = 13; k.strokeStyle = "#f4f4f2"; k.strokeText(y.metin, 0, 0); k.fillStyle = d ? "#b3122a" : "#f4f4f2"; k.fillText(y.metin, 0, 0); k.restore(); const t = new THREE.CanvasTexture((() => { const q = document.createElement("canvas"); q.width = 1024; q.height = 176; q.getContext("2d").drawImage(c, 0, 0); return q; })()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const on = new THREE.MeshStandardMaterial({ map: cek(1), alphaTest: 0.5, roughness: 0.4 }), ic = new THREE.MeshStandardMaterial({ map: cek(0), alphaTest: 0.5, roughness: 0.5, side: THREE.DoubleSide }), en = n * 1.02, pl = new THREE.PlaneGeometry(en, 1.62);
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(pl, i === 8 ? on : ic); m.position.set(0, 1.85, -0.12 + i * 0.03); m.castShadow = i === 4; g.add(m); }
    const arka = new THREE.Mesh(pl, on); arka.rotation.y = Math.PI; arka.position.set(0, 1.85, -0.15); g.add(arka);
    const kaide = new THREE.Mesh(mergeGeometries([R(kutu(en + 1.6, 1.5, 0.75), "#3b4046", 0, 0.1), R(kutu(en + 1.7, 0.1, 0.85), "#a9a7a0", 0, 0.88)]), boya); kaide.castShadow = kaide.receiveShadow = true; g.add(kaide);
    g.position.set(y.x, sehir.yer(y.x, y.z), y.z); g.rotation.y = y.yon; scene.add(g); (sehir.yazilar ||= []).push(g);
  }

  // ---- Çobanlı İskelesi: siyah korkuluk, bordo direkler, baş üstünde renkli şemsiyeler, sekizgen desenli taş ----
  const iskeleler = [];
  for (const k of sehir.M.iskele || []) {
    const Y = 1.2, g = new THREE.Group(), [ax, az, bx, bz] = k.bas, D = new THREE.Object3D(), yaz = (im, l) => { l.forEach(([x, y, z, a, sx = 1], i) => { D.position.set(x, y, z); D.rotation.set(0, a, 0); D.scale.set(sx, 1, 1); D.updateMatrix(); im.setMatrixAt(i, D.matrix); }); im.count = l.length; im.computeBoundingSphere(); im.castShadow = true; g.add(im); return im; };
    const hat = [[k.x0, k.z1], [k.x0, k.z0], [ax, k.z0], [ax, az], [bx, az], [bx, k.z0], [k.x1, k.z0], [k.x1, k.z1]], kor = [];
    for (let i = 0; i < hat.length - 1; i++) { const [a, b] = [hat[i], hat[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.5) continue; const n = Math.max(1, Math.round(L / 2)), yon = Math.atan2(-dz, dx); for (let q = 0; q < n; q++) { const t = (q + 0.5) / n; kor.push([a[0] + dx * t, Y, a[1] + dz * t, yon, L / n / 2]); } }
    const P = [R(kutu(2, 0.06, 0.07), "#17191b", 0, 1.08), R(kutu(2, 0.04, 0.04), "#17191b", 0, 0.86), R(kutu(2, 0.04, 0.04), "#17191b", 0, 0.14), R(kutu(0.09, 1.2, 0.09), "#17191b", -1, 0.6)]; for (let i = 0; i < 9; i++) P.push(R(kutu(0.022, 0.74, 0.022), "#17191b", -0.8 + i * 0.2, 0.5)); for (let i = 0; i < 4; i++) P.push(R(new THREE.TorusGeometry(0.09, 0.012, 4, 10), "#17191b", -0.7 + i * 0.47, 0.97));
    yaz(new THREE.InstancedMesh(mergeGeometries(P), boya, kor.length), kor);
    const dir = [], sem = [], orta = (k.x0 + k.x1) / 2, en = k.x1 - k.x0; for (let z = k.z1 - 6; z > k.z0 + 2; z -= 12) dir.push([k.x0 + 0.3, Y, z, 0], [k.x1 - 0.3, Y, z, 0]); for (let z = k.z1 - 7, s = 0; z > k.z0 + 3; z -= 1.75, s++) for (const u of [-1, 0, 1]) sem.push([orta + u * en * 0.3, Y + 4.05 + ((s + u) % 2 ? 0.12 : 0), z, s * 0.7]);
    yaz(new THREE.InstancedMesh(mergeGeometries([R(sil(0.06, 0.08, 4.9), "#6b1626", 0, 2.45), R(sil(0.14, 0.17, 0.35), "#57111e", 0, 0.17), R(new THREE.SphereGeometry(0.11, 8, 6), "#d9b25a", 0, 4.98)]), boya, dir.length), dir);
    const ip = []; for (const u of [-1, 0, 1]) ip.push(R(kutu(0.015, 0.015, k.z1 - k.z0 - 10), "#2a2a2a", orta + u * en * 0.3, Y + 4.8, (k.z0 + k.z1) / 2)); for (let i = 0; i < dir.length; i += 2) ip.push(R(kutu(en - 0.6, 0.02, 0.02), "#2a2a2a", orta, Y + 4.82, dir[i][2])); g.add(new THREE.Mesh(mergeGeometries(ip), boya));
    const kon = []; for (let i = 0; i < 8; i++) { const v = new THREE.BufferGeometry(), a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832; v.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.62, 0, Math.sin(a) * 0.72, 0.3, Math.cos(a) * 0.72, Math.sin(b) * 0.72, 0.3, Math.cos(b) * 0.72], 3)); v.computeVertexNormals(); v.setAttribute("uv", new THREE.Float32BufferAttribute(6, 2)); kon.push(R(v, "#ffffff")); } kon.push(R(sil(0.012, 0.012, 0.75, 5), "#444444", 0, 0.37));
    const si = yaz(new THREE.InstancedMesh(mergeGeometries(kon), kumas, sem.length), sem), IR = ["#d3202e", "#f5f3ee", "#2466b8", "#f08a24"].map((c) => new THREE.Color(c)); sem.forEach((_, i) => si.setColorAt(i, IR[(Math.floor(i / 3) + (i % 3)) % 4]));
    const c = document.createElement("canvas"); c.width = c.height = 256; const q = c.getContext("2d"); q.fillStyle = "#c9b591"; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { q.fillStyle = `rgba(${i % 2 ? "255,240,210" : "90,70,45"},.07)`; q.fillRect((i * 97) % 256, (i * 61.7) % 256, 5, 3); } q.strokeStyle = "#4d4038"; q.lineWidth = 15; q.beginPath(); for (let i = 0; i <= 8; i++) q.lineTo(128 + Math.cos((i + 0.5) * 0.7854) * 118, 128 + Math.sin((i + 0.5) * 0.7854) * 118); q.stroke(); q.fillStyle = "#6a5748"; for (const x of [0, 256]) for (const y of [0, 256]) { q.beginPath(); q.moveTo(x - 34, y); q.lineTo(x, y - 34); q.lineTo(x + 34, y); q.lineTo(x, y + 34); q.fill(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; const tas = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 });
    for (const [x0, z0, x1, z1] of [[k.x0, k.z0, k.x1, k.z1], [ax, az, bx, bz]]) { const w = x1 - x0, h = z1 - z0, p = new THREE.PlaneGeometry(w, h); p.rotateX(-Math.PI / 2); const uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(w / 1.75), uv.getY(i) * Math.round(h / 1.75)); const m = new THREE.Mesh(p, tas); m.position.set((x0 + x1) / 2, Y + 0.06, (z0 + z1) / 2); m.receiveShadow = true; g.add(m); }
    scene.add(g); iskeleler.push({ g, x: orta, z: (k.z0 + k.z1) / 2, kor: kor.length, semsiye: sem.length });
  }

  // ---- Mekân tabelaları: parça başına tek doku, tek çizim ----
  function tabela(t) {
    const l = t.veri.s; if (!l?.length) return;
    // Hücreler 384x56, dört sütun: bir parçada 140 tabelaya kadar yazı net kalır
    const c = document.createElement("canvas"), n = l.length, cikma = l.map((q, i) => i).filter((i) => logoVar(sehir.M.adlar[l[i][5]])), nc = n + cikma.length, K = Math.min(4, nc), CW = n > 150 ? 256 : 384, S = CW === 384 ? 60 : 40, KT = CW / 256; c.width = K * CW; c.height = Math.ceil(nc / K) * S; const g = c.getContext("2d"), p = [], no = [], uv = [], ix = [];
    l.forEach(([x, z, nx, nz, en, ad, tur, ust], i) => {
      const ist = sehir.M.adlar[ad] || "", x0 = (i % K) * CW, y0 = Math.floor(i / K) * S; const [zm, yz, mr] = tabelaRenk(ist, ad, tur); g.fillStyle = zm; g.fillRect(x0, y0, CW, S); g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(x0, y0, CW, 5); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(x0, y0 + S - 4, CW, 4);
      const yaz2 = tabelaMetin(ist); if (logoCiz(g, ist, x0, y0, CW, S)) {} else { g.fillStyle = yz; g.textAlign = "center"; g.textBaseline = "middle"; let b = Math.round((mr ? 30 : 26) * KT); do g.font = `700 ${b--}px "Segoe UI",Arial`; while (b > 9 && g.measureText(yaz2).width > CW - 14); g.fillText(yaz2, x0 + CW / 2, y0 + S * 0.53); }
      const y = ust + 2.8, h = Math.min(0.92, en / 5), rx = nz, rz = -nx, d = 0.29, w = en / 2, kos = [[-w, -h / 2], [w, -h / 2], [w, h / 2], [-w, h / 2]], q = p.length / 3, u0 = (x0 + 1) / c.width, u1 = (x0 + CW - 1) / c.width, v0 = 1 - (y0 + S - 1) / c.height, v1 = 1 - (y0 + 1) / c.height;
      kos.forEach(([a, b], k) => { p.push(x + rx * a + nx * d, y + b, z + rz * a + nz * d); no.push(nx, 0, nz); uv.push(k === 1 || k === 2 ? u1 : u0, k > 1 ? v1 : v0); });
      kos.forEach(([a, b]) => { p.push(x + rx * a, y + b, z + rz * a); no.push(0, 1, 0); uv.push(u0, v0); });
      ix.push(q, q + 1, q + 2, q, q + 2, q + 3); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; ix.push(q + k, q + 4 + k, q + 4 + m, q + k, q + 4 + m, q + m); }
      for (const [ax, az, bx, bz, h0, h1] of l[i].serit || []) { const s = p.length / 3, uz = (x0 + 3) / c.width; for (const [X, Z, H, V] of [[ax, az, h0, v0], [bx, bz, h0, v0], [bx, bz, h1, v1], [ax, az, h1, v1]]) { p.push(X + nx * 0.17, H, Z + nz * 0.17); no.push(nx, 0, nz); uv.push(uz, V); } const ters = (bx - ax) * rx + (bz - az) * rz < 0; ix.push(...(ters ? [s, s + 2, s + 1, s, s + 3, s + 2] : [s, s + 1, s + 2, s, s + 2, s + 3])); }
    });
    cikma.forEach((li, ci) => {
      const [x, z, nx, nz, en, ad, tur, ust] = l[li], ist = sehir.M.adlar[ad], i = n + ci, x0 = (i % K) * CW, y0 = Math.floor(i / K) * S, w2 = S * 2, [zm] = tabelaRenk(ist, ad, tur); g.fillStyle = zm; g.fillRect(x0, y0, CW, S); logoCiz(g, ist, x0, y0, w2, S, 0.8); g.strokeStyle = "rgba(0,0,0,.3)"; g.lineWidth = 2; g.strokeRect(x0 + 1, y0 + 1, w2 - 2, S - 2);
      if (tur === 2) { // market camı: ikişerli asılmış haftalık broşürler (Commons, A101 şubesi, 4 Ekim 2026). Ürünler ve yazılar simgeseldir
        const bw = Math.floor((CW - w2 - 24) / 4), px = x0 + w2 + 20, UR = ["#c8202a", "#e8b11c", "#1f5fa8", "#2c8a43", "#e56b1f", "#7a2d7c", "#3a2a22", "#0e8f9b"]; let t = li * 97 + 13; const rs = () => (t = (t * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < 4; k++) { const X = px + k * bw, W = bw - 4; g.fillStyle = "#f6f3ea"; g.fillRect(X, y0 + 1, W, S - 2); g.fillStyle = zm; g.fillRect(X, y0 + 1, W, S * 0.2); logoCiz(g, ist, X, y0 + 1, W, S * 0.2, 0.8); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const cx = X + 2 + (a * (W - 3)) / 3, cy = y0 + S * (0.26 + b * 0.24); g.fillStyle = UR[(rs() * 8) | 0]; g.fillRect(cx, cy, W * 0.2, S * 0.15); g.fillStyle = "#d5161e"; g.fillRect(cx + W * 0.1, cy + S * 0.13, W * 0.18, S * 0.06); } }
        (l[li].serit || []).forEach(([ax, az, bx, bz, h0], si) => { const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz2 = (bz - az) / L, sg = ux * nz - uz2 * nx < 0 ? -1 : 1; if (si % 2) return; for (let k = 0; k < 4; k++) { const m = (sg > 0 ? 0.48 : L - 0.48) + sg * (k % 2) * 0.6, y = h0 - 1.62 + (k >> 1) * 0.78, q = p.length / 3, X = px + k * bw; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const s = m + a * 0.285 * sg; p.push(ax + ux * s + nx * 0.04, y + b * 0.75, az + uz2 * s + nz * 0.04); no.push(nx, 0, nz); uv.push((X + (a < 0 ? 0.5 : bw - 4.5)) / c.width, 1 - (y0 + (b ? 1.5 : S - 1.5)) / c.height); } ix.push(q, q + 1, q + 2, q, q + 2, q + 3); } });
      }
      if (tur === 6 || tur === 9) for (const [ax, az, bx, bz, h0] of l[li].serit || []) { // camdaki marka bandı: göz hizasında şerit, ortasında logo (yeri temsilî)
        const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz2 = (bz - az) / L, sg = ux * nz - uz2 * nx < 0 ? -1 : 1, y = h0 - 1.33, bu = (x0 + w2 + 12) / c.width, bv = 1 - (y0 + S / 2) / c.height;
        for (const [m, w, d, kk] of [[L / 2, L / 2 - 0.1, 0.035, 0], [L / 2, 0.3, 0.045, 1]]) { const q = p.length / 3; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const s = m + a * w * sg; p.push(ax + ux * s + nx * d, y + b * 0.3, az + uz2 * s + nz * d); no.push(nx, 0, nz); uv.push(...(kk ? [(x0 + (a < 0 ? 2 : w2 - 2)) / c.width, 1 - (y0 + (b ? 2 : S - 2)) / c.height] : [bu, bv])); } ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
      }
      const rx = nz, rz = -nx, ox = x + rx * (en / 2 - 0.1), oz = z + rz * (en / 2 - 0.1), y1 = ust + 2.66, y2 = y1 + 0.56, a = 0.26, b = 1.38, u0 = (x0 + 1) / c.width, u1 = (x0 + w2 - 1) / c.width, v0 = 1 - (y0 + S - 1) / c.height, v1 = 1 - (y0 + 1) / c.height, um = (x0 + w2 + 12) / c.width, vm = 1 - (y0 + S / 2) / c.height;
      const yuz = (P, N, UV) => { const q = p.length / 3; P.forEach((k, j) => { p.push(...k); no.push(...N); uv.push(...UV[j]); }); ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }, nk = (d, t, h) => [ox + nx * d + rx * t, h, oz + nz * d + rz * t], T = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], D = Array(4).fill([um, vm]);
      yuz([nk(b, 0.09, y1), nk(a, 0.09, y1), nk(a, 0.09, y2), nk(b, 0.09, y2)], [rx, 0, rz], T); yuz([nk(a, -0.09, y1), nk(b, -0.09, y1), nk(b, -0.09, y2), nk(a, -0.09, y2)], [-rx, 0, -rz], T);
      yuz([nk(b, -0.09, y1), nk(b, 0.09, y1), nk(b, 0.09, y2), nk(b, -0.09, y2)], [nx, 0, nz], D); yuz([nk(a, -0.09, y1), nk(a, 0.09, y1), nk(b, 0.09, y1), nk(b, -0.09, y1)], [0, -1, 0], D); yuz([nk(0, -0.03, y1 + 0.24), nk(a, -0.03, y1 + 0.24), nk(a, 0.03, y1 + 0.3), nk(0, 0.03, y1 + 0.3)], [0, 1, 0], D);
    });
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); ge.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(ix);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.onUpdate = () => { c.width = c.height = 1; tx.onUpdate = null; }; const m = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5, side: THREE.DoubleSide })); m.castShadow = true; t.kok.add(m); m.updateMatrixWorld(true); t.tabela = m;
  }
  // Tabela dokuları yalnız 600 m içindeki parçalarda tutulur
  const sok = (t) => { if (!t.tabela) return; t.tabela.material.map.dispose(); t.tabela.material.dispose(); t.tabela.geometry.dispose(); t.tabela.removeFromParent(); t.tabela = null; };
  const tabelalar = (x, z) => { let yeni = 0; for (const t of sehir.parca.values()) { if (!t.veri?.s?.length) continue; const d = Math.max(Math.abs((t.i + 0.5) * T - x), Math.abs((t.j + 0.5) * T - z)); if (d < 600 && !t.tabela && !yeni) { tabela(t); yeni = 1; } else if (d > 800) sok(t); } };
  const eskiSil = sehir.olay.sil; sehir.olay.sil = (t, k) => { eskiSil?.(t, k); sok(t); };

  // ---- Tramvay ----
  const { hat, durak: durakl } = await (await fetch("/harita/tramvay.json")).json(), hatlar = hat.map((p) => {
    const s = [0]; for (let i = 2; i < p.length; i += 2) s.push(s.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
    const L = s.at(-1), dur = []; for (const [x, z] of durakl) { let en = [1e9]; for (let i = 0; i < s.length; i++) { const d = Math.hypot(p[i * 2] - x, p[i * 2 + 1] - z); if (d < en[0]) en = [d, s[i]]; } if (en[0] < 30 && !dur.some((q) => Math.abs(q - en[1]) < 60)) dur.push(en[1]); }
    return { p, s, L, dur: dur.sort((a, b) => a - b) };
  });
  const yerS = (h, s) => { let a = 0, b = h.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; h.s[m] <= s ? (a = m) : (b = m); } const t = (s - h.s[a]) / (h.s[b] - h.s[a] || 1); return [h.p[a * 2] + (h.p[b * 2] - h.p[a * 2]) * t, h.p[a * 2 + 1] + (h.p[b * 2 + 1] - h.p[a * 2 + 1]) * t]; };
  const tram = []; hatlar.forEach((h) => { for (let s = 200; s < h.L - 60; s += 1150) tram.push({ h, s, hiz: 10, bekle: 0, son: -1 }); });
  const uc = new THREE.InstancedMesh(govde(true), arac, 24), orta = new THREE.InstancedMesh(govde(false), arac, 36); for (const m of [uc, orta]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); }
  const olcu = { boy: BOY, en: W }, parcalar = [], E = new THREE.Euler(0, 0, 0, "YXZ");
  function surTram(dt, x, z, o) {
    parcalar.length = 0; uc.count = orta.count = 0;
    for (const t of tram) {
      const on = t.h.dur.find((d) => d > t.s - 1 && d !== t.son), kal = on === undefined ? 1e9 : on - t.s; let ist = Math.min(12.5, Math.sqrt(Math.max(0, kal) * 1.7) + 0.3);
      const [bx, bz] = yerS(t.h, Math.min(t.h.L, t.s + 14)); if (Math.hypot(o.x - bx, o.z - bz) < 11) ist = 0; // önünde oyuncu varsa durur
      if (t.bekle > 0) { t.bekle -= dt; ist = 0; } else if (kal < 0.8) { t.bekle = 9; t.son = on; }
      t.hiz += THREE.MathUtils.clamp(ist - t.hiz, -3.2 * dt, 1.1 * dt); t.s += t.hiz * dt; if (t.s > t.h.L - 3) { t.s = 36; t.son = -1; }
      const [tx, tz] = yerS(t.h, t.s); if (Math.hypot(tx - x, tz - z) > 520) continue;
      for (let k = 0; k < 5; k++) {
        const s = t.s - k * (BOY + 0.35), [ax, az] = yerS(t.h, Math.max(0, s)), [cx, cz] = yerS(t.h, Math.max(0, s - BOY)), X = (ax + cx) / 2, Z = (az + cz) / 2, y1 = sehir.yer(ax, az), y0 = sehir.yer(cx, cz), son = k === 4, yon = Math.atan2(ax - cx, az - cz), m = k === 0 || son ? uc : orta;
        if (m.count >= m.instanceMatrix.count) continue;
        m.setMatrixAt(m.count++, M.compose(V.set(X, (y0 + y1) / 2 + 0.16, Z), Q.setFromEuler(E.set(-Math.atan2(y1 - y0, BOY) * (son ? -1 : 1), yon + (son ? Math.PI : 0), 0)), B1));
        parcalar.push({ x: X, z: Z, yon, hiz: t.hiz, yb: 3.2, olcu, park: true, tram: true });
      }
    }
    for (const m of [uc, orta]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
  return { /** Yeri doğrulanmamış lamba, bank, palmiye ve şemsiyeler (geliştirici modunda açılır) */ tahmin(v) { tahmini = v; sx = 1e9; }, guncelle(dt, x, z, o) { donat(x, z); tabelalar(x, z); for (const k of iskeleler) k.g.visible = Math.hypot(k.x - x, k.z - z) < 900; surTram(dt, x, z, o); }, parcalar, tram, TUR, iskeleler };
}
