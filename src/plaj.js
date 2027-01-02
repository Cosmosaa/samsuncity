// Çobanlı İskelesi'nin doğusundaki plaj: hasır şemsiyeler, şezlonglar, koyu çatılı kafe ve kaya dolgu.
// Yer uydudan, görünüm kullanıcının fotoğrafından; şemsiye sayısı, aralığı ve yükseklikler tahmindir (sehir.json > plaj).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { R, kutu, cubuk, rast, koltuk, masa } from "./iskele.js";

/** Üçgen listesinden geometri */
const ucgen = (p) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
const sil = (a, b, h, s = 8, acik = false) => new THREE.CylinderGeometry(a, b, h, s, 1, acik);

/** Hasır şemsiye: üç kat saz, saçaklı kenar, ahşap direk */
function hasir() {
  const P = [R(sil(0.035, 0.045, 2.35, 7), "#7a5a3c", 0, 1.17)], n = 54, kat = [[0.06, 2.73, 0.62, 2.5, "#a58a70"], [0.5, 2.56, 1.02, 2.35, "#8f755d"], [0.9, 2.415, 1.42, 2.16, "#9c8168"]];
  kat.forEach(([r0, y0, r1, y1, c], k) => { const a = []; for (let i = 0; i < n; i++) { const A = (i / n) * 6.2832, B = ((i + 1) / n) * 6.2832, O = (A + B) / 2, q = (r, y, t) => [Math.cos(t) * r, y, Math.sin(t) * r], d = (rast(i + k * 61) - 0.5) * 0.14, e = (rast(i + k * 97) - 0.5) * 0.05; y1 += (i % 2 ? 0.012 : -0.012); a.length = 0; a.push(...q(r0, y0, A), ...q(r0, y0, B), ...q(r1, y1, A), ...q(r0, y0, B), ...q(r1, y1, B), ...q(r1, y1, A), ...q(r1, y1, A), ...q(r1, y1, B), ...q(r1 + 0.03 + e, y1 - 0.11 + d, O)); P.push(R(ucgen(a), new THREE.Color(c).multiplyScalar(0.7 + rast(i * 3 + k * 7) * 0.55))); y1 -= (i % 2 ? 0.012 : -0.012); } });
  P.push(R(sil(0.02, 0.13, 0.16, 8), "#7d6650", 0, 2.76));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832; P.push(cubuk([0, 1.95, 0], [Math.cos(a) * 1.2, 2.2, Math.sin(a) * 1.2], 0.014, 0.01, "#7a5a3c", 4)); }
  return mergeGeometries(P);
}
/** Beyaz plastik şezlong, ayak ucu +Z; sırtı kalkık */
const sezlong = () => { const P = [], c = "#eeeeea"; for (let i = 0; i < 9; i++) P.push(R(kutu(0.6, 0.025, 0.11), c, 0, 0.33, -0.05 + i * 0.13)); for (let i = 0; i < 5; i++) P.push(R(kutu(0.6, 0.11, 0.025), c, 0, 0.4 + i * 0.09, -0.17 - i * 0.1, -0.84)); for (const s of [-1, 1]) P.push(R(kutu(0.05, 0.06, 1.25), c, s * 0.31, 0.32, 0.45), cubuk([s * 0.31, 0.33, -0.12], [s * 0.31, 0.83, -0.64], 0.025, 0.025, c, 5), R(kutu(0.05, 0.32, 0.09), c, s * 0.31, 0.16, 0.95), R(kutu(0.05, 0.32, 0.09), c, s * 0.31, 0.16, 0)); return mergeGeometries(P); };
const havlu = () => mergeGeometries([R(kutu(0.55, 0.015, 1.1), "#ffffff", 0, 0.355, 0.44), R(kutu(0.55, 0.6, 0.015), "#ffffff", 0, 0.6, -0.34, -0.84)]);

/** Zakkum: elipsoit üstüne yaprak ve pembe çiçek */
export function zakkum(boy, N = 5200, ton) {
  const p = [], c = [], Y = new THREE.Color(), n0 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), kume = [[0, 1, 0, 1.7, 1.3, 1.4], [1.9, 0.9, 0.3, 1.5, 1.15, 1.3], [-1.9, 0.85, -0.2, 1.5, 1.1, 1.3], [0.9, 0.9, -1, 1.4, 1.1, 1.1], [-0.8, 0.95, 0.9, 1.5, 1.15, 1]], nrm = [];
  for (let i = 0; i < N; i++) { const k = kume[i % 5], t = rast(i) * 6.2832, u = rast(i + 7000) * 1.25 - 0.25, s = Math.sqrt(Math.max(0, 1 - u * u)), d = 0.72 + rast(i + 14000) * 0.34, cicek = !ton && d > 0.95 && rast(i + 3000) < 0.5; n0.set(Math.cos(t) * s, u, Math.sin(t) * s); const x = k[0] + n0.x * k[3] * d, y = Math.max(0.06, k[1] + n0.y * k[4] * d), z = k[2] + n0.z * k[5] * d, e = cicek ? 0.05 : 0.075 + rast(i + 500) * 0.06;
    a.set(rast(i + 1) - 0.5, rast(i + 2) - 0.2, rast(i + 3) - 0.5).normalize().multiplyScalar(e * (cicek ? 1 : 1.7)); b.crossVectors(a, n0).normalize().multiplyScalar(e * (cicek ? 1 : 0.42)); p.push(x - a.x, y - a.y, z - a.z, x + b.x, y + b.y, z + b.z, x + a.x, y + a.y, z + a.z, x - a.x, y - a.y, z - a.z, x + a.x, y + a.y, z + a.z, x - b.x, y - b.y, z - b.z);
    ton ? Y.set(ton).multiplyScalar((0.45 + d * 0.6) * (0.75 + rast(i + 60) * 0.5)) : cicek ? Y.set("#e06f9f").multiplyScalar(0.8 + rast(i + 60) * 0.5) : Y.setRGB(0.05 + rast(i + 60) * 0.05, 0.12 + rast(i + 61) * 0.12 * d, 0.035).multiplyScalar(0.5 + d * 0.7); for (let q = 0; q < 6; q++) { c.push(Y.r, Y.g, Y.b); nrm.push(n0.x, Math.abs(n0.y) + 0.35, n0.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3)); g.scale(boy, boy, boy); return g;
}
/** Köşeleri bozulmuş kaya */
function kaya() { const g = new THREE.IcosahedronGeometry(1, 1), q = g.attributes.position, m = new Map(); for (let i = 0; i < q.count; i++) { const k = [q.getX(i), q.getY(i), q.getZ(i)].map((v) => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, 0.72 + rast(m.size + 11) * 0.5); const s = m.get(k); q.setXYZ(i, q.getX(i) * s, q.getY(i) * s * 0.75, q.getZ(i) * s); } const h = R(g, "#ffffff"); h.computeVertexNormals(); return h; }

export function plajKur(scene, sehir) {
  const liste = [], insan = [];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), cift = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), boyali = mat.clone(), tas = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
  const tente = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }); tente.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * .2;"); };
  for (const k of sehir.M.plaj || []) {
    const g = new THREE.Group(), engel = [], D = new THREE.Object3D(), [cx, cz] = k.kafe.merkez, a = k.kafe.yon, S = Math.sin(a), C = Math.cos(a), W = (u, v) => [cx + u * C + v * S, cz + u * S - v * C], TY = sehir.yer(cx, cz) + 0.1; // u: kıyı boyunca doğuya, v: denize
    const dizi = (geo, m, l, golge = true) => { const im = new THREE.InstancedMesh(geo, m, l.length); l.forEach(([x, y, z, d = 0, s = 1, c], i) => { D.position.set(x, y, z); D.rotation.set(0, d, 0); Array.isArray(s) ? D.scale.set(...s) : D.scale.setScalar(s); D.updateMatrix(); im.setMatrixAt(i, D.matrix); if (c) im.setColorAt(i, new THREE.Color(c)); }); im.computeBoundingSphere(); im.castShadow = golge; im.receiveShadow = true; g.add(im); return im; };
    const deniz = Math.atan2(S, -C), HAV = ["#d8447a", "#2f8fd0", "#3fae6a", "#f0c02e", "#d23a30", "#7a5bb5", "#f4f4f0", "#1f9aa0"];
    // Hasır şemsiyeler: kafenin önünden kıyıya, sıralar hafif bozuk
    const sm = [], sz = [], hv = []; let i = 0;
    for (let u = k.alan[0]; u < k.alan[1]; u += 3.9) for (let v = 9; v < 48; v += 3.7) { i++; if (v < (u < 21 ? 16.5 : 9) || rast(i) < 0.06) continue; const [x, z] = W(u + (rast(i + 400) - 0.5) * 0.9 + ((v * 10) % 7.4 > 3.7 ? 1.2 : 0), v + (rast(i + 800) - 0.5) * 0.8), y = sehir.yer(x, z); if (y < 0.42 || sehir.carp(x, z, 1.6)) continue;
      const d = deniz + (rast(i + 90) - 0.5) * 0.3; sm.push([x, y - 0.06 - rast(i) * 0.12, z, rast(i) * 6, 0.95 + rast(i + 9) * 0.1]); engel.push([x, z, 0, 0, 0.08]);
      for (const s of [-1, 1]) { if (rast(i * 2 + s + 77) < 0.1) continue; const dd = d + (rast(i * 3 + s) - 0.5) * 0.25, X = x + Math.cos(d) * s * 0.72 + Math.sin(d) * 0.2, Z = z - Math.sin(d) * s * 0.72 + Math.cos(d) * 0.2, Yy = sehir.yer(X, Z) + 0.02; sz.push([X, Yy, Z, dd]); engel.push([X, Z, Math.sin(dd) * 0.5, Math.cos(dd) * 0.5, 0.25]); if (rast(i * 5 + s + 20) < 0.55) hv.push([X, Yy, Z, dd, 1, HAV[(rast(i * 7 + s) * 8) | 0]]); } }
    dizi(hasir(), cift, sm); dizi(sezlong(), mat, sz); dizi(havlu(), boyali, hv, false);
    for (let q = 0; q < 26; q++) { const [x, z] = W(k.alan[0] + rast(q + 1) * (k.alan[1] - k.alan[0]), 24 + rast(q + 2) * 24), y = sehir.yer(x, z); if (y < -0.35 || y > 1.3 || sm.some((t) => Math.hypot(t[0] - x, t[2] - z) < 1.9)) continue; insan.push({ kim: (rast(q + 61) * 97) | 0, x, y: y + 0.03, z, yon: rast(q + 5) * 6.28, faz: rast(q), boy: 0.95 + rast(q + 9) * 0.08, hiz: 0, dur: true, kosu: 0 }); }

    // Kafe: koyu kırma çatı, üstünde çekme tente kirişleri
    const e = k.kafe.en / 2 + 0.5, d = k.kafe.der / 2 + 0.5, H = k.kafe.boy, cati = [], V = (u, y, v) => { const [x, z] = W(u, v); return [x, TY + y, z]; }, yuz = (...q) => { for (let j = 2; j < q.length; j++) cati.push(...V(...q[0]), ...V(...q[j - 1]), ...V(...q[j])); };
    const A = [-e, H, -d], B = [e, H, -d], CC = [e, H, d], DD = [-e, H, d], m0 = [-e + d, H + 1.5, 0], m1 = [e - d, H + 1.5, 0]; yuz(A, B, m1, m0); yuz(CC, DD, m0, m1); yuz(B, CC, m1); yuz(DD, A, m0);
    const cg = R(ucgen(cati), "#484b49"); g.add(Object.assign(new THREE.Mesh(cg, cift), { castShadow: true, receiveShadow: true }));
    const P = [], ck = (p, q, r, c) => P.push(cubuk(V(...p), V(...q), r, r, c, 6));
    for (const [p, q] of [[A, B], [B, CC], [CC, DD], [DD, A]]) ck(p, q, 0.09, "#33383a"); ck(m0, m1, 0.09, "#6a6f5a");
    for (let u = -e + 2; u < e - 1; u += 3.4) { ck([u, H + 0.1, -d + 0.4], [u, H + 1.9, -d + 0.4], 0.035, "#8e979b"); ck([u, H + 1.9, -d + 0.4], [u, H + 1.9, 1.2], 0.035, "#8e979b"); ck([u, H + 1.9, 1.2], [u, H + 1, 1.2], 0.035, "#8e979b"); }
    // Teraslar: orta kirişten iki yana inen bej tente, alçak korkuluk, masa ve koltuk
    const tn = [], ms = [], kl = [], zemin = [];
    k.kafe.teras.forEach(([u0, v0, u1, v1, boyuna], t) => {
      const n = Math.max(1, Math.round((boyuna ? v1 - v0 : u1 - u0) / 4.6)), h = 3.15, l = 2.45; const [zx, zz] = W((u0 + u1) / 2, (v0 + v1) / 2); zemin.push(R(kutu(u1 - u0 + 0.6, 0.5, v1 - v0 + 0.6), t ? "#5f6a60" : "#6b5342", zx, TY - 0.12, zz, 0, -a));
      for (let j = 0; j < n; j++) { const q = (b, c, y) => (boyuna ? [u0 + (u1 - u0) * c, y, v0 + ((v1 - v0) * (j + b)) / n] : [u0 + ((u1 - u0) * (j + b)) / n, y, v0 + (v1 - v0) * c]), N = 6, yy = (b) => l + (h - l) * (1 - Math.abs(b - 0.5) * 2) - Math.sin(Math.min(1, Math.abs(b - 0.5) * 2) * Math.PI) * 0.1;
        for (let w = 0; w < N; w++) { const b0 = 0.03 + (0.94 * w) / N, b1 = 0.03 + (0.94 * (w + 1)) / N, K = [q(b0, 0, yy(b0)), q(b1, 0, yy(b1)), q(b1, 1, yy(b1)), q(b0, 1, yy(b0))].map((z) => V(...z)); tn.push(...K[0], ...K[1], ...K[2], ...K[0], ...K[2], ...K[3]); }
        for (const c of [0, 1]) for (const b of [0.03, 0.97]) { const z = q(b, c, 0), K = V(...z); tn.push(...V(...q(b - 0.0, c, yy(b))), ...V(...q(0.5, c, h)), ...V(...q(b, c, yy(b) - 0.18))); if (c) { ck(z, q(b, c, l), 0.045, "#6f7678"); engel.push([K[0], K[2], 0, 0, 0.06]); } }
        ck(q(0.5, 0, h), q(0.5, 1, h), 0.07, "#8a8f90"); ck(q(0.5, 1, 0), q(0.5, 1, h), 0.055, "#6f7678"); ck(q(0.03, 1, l), q(0.97, 1, l), 0.03, "#8a8f90"); }
      for (let x = u0 + 1.3; x < u1 - 0.8; x += 2.7) for (let y = v0 + 1.5; y < v1 - 0.8; y += 2.7) { const [X, Z] = W(x, y), r = rast(x * 3 + y); ms.push([X, TY + 0.13, Z, -a]); engel.push([X, Z, 0, 0, 0.42]); for (let w = 0; w < 4; w++) { const b = -a + w * 1.5708 + (rast(x + y * 7 + w) - 0.5) * 0.3; if (rast(r * 90 + w) > 0.12) kl.push([X - Math.sin(b) * 0.82, TY + 0.13, Z - Math.cos(b) * 0.82, b]); } }
      // Korkuluk: deniz ve doğu kenarı
      for (const [p, q] of [[[u0, v1], [u1, v1]], [[u1, v0], [u1, v1]]]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.round(L / 1.5); ck([p[0], 1.05, p[1]], [q[0], 1.05, q[1]], 0.03, "#e4e5e2"); ck([p[0], 0.25, p[1]], [q[0], 0.25, q[1]], 0.02, "#e4e5e2"); for (let w = 0; w <= m; w++) { const U = p[0] + ((q[0] - p[0]) * w) / m, Vv = p[1] + ((q[1] - p[1]) * w) / m; ck([U, 0.1, Vv], [U, 1.05, Vv], 0.022, "#e4e5e2"); } if (p[1] !== q[1]) continue; for (let w = 0; w < L - 2; w += 2) { const [X, Z] = W(p[0] + w + 1, v1); engel.push([X, Z, C, S, 0.06]); } }
    });
    const tm = new THREE.Mesh(R(ucgen(tn), "#d9b08a"), tente); tm.castShadow = tm.receiveShadow = true; g.add(tm);
    const pm = new THREE.Mesh(mergeGeometries([...P, ...zemin]), mat); pm.castShadow = pm.receiveShadow = true; g.add(pm); dizi(masa(), mat, ms); dizi(koltuk(), mat, kl);
    for (const [u, v, s] of k.zakkum) { const [x, z] = W(u, v), m = new THREE.Mesh(zakkum(s), cift); m.position.set(x, sehir.yer(x, z), z); m.rotation.y = -a; m.castShadow = m.receiveShadow = true; g.add(m); for (const q of [-1.8, 0, 1.8]) engel.push([x + q * s * C, z + q * s * S, 0, 0, 1.1 * s]); }

    // İskele dibindeki kaya dolgu
    const ky = [], KR = ["#6d675e", "#5a554e", "#7c756a", "#4c4843"]; let n = 0; for (let j = 1; j < k.kaya.length; j++) { const [p, q] = [k.kaya[j - 1], k.kaya[j]], L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let s = 0; s < L; s += 0.42, n++) { const yan = (rast(n) - 0.5) * 5, x = p[0] + ((q[0] - p[0]) * s) / L - ((q[1] - p[1]) / L) * yan, z = p[1] + ((q[1] - p[1]) * s) / L + ((q[0] - p[0]) / L) * yan, r = 0.45 + rast(n + 300) ** 2 * 0.75; ky.push([x, Math.max(-0.5, sehir.yer(x, z)) + r * 0.12 + Math.max(0, 1 - Math.abs(yan) / 2.5) * 0.5, z, rast(n + 50) * 6.28, [r, r * (0.7 + rast(n + 70) * 0.4), r * (0.8 + rast(n + 80) * 0.5)], KR[n % 4]]); engel.push([x, z, 0, 0, r * 0.7]); } }
    dizi(kaya(), tas, ky);
    scene.add(g); sehir.engelEkle(engel); liste.push({ g, semsiye: sm.length, sezlong: sz.length, guncelle(x, z) { const v = sehir.kamera?.position; if (v) { x = v.x; z = v.z; } g.visible = Math.hypot(cx - x, cz - z) < 650; } });
  }
  return Object.assign(liste, { insan });
}
