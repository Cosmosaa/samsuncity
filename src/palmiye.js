// Yelpaze yapraklı palmiye (Washingtonia): Atatürk Bulvarı refüjünün ve sahil parkının fotoğraflarındaki tür
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng, wind, doku } from "./ortak.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
let H = 4.2; // gövde boyu; ağaç başına ölçekle 2,7-6 m olur. Sahildeki uzun boylularda 5,7
const renk = (c) => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
const YESIL = [renk("#66803a"), renk("#587432"), renk("#738a45")], UC = renk("#a9a063"), OLU = [renk("#a08457"), renk("#8a6e47"), renk("#b39a6b")], SAP = renk("#8b9150"), LIF = [renk("#6b4b33"), renk("#7d5a3d"), renk("#583d2a")];

/** Gövde: altta gri ve halkalı kabuk, dibi kalın */
function govde(yan, boy) {
  const p = [], n = [], u = [], ix = [];
  for (let i = 0; i <= boy; i++) {
    const t = i / boy, y = -0.25 + t * (H + 0.35), r = 0.185 + 0.13 * Math.exp(-t * 9) + (yan > 9 ? Math.sin(t * 57) * 0.004 : 0), e = Math.sin(t * 1.5) * 0.1;
    for (let j = 0; j <= yan; j++) { const a = (j / yan) * Math.PI * 2; p.push(e + Math.cos(a) * r, y, Math.sin(a) * r); n.push(Math.cos(a), 0, Math.sin(a)); u.push(j / yan, y * 0.75); if (i && j) { const k = i * (yan + 1) + j, m = k - yan - 1; ix.push(m - 1, k, m, m - 1, k - 1, k); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}

/** Tepe: canlı yelpazeler, altında sarkan kuru yaprak eteği ve eski sap dipleri. dilim: yaprak başına parmak sayısı */
function tepe(tohum, dilim, seyrek, etek) {
  const r = rng(tohum), P = [], N = [], C = [], S = [], M = V(0.1, H + 0.35, 0), ince = dilim > 20;
  const uc = (a, b, c, na, nb, nc, ca, cb, cc, sa, sb, sc) => { P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); N.push(...na, ...nb, ...nc); C.push(...ca, ...cb, ...cc); S.push(sa, sb, sc); };
  const kar = (a, b, t, k = 1) => [0, 1, 2].map((i) => (a[i] + (b[i] - a[i]) * t) * k);
  const yaprak = (a, el, sapB, R, olu, ton, inis = 0) => {
    const d = V(Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a)), yan = V(-Math.sin(a), 0, Math.cos(a)), dip = M.clone().addScaledVector(d, 0.1); dip.y -= olu ? 0.35 + inis : 0.1; if (inis) { dip.x += Math.cos(a) * 0.1; dip.z += Math.sin(a) * 0.1; }
    // Sap ucuna doğru ağırlıkla eğilir; ayası sapa göre biraz daha yatık durur
    const son = dip.clone().addScaledVector(d, sapB); son.y -= sapB * sapB * 0.1; const el2 = olu ? el - 0.1 : el - 0.32 - Math.max(0, 0.5 - el * 0.4) * 0.35, k = V(Math.cos(el2) * Math.cos(a), Math.sin(el2), Math.cos(el2) * Math.sin(a)), ust = yan.clone().cross(k).normalize(); if (ust.y < 0 && !olu) ust.negate();
    const disa = son.clone().sub(M).normalize(), yn = (q, w = 0.55) => { const v = q.clone().multiplyScalar(1 - w).addScaledVector(disa, w * 0.7).addScaledVector(UP, w * 0.5).normalize(); return [v.x, v.y, v.z]; };
    const n0 = yn(ust), sr = olu ? OLU[1] : SAP, g = ince ? 0.022 : 0.03, a0 = dip.clone().addScaledVector(yan, g * 1.6), a1 = dip.clone().addScaledVector(yan, -g * 1.6), b0 = son.clone().addScaledVector(yan, g * 0.7), b1 = son.clone().addScaledVector(yan, -g * 0.7);
    uc(a0, a1, b1, n0, n0, n0, sr, sr, sr, 0, 0, 0.2); uc(a0, b1, b0, n0, n0, n0, sr, sr, sr, 0, 0.2, 0.2);
    const ac = inis ? 0.5 : olu ? 0.95 : 2.25, h = (ac / dilim) * 1.04, katla = olu ? 0.55 : 0.2, tab = olu ? OLU[(r() * 3) | 0] : YESIL[(r() * 3) | 0], kuru = olu ? 1 : r() < 0.25 ? 0.75 : 0.35;
    const nok = (w, m, kal, sark) => { const v = son.clone().addScaledVector(k, Math.cos(w) * m).addScaledVector(yan, Math.sin(w) * m).addScaledVector(ust, Math.abs(Math.sin(w)) * m * katla + kal); v.y -= sark; return v; };
    for (let i = 0; i < dilim; i++) {
      const w = -ac + (i + 0.5) * 2 * h / 1.04, L = R * (0.8 + 0.2 * Math.cos(w * 0.75)) * (0.9 + r() * 0.16), dw = (r() - 0.5) * h * 0.7, sk = (olu ? 0.1 : (etek ? 0.3 : 0.12) + r() * 0.2) * R;
      const nl = ust.clone().addScaledVector(yan, -0.5), nr = ust.clone().addScaledVector(yan, 0.5), A = nok(w, 0.03, 0, 0), t1 = ton * (0.86 + r() * 0.26), c0 = kar(tab, SAP, 0.25, t1 * 0.75), c1 = kar(tab, tab, 0, t1), c2 = kar(tab, olu ? OLU[2] : UC, kuru, t1), s1 = 0.35, s2 = 0.7;
      const Bl = nok(w - h, L * 0.5, 0, sk * 0.06), Br = nok(w + h, L * 0.5, 0, sk * 0.06), Dl = nok(w - h * 0.42 + dw * 0.5, L * 0.8, 0, sk * 0.42), Dr = nok(w + h * 0.42 + dw * 0.5, L * 0.8, 0, sk * 0.42), E = nok(w + dw, L * 1.06, 0, sk * 1.25);
      if (ince) { // parmaklar ortasından katlı: ışık iki yüzde farklı kırılır
        const Bm = nok(w, L * 0.52, 0.02, sk * 0.06), Dm = nok(w + dw * 0.5, L * 0.8, 0.012, sk * 0.42), a1 = yn(nl, 0.4), a2 = yn(nr, 0.4);
        uc(A, Bl, Bm, a1, a1, a1, c0, c1, c1, 0.2, s1, s1); uc(A, Bm, Br, a2, a2, a2, c0, c1, c1, 0.2, s1, s1);
        uc(Bl, Dl, Dm, a1, a1, a1, c1, c1, c1, s1, s2, s2); uc(Bl, Dm, Bm, a1, a1, a1, c1, c1, c1, s1, s2, s1); uc(Bm, Dm, Dr, a2, a2, a2, c1, c1, c1, s1, s2, s2); uc(Bm, Dr, Br, a2, a2, a2, c1, c1, c1, s1, s2, s1);
        uc(Dl, E, Dm, a1, a1, a1, c1, c2, c1, s2, 1, s2); uc(Dm, E, Dr, a2, a2, a2, c1, c2, c1, s2, 1, s2);
      } else { const q = yn(ust); uc(A, Bl, Br, q, q, q, c0, c1, c1, 0.2, s1, s1); uc(Bl, E, Br, q, q, q, c1, c2, c1, s1, 1, s1); }
    }
  };
  const canli = seyrek ? 22 : 32, kuruS = seyrek ? 9 : 17;
  for (let i = 0; i < canli; i++) { const t = i / canli; yaprak(i * 2.39996 + r() * 0.3, 1.42 - t * (etek ? 2 : 1.75) + (r() - 0.5) * 0.16, (etek ? 0.95 : 0.75) + 0.45 * Math.sin(0.5 + t * 2), (0.78 + r() * 0.14) * (seyrek ? 1.12 : 1), false, 0.8 + 0.35 * (1 - t)); }
  for (let i = 0; i < kuruS; i++) yaprak(i * 2.39996 + 0.7 + r() * 0.4, (etek ? -1.12 : -0.95) - (i / kuruS) * 0.45 - r() * 0.1, 0.5 + r() * 0.35, 0.6 + r() * 0.2, true, 0.7 + r() * 0.35);
  // Budanmamış palmiye: kuru yapraklar gövdeye yapışık, kat kat aşağı sarkar
  if (etek) for (let i = 0, n = seyrek ? 14 : 40; i < n; i++) yaprak(i * 2.39996 + r() * 0.5, -1.28 - r() * 0.18, 0.18 + r() * 0.14, 0.5 + r() * 0.3, true, 0.9 + r() * 0.5, 0.05 + (i / n) * 0.6);
  // Eski sap dipleri: tepeye yakın gövdeyi örten çapraz lif
  if (!seyrek) for (let i = 0; i < 90; i++) { const t = i / 90, a = i * 2.39996, y = H - 1.15 + t * 1.35, rr = 0.19 + t * 0.05, d = V(Math.cos(a), 0, Math.sin(a)), s = V(-d.z, 0, d.x), o = V(0.1, y, 0).addScaledVector(d, rr - 0.03), c = LIF[i % 3], n = [d.x, 0.35, d.z], k = o.clone().addScaledVector(d, 0.09); k.y += 0.24; uc(o.clone().addScaledVector(s, 0.085), k, o.clone().addScaledVector(s, -0.085), n, n, n, c, kar(c, OLU[0], 0.7), c, 0, 0, 0); }
  const g = new THREE.BufferGeometry(); for (const [ad, d, b] of [["position", P, 3], ["normal", N, 3], ["color", C, 3], ["sal", S, 1]]) g.setAttribute(ad, new THREE.Float32BufferAttribute(d, b)); return g;
}

/** [{ geo, mat }] yakın ve uzak: gövde ve tepe ayrı malzeme */
export function palmiyeKur(etek) {
  H = etek ? 5.7 : 4.2;
  const kabuk = new THREE.MeshStandardMaterial({ map: doku("palmiye_renk"), normalMap: doku("palmiye_normal", false), roughness: 0.95, color: "#cfc6b8" });
  const yap = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  yap.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind; s.vertexShader = "attribute float sal; uniform float uWind;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float faz = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .23; transformed.x += sin(uWind * 1.4 + faz + position.z * 1.7) * .035 * sal; transformed.y += sin(uWind * 2.3 + faz + position.x * 2.1) * .03 * sal * sal; transformed.z += cos(uWind * 1.2 + faz + position.x * 1.3) * .03 * sal;`);
    // Yön arka yüzde çevrilmez; güneş arkadan vurunca yaprak içinden ışık geçirir
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal = normalize(vNormal);").replace("#include <lights_lambert_pars_fragment>", THREE.ShaderChunk.lights_lambert_pars_fragment.replace("vec3 irradiance = dotNL * directLight.color;", "vec3 irradiance = (dotNL * .85 + .1 + vec3(1.05, 1., .45) * pow(saturate(dot(-geometryViewDir, directLight.direction)), 3.) * .6) * directLight.color;"));
  };
  yap.customProgramCacheKey = () => "palmiye";
  return { yakin: [{ geo: govde(16, 40), mat: kabuk }, { geo: tepe(5, etek ? 24 : 30, false, etek), mat: yap }], uzak: [{ geo: govde(7, 6), mat: kabuk }, { geo: tepe(5, 11, true, etek), mat: yap }] };
}

/** Refüj çiti: siyah demir, iki yatay kayıt, uçları sivri çubuklar kemer gibi yükselir (Commons "Atakum.jpg"). 2 m'lik parça, +X yönünde */
export function citKur(uzak) {
  const l = [], kutu = (w, h, d, x, y, z = 0) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute("uv"); g.translate(x, y, z); l.push(g); }, kem = (x) => 0.72 + 0.2 * Math.sqrt(Math.max(0, 1 - x * x));
  kutu(0.1, 1.1, 0.1, -1, 0.45); if (!uzak) { const s = new THREE.ConeGeometry(0.08, 0.1, 4, 1).toNonIndexed(); s.deleteAttribute("uv"); s.rotateY(Math.PI / 4); s.translate(-1, 1.05, 0); l.push(s); }
  kutu(1.92, 0.035, 0.035, 0, 0.14); const n = uzak ? 6 : 12;
  for (let i = 0; i < n; i++) { const a = -0.96 + (i * 1.92) / n, b = a + 1.92 / n, y0 = kem(a), y1 = kem(b), L = Math.hypot(b - a, y1 - y0), g = new THREE.BoxGeometry(L + 0.01, 0.035, 0.035).toNonIndexed(); g.deleteAttribute("uv"); g.rotateZ(Math.atan2(y1 - y0, b - a)); g.translate((a + b) / 2, (y0 + y1) / 2, 0); l.push(g); if (!uzak) { const q = g.clone(); q.translate(0, -0.13, 0); l.push(q); } }
  const c = uzak ? 9 : 14; for (let i = 0; i < c; i++) { const x = -0.96 + ((i + 0.5) * 1.92) / c, h = kem(x) + 0.03; kutu(uzak ? 0.022 : 0.016, h, 0.016, x, h / 2 + 0.02); if (!uzak) { const s = new THREE.ConeGeometry(0.02, 0.09, 4, 1).toNonIndexed(); s.deleteAttribute("uv"); s.translate(x, h + 0.06, 0); l.push(s); } }
  const g = mergeGeometries(l), m = g.attributes.position.count, k = new THREE.Color("#1b1d1f"), a = new Float32Array(m * 3); for (let i = 0; i < m; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g;
}
