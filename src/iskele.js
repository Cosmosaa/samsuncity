// Çobanlı İskelesi: gövde, yan platform, uçtaki yelkenli kafe ve meydandaki SAMSUN harfleri.
// Yerler veri/uydu-okuma.json > sahil.iskele'den gelir; yükseklikler fotoğraftan göz kararıdır.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const Y = 1.2, SIYAH = "#1b1c1e", UST = new THREE.Vector3(0, 1, 0);
export const rast = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

/** Renkli, uv'siz parça; M verilirse yerine taşınır */
export function R(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute("uv");
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
  const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g;
}
export const kutu = (w, h, d) => new THREE.BoxGeometry(w, h, d), sil = (a, b, h, s = 8, acik = false) => new THREE.CylinderGeometry(a, b, h, s, 1, acik);
/** İki nokta arasında silindir */
export function cubuk(a, b, r0, r1, c, s = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), g = R(sil(r1, r0, L, s), c);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UST, d.normalize())).setPosition(A.add(B).multiplyScalar(0.5))); return g;
}
export function boru(noktalar, r, c, n = 14, s = 6) { return R(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(noktalar.map((p) => new THREE.Vector3(...p))), n, r, s), c); }

/** 2 m korkuluk: üstte kemer, altta halka dizisi, başlıklı dikme */
function korkulukYakin() {
  const P = [R(kutu(2, 0.05, 0.075), SIYAH, 0, 1.06), R(kutu(2, 0.025, 0.035), SIYAH, 0, 0.97), R(kutu(2, 0.03, 0.045), SIYAH, 0, 0.09)];
  P.push(R(kutu(0.1, 1.14, 0.1), SIYAH, -1, 0.57), R(kutu(0.15, 0.1, 0.15), SIYAH, -1, 0.05), R(kutu(0.14, 0.035, 0.14), SIYAH, -1, 1.15), R(sil(0.02, 0.055, 0.07, 6), SIYAH, -1, 1.2), R(new THREE.SphereGeometry(0.045, 7, 5), SIYAH, -1, 1.26));
  for (let i = 0; i < 10; i++) P.push(R(sil(0.012, 0.012, 0.56, 4, true), SIYAH, -0.84 + i * 0.187, 0.58));
  for (let i = 0; i < 9; i++) { const x = -0.7465 + i * 0.187; if (i % 2 === 0) P.push(R(new THREE.TorusGeometry(0.0935, 0.012, 3, 7, Math.PI), SIYAH, x, 0.86)); else P.push(R(new THREE.TorusGeometry(0.05, 0.01, 3, 8), SIYAH, x, 0.905)); P.push(i % 2 ? R(new THREE.TorusGeometry(0.0935, 0.012, 3, 7, Math.PI), SIYAH, x, 0.3, 0, 0, 0, Math.PI) : R(new THREE.TorusGeometry(0.058, 0.01, 3, 8), SIYAH, x, 0.165)); }
  return mergeGeometries(P);
}
function korkulukUzak() {
  const P = [R(kutu(2, 0.05, 0.07), SIYAH, 0, 1.06), R(kutu(2, 0.03, 0.03), SIYAH, 0, 0.9), R(kutu(2, 0.05, 0.03), SIYAH, 0, 0.17), R(kutu(0.1, 1.24, 0.1), SIYAH, -1, 0.62)];
  for (let i = 0; i < 10; i++) P.push(R(sil(0.013, 0.013, 0.8, 3, true), SIYAH, -0.84 + i * 0.187, 0.5));
  return mergeGeometries(P);
}
/** İki kollu siyah sokak lambası */
function cifteLamba() {
  const P = [R(sil(0.075, 0.1, 4.7, 10), SIYAH, 0, 2.35), R(sil(0.13, 0.19, 0.3, 10), SIYAH, 0, 0.15), R(sil(0.1, 0.14, 0.75, 10), SIYAH, 0, 0.65), R(sil(0.125, 0.125, 0.06, 10), SIYAH, 0, 1.05), R(sil(0.1, 0.1, 0.06, 10), SIYAH, 0, 3.9), R(new THREE.SphereGeometry(0.1, 8, 6), SIYAH, 0, 4.74)];
  for (const s of [-1, 1]) P.push(boru([[0, 4.15, 0], [s * 0.1, 4.55, 0], [s * 0.3, 4.95, 0], [s * 0.55, 4.98, 0], [s * 0.68, 4.72, 0], [s * 0.68, 4.55, 0]], 0.028, SIYAH), R(sil(0.06, 0.09, 0.16, 8), SIYAH, s * 0.68, 4.5), R(sil(0.08, 0.3, 0.1, 14), SIYAH, s * 0.68, 4.4), R(sil(0.3, 0.3, 0.025, 14), SIYAH, s * 0.68, 4.345), R(new THREE.SphereGeometry(0.1, 8, 6), "#fff0cf", s * 0.68, 4.32));
  return mergeGeometries(P);
}
/** Ucu deniz tarafından içeri kıvrılan gri lamba */
const egikLamba = () => mergeGeometries([boru([[0, 0, 0], [0, 2, 0], [0, 4.1, 0], [0.2, 4.75, 0], [0.75, 5.1, 0], [1.35, 5.2, 0]], 0.055, "#8d979f", 18, 8), R(sil(0.12, 0.14, 0.25), "#8d979f", 0, 0.12), R(kutu(0.55, 0.07, 0.2), "#767f86", 1.5, 5.18), R(kutu(0.42, 0.02, 0.15), "#fff3d8", 1.5, 5.135)]);
/** Açık şemsiye: sekiz dilim kubbe, teller, aşağı sarkan kıvrık sap */
function semsiye() {
  const p = [], R0 = [0, 0.24, 0.44, 0.6], H = [0.3, 0.262, 0.165, 0], nokta = (k, a, ara) => { const r = R0[k] * (ara ? 0.955 : 1); return [Math.cos(a) * r, H[k] + (ara && k === 3 ? 0.035 : 0), Math.sin(a) * r]; };
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832, b = ((i + 1) / 16) * 6.2832, x = i % 2, y = (i + 1) % 2; for (let k = 0; k < 3; k++) { const A = nokta(k, a, x), B = nokta(k, b, y), C = nokta(k + 1, a, x), D = nokta(k + 1, b, y); if (k) p.push(...A, ...B, ...C); p.push(...B, ...D, ...C); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute((p.length / 3) * 2, 2));
  const P = [R(g, "#ffffff"), R(sil(0.008, 0.008, 0.95, 4, true), "#c9c9c9", 0, -0.12), R(sil(0.005, 0.01, 0.08, 4), "#c9c9c9", 0, 0.34), R(new THREE.TorusGeometry(0.045, 0.011, 4, 8, Math.PI), "#d9d9d9", 0.045, -0.6, 0, 0, 0, Math.PI)];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; P.push(cubuk([0, 0.05, 0], [Math.cos(a) * 0.36, 0.2, Math.sin(a) * 0.36], 0.004, 0.004, "#b5b5b5", 3)); }
  return mergeGeometries(P);
}
/** Girişteki ay-yıldız takı: iki çember arası kafes örgü, ayaklara doğru kalınlaşan hilal, tepede yıldız */
function tak() {
  const P = [], K = "#c3202b", Rd = 3.25, my = 1.27, a0 = -0.4, a1 = Math.PI + 0.4, kal = (a) => 0.34 + 0.62 * ((1 - Math.sin(a)) / 2) ** 0.8, n = 44, D = 0.28;
  const nok = (a, t, z) => { const r = Rd - kal(a) * t; return [Math.cos(a) * r, my + Math.sin(a) * r, z]; }, aci = (i) => a0 + ((a1 - a0) * i) / n;
  for (const z of [-D, D]) for (const t of [0, 1]) for (let i = 0; i < n; i++) P.push(cubuk(nok(aci(i), t, z), nok(aci(i + 1), t, z), 0.035, 0.035, K, 6));
  for (let i = 0; i <= n; i += 4) for (const t of [0, 1]) P.push(cubuk(nok(aci(i), t, -D), nok(aci(i), t, D), 0.02, 0.02, K, 4));
  for (let i = 0; i < 420; i++) { const a = a0 + (a1 - a0) * rast(i), b = Math.max(a0, Math.min(a1, a + (rast(i + 900) - 0.5) * 0.36)), yan = i % 4, z = yan === 0 ? D : yan === 1 ? -D : 0; P.push(yan < 2 ? cubuk(nok(a, rast(i + 300), z), nok(b, rast(i + 600) > 0.5 ? 1 : 0, z), 0.011, 0.011, K, 3) : cubuk(nok(a, yan - 2, -D), nok(b, yan - 2, D), 0.011, 0.011, K, 3)); }
  const Y0 = my + Rd + 0.02, X0 = 0.72, uc = Array.from({ length: 11 }, (_, i) => { const r = i % 2 ? 0.33 : 0.8, a = Math.PI / 2 - 0.12 + (i * Math.PI) / 5; return [X0 + Math.cos(a) * r, Y0 + Math.sin(a) * r]; });
  for (const z of [-0.3, 0.3]) { for (let i = 0; i < 10; i++) P.push(cubuk([...uc[i], z], [...uc[i + 1], z], 0.032, 0.032, K, 6)); for (let i = 0; i < 46; i++) { const a = uc[(rast(i + 40) * 10) | 0], b = uc[(rast(i + 80) * 10) | 0], t = rast(i + 5), u = rast(i + 15) * 0.8; P.push(cubuk([X0 + (a[0] - X0) * t, Y0 + (a[1] - Y0) * t, z], [X0 + (b[0] - X0) * u, Y0 + (b[1] - Y0) * u, z], 0.01, 0.01, K, 3)); } }
  for (let i = 0; i < 10; i++) P.push(cubuk([...uc[i], -0.3], [...uc[i], 0.3], 0.02, 0.02, K, 4));
  for (const x of [nok(a0, 0.5, 0)[0], nok(a1, 0.5, 0)[0]]) P.push(R(kutu(1.25, 0.16, 0.8), "#1b1b1d", x, 0.08, 0));
  return mergeGeometries(P);
}
/** Balıkçının katlanır sandalyesi, kovası ve korkuluğa dayalı oltası (+X denize bakar) */
const sandalye = () => mergeGeometries([R(kutu(0.46, 0.03, 0.46), "#ffffff", 0, 0.42), R(kutu(0.03, 0.46, 0.46), "#ffffff", -0.25, 0.68, 0, 0, 0, 0.12), ...[-0.22, 0.22].flatMap((z) => [cubuk([-0.22, 0, z], [0.22, 0.44, z], 0.012, 0.012, "#3a3c3e", 5), cubuk([0.22, 0, z], [-0.3, 0.92, z], 0.012, 0.012, "#3a3c3e", 5)])]);
const kova = () => mergeGeometries([R(sil(0.15, 0.12, 0.28, 14, true), "#ffffff", 0, 0.14), R(sil(0.12, 0.12, 0.02, 14), "#ffffff", 0, 0.01), R(sil(0.143, 0.143, 0.01, 14), "#5f7f8c", 0, 0.2)]);
const olta = () => mergeGeometries([cubuk([-0.55, 0.05, 0], [0.9, 2.1, 0], 0.014, 0.008, "#26282b", 5), cubuk([0.9, 2.1, 0], [2.1, 3.5, 0], 0.008, 0.003, "#3b3e42", 4), R(sil(0.035, 0.035, 0.06, 8), "#8f9498", -0.28, 0.5, 0, 1.571), cubuk([2.1, 3.5, 0], [3.4, -1.2, 0], 0.002, 0.002, "#dfe6ea", 3)]);
/** Örgü beyaz koltuk, +Z'ye bakar */
export const koltuk = () => mergeGeometries([R(kutu(0.56, 0.1, 0.54), "#efeee9", 0, 0.4), R(kutu(0.5, 0.06, 0.48), "#d9d4c8", 0, 0.47, 0.01), R(kutu(0.58, 0.5, 0.06), "#f2f1ec", 0, 0.66, -0.27, -0.13), R(kutu(0.06, 0.28, 0.54), "#efeee9", -0.28, 0.53), R(kutu(0.06, 0.28, 0.54), "#efeee9", 0.28, 0.53), ...[-0.24, 0.24].flatMap((x) => [-0.22, 0.22].map((z) => R(kutu(0.05, 0.36, 0.05), "#e4e2dc", x, 0.18, z)))]);
export const masa = () => mergeGeometries([R(kutu(0.8, 0.04, 0.8), "#f3f2ee", 0, 0.73), R(sil(0.035, 0.035, 0.7), "#9ea2a5", 0, 0.37), R(sil(0.24, 0.26, 0.03, 12), "#85898c", 0, 0.03)]);

function tuval(w, h, ciz, tekrar) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; ciz(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** Ahşap desenli döşeme, 4 m'lik kare: 20 cm tahtalar, şaşırtmalı ekler, yıpranma lekesi */
const doseme = () => tuval(1024, 1024, (k, W) => {
  const n = 20, e = W / n;
  for (let i = 0; i < n; i++) { const kay = ((i * 7) % 5) * (W / 5); for (let j = -2; j < 2; j++) { const q = rast(i * 9 + ((j + 2) % 2) * 31), L = 96 + q * 22; k.fillStyle = `rgb(${L * 1.1 + 6},${L * 1.01 + 3},${L * 0.93})`; k.fillRect(kay + (j * W) / 2, i * e, W / 2, e); k.fillStyle = "rgba(38,28,22,.55)"; k.fillRect(kay + (j * W) / 2, i * e, 3, e); } }
  for (let i = 0; i < 2600; i++) { const a = rast(i), b = rast(i + 5000), c = rast(i + 9000); k.fillStyle = c > 0.5 ? "rgba(225,205,185,.06)" : "rgba(40,28,20,.07)"; k.fillRect(a * W, b * W, 30 + c * 130, 1 + c * 2); }
  for (let i = 0; i < 26; i++) { const x = rast(i + 70) * W, y = rast(i + 170) * W, r = 50 + rast(i + 270) * 110; for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { const g = k.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, i % 2 ? "rgba(214,196,178,.16)" : "rgba(56,42,34,.14)"); g.addColorStop(1, "rgba(120,100,85,0)"); k.fillStyle = g; k.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } }
  for (let i = 0; i < n; i++) { k.fillStyle = "rgba(36,27,21,.7)"; k.fillRect(0, i * e, W, 2.5); k.fillStyle = "rgba(235,215,195,.12)"; k.fillRect(0, i * e + 3, W, 2); }
}, true);

export function iskeleKur(scene, sehir) {
  const liste = [], balikci = [];
  const boya = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.12 }), beton = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  const renkli = beton.clone(); // örnek rengiyle boyanan küçük eşya
  // Kumaşın arkasından vuran gün ışığı: alt yüz kararmasın
  const kumas = (isik, ek) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, ...ek }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${isik.toFixed(2)};`); }; m.customProgramCacheKey = () => "kumas" + isik; return m; };
  for (const k of sehir.M.iskele || []) {
    const g = new THREE.Group(), [ax, az, bx, bz] = k.bas, yan = k.yan, hv = k.havuz, engel = [], parca = [], uzakta = [];
    const D = new THREE.Object3D(), dizi = (geo, mat, l, golge = true) => { const im = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, a = 0, sx = 1], i) => { D.position.set(x, y, z); D.rotation.set(0, a, 0); D.scale.set(sx, 1, 1); D.updateMatrix(); im.setMatrixAt(i, D.matrix); }); im.computeBoundingSphere(); im.castShadow = golge; im.receiveShadow = true; g.add(im); return im; };
    const ag = (p, mat, golge = true) => { const m = new THREE.Mesh(mergeGeometries(p), mat); m.castShadow = golge; m.receiveShadow = true; g.add(m); return m; };
    const orta = (k.x0 + k.x1) / 2, en = k.x1 - k.x0;

    // Korkuluk: dış çevre tek çizgi, yan platformun havuzu ayrı
    const cizgi = [[[k.x0, k.z1 - 2], [k.x0, bz], [ax, bz], [ax, az], [bx, az], ...(yan ? [[k.x1, yan[1]], [yan[2], yan[1]], [yan[2], yan[3]], [k.x1, yan[3]]] : []), [k.x1, k.z1 - 2]]];
    if (hv) cizgi.push([[hv[0], hv[1]], [hv[2], hv[1]], [hv[2], hv[3]], [hv[0], hv[3]], [hv[0], hv[1]]]);
    const kor = []; for (const h of cizgi) for (let i = 1; i < h.length; i++) { const [a, b] = [h[i - 1], h[i]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.5) continue; const n = Math.max(1, Math.round(L / 2)), yon = Math.atan2(-dz, dx); for (let q = 0; q < n; q++) { const t = (q + 0.5) / n, x = a[0] + dx * t, z = a[1] + dz * t; kor.push([x, Y, z, yon, L / n / 2]); engel.push([x, z, dx / n / 2, dz / n / 2, 0.06]); } }
    const yk = korkulukYakin(), uk = korkulukUzak(), ob = new Map(); for (const q of kor) { const a = Math.floor(q[2] / 32); (ob.get(a) || ob.set(a, []).get(a)).push(q); }
    for (const l of ob.values()) { const y = dizi(yk, boya, l), u = dizi(uk, boya, l, false); u.visible = false; parca.push({ x: l.reduce((s, q) => s + q[0], 0) / l.length, z: l.reduce((s, q) => s + q[2], 0) / l.length, y, u }); }

    // Tabla yan kirişi ve yuvarlak kazıklar
    const kirisler = [], kazik = [], kiris = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), yatay = Math.abs(x1 - x0) > Math.abs(z1 - z0); kirisler.push(R(kutu(yatay ? L + 0.24 : 0.24, 0.62, yatay ? 0.24 : L + 0.24), "#aaa79d", (x0 + x1) / 2, Y - 0.33, (z0 + z1) / 2)); };
    for (const s of [-1, 1]) kirisler.push(R(kutu(1, 0.4, 1.2), "#aaa79d", orta + s * (en / 2 + 0.3), Y - 0.19, k.z1 - 1.2)); // takın ayak çıkmaları
    for (let i = 1; i < cizgi[0].length; i++) kiris(...cizgi[0][i - 1], ...cizgi[0][i]);
    for (let z = k.z1 - 4; z > bz + 3; z -= 8) { kazik.push([k.x0 + 0.7, -2.6, z], [k.x1 - 0.7, -2.6, z]); kirisler.push(R(kutu(en, 0.5, 0.6), "#8f8c83", orta, Y - 0.62, z)); }
    for (let x = ax + 1.4; x < bx; x += 6) for (let z = az + 1.4; z < bz; z += 6.5) kazik.push([x, -2.6, z]);
    if (yan) for (let x = yan[0] + 2; x < yan[2]; x += 5.6) for (const z of [yan[1] + 1, yan[3] - 1, yan[3] - 7]) kazik.push([x, -2.6, z]);
    { const a = sehir.yer(orta, k.z1 + 7), e = Math.atan2(Y - a, 7), L = Math.hypot(7, Y - a); for (const x of [k.x0, k.x1]) kirisler.push(R(kutu(0.24, 1.1, L), "#aaa79d", x, (Y + a) / 2 - 0.5, k.z1 + 3.5, e)); }
    ag(kirisler, beton); dizi(R(sil(0.36, 0.36, 7, 12), "#77756d"), beton, kazik, false);
    if (hv) { const w = hv[2] - hv[0], h = hv[3] - hv[1], x = (hv[0] + hv[2]) / 2, z = (hv[1] + hv[3]) / 2; ag([R(kutu(w, 0.3, h), "#6f8f7f", x, 0.4, z), R(kutu(w, 0.02, 0.5), "#8fa697", x, 0.56, hv[3] - 0.25), ...[[x, hv[1], w, 0.14], [x, hv[3], w, 0.14], [hv[0], z, 0.14, h], [hv[2], z, 0.14, h]].map(([a, b, c, d]) => R(kutu(c, 0.9, d), "#a5a298", a, Y - 0.46, b))], beton); }

    // Döşeme ve açık renk bantlar
    const dm = new THREE.MeshStandardMaterial({ map: doseme(), vertexColors: true, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }), alan = [[ax, az, bx, bz]], dg = [], boyali = (p, c) => { const n = p.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); p.setAttribute("color", new THREE.BufferAttribute(a, 3)); return p; };
    for (let z = k.z1, i = 0; z > bz; z -= 5, i++) alan.push([k.x0, Math.max(bz, z - 5), k.x1, z, i % 2 ? [0.86, 0.76, 0.72] : [1.22, 1.1, 0.94]]); // gövde 5 m'lik paneller: bir açık, bir koyu
    if (yan) alan.push([yan[0], yan[1], yan[2], hv[1]], [yan[0], hv[1], hv[0], hv[3]], [hv[2], hv[1], yan[2], hv[3]], [yan[0], hv[3], yan[2], yan[3]]);
    for (const [x0, z0, x1, z1, c = [1, 1, 1]] of alan) { const p = new THREE.PlaneGeometry(x1 - x0, z1 - z0); p.rotateX(-Math.PI / 2); p.translate((x0 + x1) / 2, Y + 0.05, (z0 + z1) / 2); const q = p.attributes.position, uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, q.getX(i) / 4, q.getZ(i) / 4); dg.push(boyali(p, c)); }
    const ry = sehir.yer(orta, k.z1 + 7) + 0.05, rL = Math.hypot(7, Y - ry), rp = new THREE.PlaneGeometry(en, 7, 1, 1); rp.rotateX(-Math.PI / 2); { const q = rp.attributes.position, u = rp.attributes.uv; for (let i = 0; i < 4; i++) { const alt = q.getZ(i) > 0; u.setXY(i, (q.getX(i) + orta) / 4, (q.getZ(i) * rL) / 28); q.setXYZ(i, q.getX(i) + orta, alt ? ry : Y + 0.05, k.z1 + (alt ? 7 : 0)); } rp.computeVertexNormals(); } dg.push(boyali(rp, [1, 0.94, 0.9]));
    const yer = new THREE.Mesh(mergeGeometries(dg), dm); yer.receiveShadow = true; g.add(yer);
    const bant = [R(kutu(en, 0.012, 0.42), "#b9b0a2", orta, Y + 0.056, bz)]; for (let z = k.z1 - 5; z > bz + 3; z -= 5) bant.push(R(kutu(en - 0.1, 0.012, 0.42), "#c9c0b0", orta, Y + 0.056, z));
    const bm = beton.clone(); Object.assign(bm, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 }); ag(bant, bm, false);

    // Lambalar: uçta iki kollu siyah, gövdenin batı kenarında kıvrık gri
    const cl = [[k.x0 - 0.05, Y, bz - 0.35, 0.785]], el = []; for (let i = 0; i < 4; i++) cl.push([ax + 0.5 + ((bx - ax - 1) * i) / 3, Y, az + 0.4, 0]); cl.push([ax + 0.4, Y, bz - 0.5, 1.571], [ax + 0.4, Y, (az + bz) / 2, 1.571]);
    for (let z = k.z1 - 9; z > bz + 8; z -= 20) el.push([k.x0 + 0.22, Y, z, 0]);
    if (yan) cl.push([yan[2] - 0.4, Y, yan[1] + 0.4, 0.785], [yan[2] - 0.4, Y, yan[3] - 0.4, -0.785]);
    dizi(cifteLamba(), boya, cl); dizi(egikLamba(), boya, el.filter((q) => q[2] > bz + 2)); for (const q of cl) engel.push([q[0], q[2], 0, 0, 0.14]);

    // Gövdenin üstü: bordo direkler, teller, dört sıra şaşırtmalı şemsiye, korkuluk dışında beyaz çemberler
    const dir = [], sem = [], cem = [], tel = [], uc = bz + 12, H = 4.75;
    for (let z = k.z1 - 15; z > uc; z -= 9) dir.push([k.x0 + 0.22, Y, z], [k.x1 - 0.22, Y, z]);
    for (let z = k.z1 - 15.5, s = 0; z > uc + 1; z -= 1.55, s++) for (let u = 0; u < 4; u++) sem.push([k.x0 + 0.62 + (u * (en - 1.24)) / 3, Y + 3.95 + (rast(s * 4 + u) - 0.5) * 0.16, z + (u % 2 ? 0.78 : 0), rast(s * 7 + u) * 6.28, 1, (s * 3 + u + (rast(s * 3 + u * 11) > 0.8 ? 1 : 0)) % 4]);
    dizi(mergeGeometries([R(sil(0.045, 0.055, H, 8), "#6d1f27", 0, H / 2), R(kutu(0.16, 0.03, 0.16), "#57151c", 0, 0.03), R(kutu(0.1, 0.16, 0.1), "#57151c", 0, 1)]), boya, dir);
    for (let u = 0; u < 4; u++) tel.push(R(kutu(0.008, 0.008, k.z1 - uc - 14), "#3a3d40", k.x0 + 0.62 + (u * (en - 1.24)) / 3, Y + 4.32, (k.z1 + uc) / 2 - 7)); for (let i = 0; i < dir.length; i += 2) tel.push(R(kutu(en - 0.44, 0.01, 0.01), "#3a3d40", orta, Y + 4.33, dir[i][2]));
    for (let i = 2; i < dir.length; i++) { const a = dir[i - 2], b = dir[i], n = 6; let o = null; for (let q = 0; q <= n; q++) { const t = q / n, d = i % 2 ? 0.42 : -0.42, p = [a[0] + d * Math.min(1, 6 * t * (1 - t)), Y + 2.95 - 1.1 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; if (o) tel.push(cubuk(o, p, 0.006, 0.006, "#3a3d40", 3)); o = p; if (q && q < n) cem.push([p[0], p[1] - 0.3 - rast(i * 9 + q) * 0.35, p[2], 1.571 + (rast(i * 5 + q) - 0.5) * 0.9]); } }
    ag(tel, boya, false); dizi(R(new THREE.TorusGeometry(0.26, 0.012, 4, 20), "#f2f2f0"), boya, cem, false);
    const si = dizi(semsiye(), kumas(0.3), sem), IR = ["#d3121f", "#f59a0c", "#e9ebfa", "#0f62c9"].map((c) => new THREE.Color(c)); sem.forEach((q, i) => si.setColorAt(i, IR[q[5]]));

    // Giriş: ay-yıldız takı, ardından siyah kare çerçeve; gövdede bayrak dairesi
    { const t = new THREE.Mesh(tak(), boya); t.position.set(orta, Y, k.z1 - 1.2); t.castShadow = true; g.add(t); for (const s of [-1, 1]) engel.push([orta + s * 2.75, k.z1 - 1.2, 0.35, 0, 0.3]);
      const cz = k.z1 - 13, ch = 4.3; ag([-1, 1].flatMap((s) => [-0.5, 0.5].map((q) => R(kutu(0.1, ch, 0.1), SIYAH, orta + s * (en / 2 - 0.25), Y + ch / 2, cz + q))).concat([-0.5, 0.5].map((q) => R(kutu(en - 0.4, 0.1, 0.1), SIYAH, orta, Y + ch, cz + q)), [-1, 1].map((s) => R(kutu(0.1, 0.1, 1), SIYAH, orta + s * (en / 2 - 0.25), Y + ch, cz))), boya);
      const by = new THREE.Mesh(new THREE.CircleGeometry(0.95, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -80, map: tuval(256, 256, (c) => { c.fillStyle = "#c8141f"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#f6f3ee"; c.beginPath(); c.arc(106, 128, 62, 0, 7); c.fill(); c.fillStyle = "#c8141f"; c.beginPath(); c.arc(122, 128, 50, 0, 7); c.fill(); c.fillStyle = "#f6f3ee"; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 31, a = Math.PI + (i * Math.PI) / 5; c.lineTo(180 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.fill(); }) })); by.position.set(orta, Y + 0.064, bz + 28.5); by.receiveShadow = true; g.add(by); }
    // Balıkçılar: fotoğrafta iki kenarda da var; sayıları ve yerleri temsilî
    const sd = [], kv = [], ol = []; for (let z = k.z1 - 24, i = 0; z > bz + 10; z -= 5 + rast(i) * 9, i++) { const dogu = rast(i + 20) > 0.42; if (dogu && yan && z > yan[1] - 2 && z < yan[3] + 2) continue; const s = dogu ? 1 : -1, x = orta + s * (en / 2 - 0.62), yon = s > 0 ? 0 : Math.PI; ol.push([orta + s * (en / 2 - 0.1), Y, z + 0.5, yon + (rast(i + 7) - 0.5) * 0.5]); if (rast(i + 31) < 0.7) kv.push([x + s * 0.2, Y + 0.05, z + 1.1, 0]); if (rast(i + 44) < 0.6) sd.push([x, Y + 0.05, z - 0.55, yon]); balikci.push({ kim: (rast(i + 61) * 97) | 0, x: x - s * 0.02, y: Y + 0.05, z: z + 0.25, yon: s * 1.571 + (rast(i + 3) - 0.5) * 0.6, faz: rast(i), boy: 0.96 + rast(i + 9) * 0.08, hiz: 0, dur: true, kosu: 0 }); }
    { const a = dizi(sandalye(), renkli, sd), b = dizi(kova(), renkli, kv); dizi(olta(), boya, ol, false); const SR = ["#1f4f9c", "#2b2d30", "#2f6b46", "#1f4f9c"], KR = ["#f2c318", "#f4f4f0", "#e9e9e4", "#2d6fb5"]; sd.forEach((_, i) => a.setColorAt(i, new THREE.Color(SR[i % 4]))); kv.forEach((_, i) => b.setColorAt(i, new THREE.Color(KR[i % 4]))); }

    // Yelkenler: 3 x 2 göz, köşeleri bir alçak bir yüksek (hiperbolik paraboloit)
    if (k.yelken) {
      const [x0, z0, x1, z1] = k.yelken, kx = (i) => x0 + ((x1 - x0) * i) / 3, kz = (j) => z0 + ((z1 - z0) * j) / 2, yuk = (i, j) => ((i + j) % 2 ? 3.45 : 6.25), N = 14, dk = [], direk = [], hal = [];
      for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) {
        const pg = new THREE.PlaneGeometry(1, 1, N, N), q = pg.attributes.position, h = [yuk(a, b), yuk(a + 1, b), yuk(a, b + 1), yuk(a + 1, b + 1)];
        for (let i = 0; i < q.count; i++) { const u = q.getX(i) + 0.5, v = q.getY(i) + 0.5, U = 0.5 + (u - 0.5) * (1 - 0.2 * 4 * v * (1 - v)), V = 0.5 + (v - 0.5) * (1 - 0.2 * 4 * u * (1 - u)); q.setXYZ(i, kx(a) + ((x1 - x0) / 3) * (0.02 + 0.96 * U), Y + h[0] * (1 - u) * (1 - v) + h[1] * u * (1 - v) + h[2] * (1 - u) * v + h[3] * u * v, kz(b) + ((z1 - z0) / 2) * (0.02 + 0.96 * V)); }
        pg.computeVertexNormals(); dk.push(R(pg, "#eceae4"));
        for (const f of [(t) => t, (t) => t * (N + 1), (t) => N * (N + 1) + t, (t) => t * (N + 1) + N]) for (let t = 0; t < N; t += 2) { const A = f(t), B = f(t + 2); hal.push(cubuk([q.getX(A), q.getY(A), q.getZ(A)], [q.getX(B), q.getY(B), q.getZ(B)], 0.018, 0.018, "#b9bbbb", 4)); }
      }
      const ym = new THREE.Mesh(mergeGeometries(dk), kumas(0.16, { roughness: 0.65 })); ym.castShadow = ym.receiveShadow = true; g.add(ym);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const yks = (i + j) % 2 === 0, ox = i === 0 ? -1 : i === 3 ? 1 : 0, oz = j === 0 ? -1 : j === 2 ? 1 : 0, h = yuk(i, j), x = kx(i), z = kz(j), kose = i === 3, egim = yks && (ox || oz) ? 0.14 : 0;
        // Kafenin önündeki ve arkasındaki direkler duvarın dışında durur
        const bxx = x - ox * h * egim, bzz = kose && j === 1 ? k.kafe[3] + 0.55 : kose && j === 0 ? k.kafe[1] - 0.35 : z - oz * h * egim, T = [x + ox * 0.9 * egim, Y + h + 0.45, (kose && j < 2 ? z + (bzz - z) * 0.3 : z) + oz * 0.9 * egim], r = yks ? 0.15 : 0.19, c = "#8c9194";
        direk.push(cubuk([bxx, Y, bzz], T, r * 1.1, r * 0.9, c, 12), R(kutu(0.55, 0.04, 0.55), "#73787b", bxx, Y + 0.08, bzz), R(kutu(0.7, 0.05, 0.16), "#4b5053", T[0], T[1] + 0.03, T[2], 0, i * 0.8 + j), R(sil(r * 1.25, r * 1.25, 0.1, 12), "#4b5053", T[0], T[1] - 0.2, T[2]), cubuk(T, [x, Y + h, z], 0.02, 0.02, "#5b6063", 4));
        if (yks && (ox || oz)) for (const s of [-1, 1]) direk.push(cubuk([T[0], T[1] - 0.15, T[2]], [Math.min(bx - 0.5, Math.max(ax + 0.5, x + ox * 1.6 + (oz && !ox ? s * 1.3 : 0))), Y + 0.1, Math.min(bz - 0.4, Math.max(az + 0.5, z + oz * 1.9 + (ox ? s * 1.1 : 0)))], 0.012, 0.012, "#5b6063", 4));
        engel.push([bxx, bzz, 0, 0, r + 0.05]);
      }
      ag([...direk, ...hal], boya);
      // Masa ve koltuklar: kafenin batısında, direklerden uzak
      const ms = [], kl = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const x = x0 + 1.7 + i * 2.75 + (rast(i * 5 + j) - 0.5) * 0.3, z = z0 + 1.5 + j * 3.3 + (rast(i * 3 + j + 50) - 0.5) * 0.3; if (x > k.kafe[0] - 1.6 && z < k.kafe[3] + 2) continue; if ([0, 1, 2, 3].some((a) => [0, 1, 2].some((b) => Math.hypot(kx(a) - x, kz(b) - z) < 1))) continue; ms.push([x, Y + 0.05, z, rast(i + j * 9) * 0.3]); engel.push([x, z, 0, 0, 0.4]); for (let q = 0; q < 4; q++) { if (rast(i * 17 + j * 5 + q) < 0.14) continue; const a = q * 1.5708 + (rast(i * 7 + j * 3 + q) - 0.5) * 0.35; kl.push([x - Math.sin(a) * 0.82, Y + 0.05, z - Math.cos(a) * 0.82, a]); } }
      uzakta.push(dizi(masa(), beton, ms), dizi(koltuk(), beton, kl));
    }

    // İskele Kafe: tabelası güneye bakar
    if (k.kafe) {
      const [x0, z0, x1, z1] = k.kafe, w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = 2.7, P = [R(kutu(w, h, d), "#dcdcd6", x, Y + h / 2, z), R(kutu(w + 1, 0.3, d + 1), "#2f3a42", x, Y + h + 0.17, z), R(kutu(w + 1.08, 0.05, d + 1.08), "#4a565e", x, Y + h + 0.34, z), R(kutu(w + 0.06, 0.22, d + 0.06), "#6c7174", x, Y + 0.13, z)], cam = [];
      for (let y = 0.36; y < h; y += 0.155) P.push(R(kutu(w + 0.02, 0.014, d + 0.02), "#9fa19c", x, Y + y, z));
      for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) P.push(R(kutu(0.16, h, 0.16), "#8b9094", a, Y + h / 2, b));
      const pen = (px, pz, gen, y0, y1, ry) => { const c = Math.cos(ry), s = Math.sin(ry), q = (dx, dz) => [px + dx * c + dz * s, pz - dx * s + dz * c], H = y1 - y0, m = (y0 + y1) / 2, koy = (W, K, dx, yy, dz, D, renk) => { const [a, b] = q(dx, dz); P.push(R(kutu(W, K, D), renk, a, Y + yy, b, 0, ry)); }; koy(gen + 0.16, 0.08, 0, y1, 0.03, 0.12, "#5a4030"); koy(gen + 0.16, 0.08, 0, y0, 0.03, 0.12, "#5a4030"); koy(0.08, H, -gen / 2, m, 0.03, 0.12, "#5a4030"); koy(0.08, H, gen / 2, m, 0.03, 0.12, "#5a4030"); koy(gen, 0.05, 0, y0 + H * 0.58, 0.03, 0.09, "#5a4030"); const [a, b] = q(0, 0.025); cam.push(R(kutu(gen, H, 0.02), "#27353b", a, Y + m, b, 0, ry)); };
      pen(x0 + 1, z1, 1.15, 1, 2.2, 0); pen(x0 + 2.65, z1, 1.05, 0.25, 2.25, 0); pen(x0 + 4.5, z1, 1.5, 1, 2.2, 0); P.push(R(kutu(1.9, 0.07, 0.42), "#c9c8c2", x0 + 4.5, Y + 0.98, z1 + 0.2), R(kutu(1.9, 0.62, 0.05), "#5b6a72", x0 + 4.5, Y + 0.6, z1 + 0.04));
      for (const a of [z0 + 1.5, z0 + 3.9]) { pen(x1, a, 1.2, 1, 2.2, Math.PI / 2); pen(x0, a, 1.2, 1, 2.2, -Math.PI / 2); }
      // Dondurma panosu (markasız kırmızı) ve beyaz ferforje ayaklı turuncu menü
      P.push(R(kutu(0.72, 1.05, 0.1), "#c5202b", x1 - 0.5, Y + 0.6, z1 + 0.35), R(kutu(0.6, 0.6, 0.02), "#f2ece2", x1 - 0.5, Y + 0.72, z1 + 0.41));
      const mx = k.x0 + 1.3, mz = bz - 2.2; for (const s of [-1, 1]) P.push(R(sil(0.018, 0.018, 1.5, 6), "#f1f1ee", mx + s * 0.46, Y + 0.75, mz), R(new THREE.TorusGeometry(0.09, 0.012, 4, 10), "#f1f1ee", mx + s * 0.34, Y + 1.5, mz), R(new THREE.TorusGeometry(0.07, 0.01, 4, 10), "#f1f1ee", mx + s * 0.15, Y + 1.49, mz), R(kutu(0.03, 0.03, 0.5), "#f1f1ee", mx + s * 0.46, Y + 0.06, mz)); P.push(R(kutu(0.9, 0.03, 0.03), "#f1f1ee", mx, Y + 1.4, mz), R(kutu(0.9, 0.03, 0.03), "#f1f1ee", mx, Y + 0.45, mz));
      ag(P, beton); ag(cam, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.5 }), false);
      const pano = (W, H, a, b, c, t, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide, ...mat })); m.position.set(a, b, c); g.add(m); return m; };
      pano(3.6, 0.6, x - 0.3, Y + h + 0.55, z1 + 0.52, tuval(768, 128, (c) => { c.font = 'italic 700 92px Georgia,"Times New Roman",serif'; c.textBaseline = "middle"; c.fillStyle = "#f4f2ea"; c.strokeStyle = "#5a5f60"; c.lineWidth = 5; c.strokeText("İskele Kafe", 20, 66); c.fillText("İskele Kafe", 20, 66); c.translate(630, 62); c.beginPath(); c.ellipse(0, -18, 46, 11, 0, 0, 7); c.moveTo(-46, -18); c.quadraticCurveTo(-40, 34, 0, 34); c.quadraticCurveTo(40, 34, 46, -18); c.fill(); c.fillRect(-58, 38, 116, 8); c.lineWidth = 9; c.strokeStyle = "#f4f2ea"; c.beginPath(); c.arc(52, 2, 17, -1.5, 1.7); c.stroke(); }), { alphaTest: 0.4 });
      pano(0.84, 0.92, mx, Y + 0.93, mz + 0.01, tuval(256, 280, (c) => { c.fillStyle = "#e2571c"; c.fillRect(0, 0, 256, 280); c.fillStyle = "#fbe9d8"; c.beginPath(); c.arc(128, 36, 20, 0, 7); c.fill(); c.font = "700 20px Georgia"; c.textAlign = "center"; c.fillText("MENÜ", 128, 80); for (let i = 0; i < 11; i++) for (const u of [24, 138]) { c.globalAlpha = 0.85; c.fillRect(u, 96 + i * 15, 46 + rast(i + u) * 22, 5); c.fillRect(u + 78, 96 + i * 15, 16, 5); } }));
      for (const [a, b, c, e] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) { const n = 4; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; engel.push([a + (c - a) * t, b + (e - b) * t, (c - a) / n / 2, (e - b) / n / 2, 0.1]); } } engel.push([mx, mz, 0.45, 0, 0.1]);
    }

    // Meydandaki renkli harfler: üst üste katmanlardan 30 cm derinlik
    if (k.harf) {
      const f = k.harf, n = f.metin.length, W = 1400, HH = 300, ciz = (koyu) => tuval(W, HH, (c) => { c.font = '900 330px "Arial Black",Impact,Arial'; c.textAlign = "center"; c.textBaseline = "alphabetic"; [...f.metin].forEach((h, i) => { c.save(); c.translate(((i + 0.5) * W) / n, 284); const m = c.measureText(h); c.scale(Math.min(1.15, (W / n - 8) / m.width), 268 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)); c.fillStyle = f.renk[i]; c.fillText(h, 0, -m.actualBoundingBoxDescent); if (koyu) { c.fillStyle = "rgba(0,0,0,.22)"; c.fillText(h, 0, -m.actualBoundingBoxDescent); } c.restore(); }); });
      const q = new THREE.Group(), pl = new THREE.PlaneGeometry(f.en, (f.en * HH) / W), on = new THREE.MeshStandardMaterial({ map: ciz(0), alphaTest: 0.5, roughness: 0.35 }), ic = new THREE.MeshStandardMaterial({ map: ciz(1), alphaTest: 0.5, roughness: 0.5, side: THREE.DoubleSide }), yy = (f.en * HH) / W / 2 + 0.1;
      for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(pl, i === 15 ? on : ic); m.position.set(0, yy, -0.15 + i * 0.02); m.castShadow = i % 5 === 0; q.add(m); } const ar = new THREE.Mesh(pl, on); ar.rotation.y = Math.PI; ar.position.set(0, yy, -0.17); q.add(ar);
      const kd = new THREE.Mesh(R(kutu(f.en + 0.5, 0.5, 0.7), "#b9b6ad", 0, -0.08), beton); kd.receiveShadow = kd.castShadow = true; q.add(kd);
      q.position.set(f.x, sehir.yer(f.x, f.z), f.z); q.rotation.y = f.yon; scene.add(q); (sehir.yazilar ||= []).push(q);
      for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * f.en, c = Math.cos(f.yon), s = Math.sin(f.yon); engel.push([f.x + t * c, f.z - t * s, (c * f.en) / n / 2, (-s * f.en) / n / 2, 0.3]); }
    }
    scene.add(g); sehir.engelEkle(engel);
    liste.push({ g, x: orta, z: (bz + k.z1) / 2, kor: kor.length, semsiye: sem.length, guncelle(x, z) { const v = sehir.kamera?.position; if (v) { x = v.x; z = v.z; } g.visible = Math.hypot(orta - x, (bz + k.z1) / 2 - z) < 900; if (!g.visible) return; for (const p of parca) { const y = Math.hypot(p.x - x, p.z - z) < 62; p.y.visible = y; p.u.visible = !y; } const m = Math.hypot((ax + bx) / 2 - x, (az + bz) / 2 - z) < 260; for (const u of uzakta) u.visible = m; } });
  }
  return Object.assign(liste, { balikci });
}
