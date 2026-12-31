// Şehir: gerçek Samsun haritası 400 metrelik parçalar hâlinde oyuncunun çevresinde kurulur
import * as THREE from "three";
import { diziMalzeme } from "./doku.js";
import { doku, rng } from "./ortak.js";
import { orman, kayisi } from "./agac.js";

const al = (yol, tur) => fetch(`/harita/${yol}`).then((r) => { if (!r.ok) throw new Error(yol + " " + r.status); return r[tur](); });
// Sıva ve süs renkleri Atakum fotoğraflarından: krem, bej, açık gri, beyaz; kat silmesi ve balkonda tuğla kırmızısı, mavi, koyu gri, kahve
const SIVA = [[0.97, 0.93, 0.84], [0.93, 0.88, 0.78], [0.88, 0.82, 0.72], [0.86, 0.87, 0.88], [0.93, 0.93, 0.92], [0.98, 0.98, 0.97], [0.74, 0.75, 0.77], [0.95, 0.86, 0.74], [0.84, 0.88, 0.93], [0.98, 0.97, 0.94]];
const SUS = [[0.95, 0.94, 0.91], [0.62, 0.27, 0.22], [0.36, 0.45, 0.68], [0.36, 0.37, 0.4], [0.52, 0.38, 0.29], [0.95, 0.94, 0.91], [0.72, 0.36, 0.28], [0.55, 0.57, 0.6]];

export async function sehirKur(scene, { yari = 3, golge = true } = {}) {
  const [M, ham] = await Promise.all([al("sehir.json", "json"), al("yukseklik.bin", "arrayBuffer")]);
  const { T, G, GX, GZ, W, H } = M, h = new Int16Array(ham);
  const var_ = new Set(M.parca);

  /** Zemin yüksekliği: çizilen üçgenlerle birebir aynı yüzey */
  function yer(x, z) {
    const u = Math.max(0, Math.min(W - 1.001, (x - GX) / G)), v = Math.max(0, Math.min(H - 1.001, (z - GZ) / G));
    const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * W + i;
    const p = h[k], q = h[k + 1], r = h[k + W], s = h[k + W + 1];
    return (a + b <= 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b)) / 10;
  }

  // ---- Malzemeler ----
  const foto = new THREE.TextureLoader().load("/harita/zemin.jpg");
  foto.colorSpace = THREE.SRGBColorSpace;
  foto.anisotropy = 8;
  const ayrinti = doku("cimen_renk"), kare = { value: new THREE.Vector4() };
  const zeminMat = (uzak) => {
    const m = new THREE.MeshStandardMaterial({ map: foto, roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uAyrinti = { value: ayrinti };
      s.uniforms.uKare = kare;
      s.vertexShader = "varying vec3 vDunya;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vDunya = (modelMatrix * vec4(position, 1.)).xyz;");
      s.fragmentShader = "varying vec3 vDunya; uniform sampler2D uAyrinti; uniform vec4 uKare;\n" + s.fragmentShader.replace("#include <map_fragment>", `
        ${uzak ? "if (vDunya.x > uKare.x && vDunya.x < uKare.y && vDunya.z > uKare.z && vDunya.z < uKare.w) discard;" : ""}
        vec3 uydu = texture2D(map, vMapUv).rgb;
        vec3 ot = texture2D(uAyrinti, vDunya.xz * .31).rgb;
        float ol = dot(ot, vec3(.333)), yakin = 1. - smoothstep(60., 420., length(vViewPosition));
        // Uydu renkleri koyu ve soluktur: biraz açılır, yakında toprak ve ot dokusu eklenir
        uydu = uydu * vec3(.74, .76, .74);
        // 10 m'lik pikselde çatı kırmızısı ve gölge zemine bulaşır: kırmızı fazlası alınır, dip aydınlatılır
        float par = dot(uydu, vec3(.3, .55, .15)); uydu = mix(uydu, par * vec3(1.06, 1., .84), smoothstep(1.12, 1.5, uydu.r / max(uydu.g, .01))); uydu = max(uydu, vec3(.055, .068, .036) + uydu * .55);
        float yesil = smoothstep(-.02, .018, uydu.g - max(uydu.r, uydu.b) * .97), pay = clamp(ol / .13, .35, 2.1);
        // Yakında uydunun bulanık rengi yerine yeşil alanda çimen, binalar arasında sıkışmış toprak ve beton
        vec3 cim = vec3(.115, .165, .055) * pay, beton = mix(vec3(.19, .19, .15), uydu, .3) * mix(1., pay, .5);
        diffuseColor.rgb = mix(uydu, mix(beton, cim, yesil), yakin * .8);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .285, .225) * mix(1., pay, .25) * mix(.55, 1., smoothstep(.05, .35, vDunya.y)), smoothstep(.95, .55, vDunya.y));`);
    };
    m.customProgramCacheKey = () => "zemin" + uzak;
    return m;
  };
  const matZemin = zeminMat(false), matUzak = zeminMat(true);
  const [matBina, matYol] = await Promise.all([diziMalzeme("bina"), diziMalzeme("yol", { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })]);
  const uvOf = (x, z) => [(x - M.uv.x0) / (M.uv.x1 - M.uv.x0), 1 - (z - M.uv.z0) / (M.uv.z1 - M.uv.z0)];

  function zemin(x0, z0, adim, nx, nz, mat) {
    const p = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), ix = [];
    for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) {
      const x = x0 + i * adim, z = z0 + j * adim;
      p.set([x, h[Math.min(H - 1, Math.round((z - GZ) / G)) * W + Math.min(W - 1, Math.round((x - GX) / G))] / 10, z], k * 3);
      uv.set(uvOf(x, z), k * 2);
      if (i < nx && j < nz) ix.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  }
  // Uzak tepeler: 100 m aralıklı, yakın parçaların olduğu yerde çizilmez. 16 parçaya bölünür ki görünmeyen elensin
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    const nx = Math.floor((W - 1) / 4 / 4), nz = Math.floor((H - 1) / 4 / 4);
    const m = zemin(GX + a * nx * 100, GZ + b * nz * 100, 100, a === 3 ? (W - 1) / 4 - 3 * nx : nx, b === 3 ? (H - 1) / 4 - 3 * nz : nz, matUzak);
    m.receiveShadow = false;
    scene.add(m);
  }

  matYol.color.setScalar(2);
  // ---- Kaba ağ biriktirici ----
  const ag = () => ({ p: [], n: [], d: [], k: [], c: [], ix: [] });
  function bitir(o, mat) {
    const g = new THREE.BufferGeometry(), kat2 = mat === matYol ? 2 : 1; // açık renk kaplama için yol tonları 2'ye kadar
    // Köşe başına 48 yerine 32 bayt; ekran kartına geçince ana bellekteki kopya bırakılır
    const n = o.k.length, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), K = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { K[i * 4] = o.k[i]; for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, o.n[i * 3 + k])) * 127); C[i * 4 + k] = Math.round(Math.max(0, Math.min(1, o.c[i * 3 + k] / kat2)) * 255); } C[i * 4 + 3] = 255; }
    const birak = function () { this.array = null; };
    for (const [ad, d, b, nor] of [["position", new Float32Array(o.p), 3], ["normal", N, 4, true], ["doku", new Float32Array(o.d), 2], ["kat", K, 4], ["color", C, 4, true]]) { const q = new THREE.BufferAttribute(d, b, !!nor); if (ad === "position") g.setAttribute(ad, q); else g.setAttribute(ad, q.onUpload(birak)); }
    g.setIndex(o.ix);
    return new THREE.Mesh(g, mat);
  }
  function nokta(o, x, y, z, nx, ny, nz, u, v, kat, c) {
    o.p.push(x, y, z); o.n.push(nx, ny, nz); o.d.push(u, v); o.k.push(kat); o.c.push(c[0], c[1], c[2]);
    return o.p.length / 3 - 1;
  }

  // ---- Binalar ----
  const nearRoadYan = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) < 90; // çok uzun cephelerde balkon modeli yok
  const ATAKUM = -2500; // çatı katı, baca ve kat silmesi yalnız Atakum'da
  function bina(o, veri, r, tabela, X, Z, balkon) {
    const [kod, boy, alt, ust] = veri, tip = kod % 10, n = (veri.length - 5) / 2, P = [];
    for (let i = 0; i < n; i++) P.push([veri[5 + i * 2], veri[6 + i * 2]]);
    const y0 = alt - 1, top = ust + boy, s = SIVA[(r() * SIVA.length) | 0], t = 0.78 + r() * 0.2, c = tip === 3 ? [0.95, 0.95, 0.95] : tip === 2 ? [0.8 * t + 0.1, 0.85 * t, 0.9 * t] : s.map((v) => v * t);
    const zar = r(), kat = tip === 3 ? 4 : tip === 2 ? 2 : zar < 0.4 ? 1 : zar < 0.5 ? 0 : zar < 0.72 ? 8 : 9, dip = c.map((v) => v * 0.74), bt = SUS[(r() * SUS.length) | 0], silme = X < ATAKUM && tip < 2 && boy > 8 && r() < 0.6, isyeri = Math.floor(kod / 10) % 10 === 1;
    const kay = kat === 9 ? ((r() * 2) | 0) / 2 : ((r() * 4) | 0) / 4;
    let yol = (r() * 4) | 0;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.05) continue;
      const nx = dz / L, nz = -dx / L, goz = Math.max(1, Math.round(L / 3.2)) / 4; // pencereler köşede kesilmez
      const bas = (k) => (k < 4 || k > 7 ? kay : 0); // pencere sütunları binadan binaya kayar
      const yuz = (ya, yb, va, vb, k, renk, en = goz, altR = renk) => { const u = bas(k), q = nokta(o, a[0], ya, a[1], nx, 0, nz, u + en, va, k, altR); nokta(o, b[0], ya, b[1], nx, 0, nz, u, va, k, altR); nokta(o, b[0], yb, b[1], nx, 0, nz, u, vb, k, renk); nokta(o, a[0], yb, a[1], nx, 0, nz, u + en, vb, k, renk); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); };
      // Her cephe kendi önündeki zemine oturur; yokuş aşağı cephede kat sayısı artar, beton blok kalmaz
      const ya = yer(a[0] + X, a[1] + Z), yb = yer(b[0] + X, b[1] + Z), yMin = Math.min(ya, yb), yMax = Math.max(ya, yb);
      const dukkan = isyeri && boy > 3.4 && tabela.some((q) => { const s = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L; return s > -0.5 && s < L + 0.5 && Math.abs((q[0] - a[0]) * nx + (q[1] - a[1]) * nz) < 0.5; });
      let taban = dukkan ? yMax + 3.3 : yMin;
      if (dukkan) { const sira = ((yol += 1) % 4) * 0.25; yuz(yMax, taban, sira + 0.002, sira + 0.248, 3, [1, 1, 1]); }
      const ks = Math.max(1, Math.round((top - taban) / 3.05)), kh = (top - taban) / ks;
      if (top - taban > 1) yuz(taban, top, 0, tip === 2 || tip === 3 ? (top - taban) / 12.2 : ks / 4, kat, c, goz, dukkan ? c : dip);
      // Subasman: zemini izleyen, duvardan 5 cm taşan ince şerit
      { const e = 0.05, h1 = dukkan ? yMax + 0.02 : ya + 0.42, h2 = dukkan ? yMax + 0.02 : yb + 0.42, k1 = [0.5, 0.49, 0.47], k2 = [0.82, 0.81, 0.78], q = nokta(o, a[0] + nx * e, ya - 0.7, a[1] + nz * e, nx, 0, nz, L / 4, 0, 6, k1); nokta(o, b[0] + nx * e, yb - 0.7, b[1] + nz * e, nx, 0, nz, 0, 0, 6, k1); nokta(o, b[0] + nx * e, h2, b[1] + nz * e, nx, 0, nz, 0, 0.28, 6, k2); nokta(o, a[0] + nx * e, h1, a[1] + nz * e, nx, 0, nz, L / 4, 0.28, 6, k2); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); }
      // Kat silmesi: döşeme hizasında duvardan 7 cm taşan renkli bant
      if (silme && L > 4) for (let f = 1; f <= ks; f++) { const e = 0.07, y1 = taban + f * kh - (f === ks ? 0.34 : 0.16), y2 = taban + f * kh + 0.06, q = nokta(o, a[0] + nx * e, y1, a[1] + nz * e, nx, 0.05, nz, 0.3, 0.1, 4, bt); nokta(o, b[0] + nx * e, y1, b[1] + nz * e, nx, 0.05, nz, 0.4, 0.1, 4, bt); nokta(o, b[0] + nx * e, y2, b[1] + nz * e, nx, 0.05, nz, 0.4, 0.13, 4, bt); nokta(o, a[0] + nx * e, y2, a[1] + nz * e, nx, 0.05, nz, 0.3, 0.13, 4, bt); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); }
      // Üç boyutlu balkonlar: dokudaki balkon gözlerinin önüne
      if ((kat === 1 || kat === 8) && tip < 2 && L > 5.5 && nearRoadYan(a, b)) { const gs = Math.round(goz * 4), en = L / gs; for (let i = 0; i < gs; i++) if ((kay * 4 + i) % 2) for (let f = dukkan ? 0 : 1; f < ks; f++) balkon.push(b[0] - (dx / L) * (i + 0.5) * en, taban + f * kh, b[1] - (dz / L) * (i + 0.5) * en, Math.atan2(nx, nz), en * 0.94, kat === 8 ? 1 : 0, bt); }
    }
    const alan = Math.abs(THREE.ShapeUtils.area(P.map((p) => new THREE.Vector2(...p))));
    const cati = Math.floor(kod / 1000), zarC = r(); // çatı rengi biliniyorsa biçimi ona uyar
    if (n === 4 && tip < 2 && (cati ? cati === 1 && alan < 900 : alan < 700 && (tip === 1 || zarC < 0.7))) {
      // Kırma kiremit çatı, saçağı duvardan taşar
      const m = [(P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4];
      let Q = P.map((p) => { const dx = p[0] - m[0], dz = p[1] - m[1], L = Math.hypot(dx, dz) || 1; return [p[0] + (dx / L) * 0.7, p[1] + (dz / L) * 0.7]; });
      const uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (uz(Q[0], Q[1]) < uz(Q[1], Q[2])) Q = [Q[1], Q[2], Q[3], Q[0]];
      const [A, B, C, D] = Q, en = uz(B, C), boyu = uz(A, B), k = Math.min(0.5, (en * 0.5) / boyu), yy = top + en * 0.24, orta = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], K1 = orta(A, D), K2 = orta(B, C);
      const R1 = [K1[0] + (K2[0] - K1[0]) * k, K1[1] + (K2[1] - K1[1]) * k], R2 = [K2[0] + (K1[0] - K2[0]) * k, K2[1] + (K1[1] - K2[1]) * k];
      const tn = [0.85 + r() * 0.3, 0.8 + r() * 0.25, 0.78 + r() * 0.2], egim = Math.hypot(en / 2, en * 0.24) / 3;
      const yuz = (a, b, ...tepe) => {
        const ax = b[0] - a[0], az = b[1] - a[1], L = Math.hypot(ax, az) || 1, nx = (az / L) * 0.43, nz = (-ax / L) * 0.43, f = (p) => ((p[0] - a[0]) * ax + (p[1] - a[1]) * az) / L / 3;
        const q = nokta(o, a[0], top - 0.12, a[1], nx, 0.9, nz, 0, 0, 5, tn); nokta(o, b[0], top - 0.12, b[1], nx, 0.9, nz, L / 3, 0, 5, tn);
        for (const p of tepe) nokta(o, p[0], yy, p[1], nx, 0.9, nz, f(p), egim, 5, tn);
        o.ix.push(q, q + 2, q + 1); if (tepe.length > 1) o.ix.push(q, q + 3, q + 2);
      };
      yuz(A, B, R2, R1); yuz(C, D, R1, R2); yuz(B, C, R2); yuz(D, A, R1);
      const s0 = Q.map((p) => nokta(o, p[0], top - 0.13, p[1], 0, -1, 0, 0, 0, 6, [0.9, 0.88, 0.85]));
      o.ix.push(s0[0], s0[1], s0[2], s0[0], s0[2], s0[3]); // saçak altı
    } else {
      const v = P.map((p) => new THREE.Vector2(p[0], p[1])), q = o.p.length / 3, cc = [tip === 2 ? [0.95, 0.97, 1] : [0.9, 0.88, 0.84], [1, 0.86, 0.8], [0.9, 0.88, 0.84], [1, 1, 1], [0.5, 0.8, 1], [0.5, 0.78, 0.58], [0.42, 0.4, 0.4]][cati], kc = cati === 1 ? 5 : cati === 3 ? 4 : 6, bc = cati === 1 ? 3 : 9;
      for (const p of P) nokta(o, p[0], top, p[1], 0, 1, 0, p[0] / bc, p[1] / bc, kc, cc);
      for (const f of THREE.ShapeUtils.triangulateShape(v, [])) { const [a, b, c2] = f, s2 = (P[b][0] - P[a][0]) * (P[c2][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c2][0] - P[a][0]); s2 > 0 ? o.ix.push(q + a, q + c2, q + b) : o.ix.push(q + a, q + b, q + c2); }
    }
    if (tip === 3) cami(o, P, top, alt, alan);
    if (X < ATAKUM && tip < 2 && boy > 8 && alan > 110 && alan < 1100) {
      const m = P.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), kapa = (Q, y1, y2, k, renk, us) => { Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L, g = k === kat ? Math.max(1, Math.round(L / 3.2)) / 4 : L / 4, q = nokta(o, a[0], y1, a[1], nx, 0, nz, g, 0, k, renk); nokta(o, b[0], y1, b[1], nx, 0, nz, 0, 0, k, renk); nokta(o, b[0], y2, b[1], nx, 0, nz, 0, 0.25, k, renk); nokta(o, a[0], y2, a[1], nx, 0, nz, g, 0.25, k, renk); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); }); const q = o.p.length / 3; for (const p of Q) nokta(o, p[0], y2, p[1], 0, 1, 0, p[0] / 9, p[1] / 9, 6, us); for (let i = 1; i < Q.length - 1; i++) o.ix.push(q, q + i + 1, q + i); };
      const kirma = n === 4 && (cati === 1 || (!cati && zarC < 0.7)), z2 = r();
      if (n === 4 && !kirma && z2 < 0.6) kapa(P.map((p) => [m[0] + (p[0] - m[0]) * 0.74, m[1] + (p[1] - m[1]) * 0.74]), top - 0.05, top + 2.75, kat, z2 < 0.3 ? c : [0.5, 0.51, 0.53], [0.8, 0.79, 0.77]); // çekme çatı katı
      for (let i = 0, B2 = kirma ? 2 : 1; i < B2; i++) { const p = P[(i * 2 + 1) % n], x = p[0] + (m[0] - p[0]) * 0.42, z = p[1] + (m[1] - p[1]) * 0.42, e = 0.38; kapa([[x - e, z - e], [x + e, z - e], [x + e, z + e], [x - e, z + e]], top - 0.1, top + (kirma ? 3.2 : 3.9), 4, kirma ? [0.66, 0.34, 0.27] : [0.85, 0.84, 0.81], [0.4, 0.38, 0.36]); } // baca
    }
  }
  /** Dönel gövde: [yarıçap, yükseklik] halkaları */
  function donel(o, x, z, halka, kat, c, S = 14) {
    const q = o.p.length / 3;
    halka.forEach(([R, y], i) => {
      const [R0, y0] = halka[Math.max(0, i - 1)], [R1, y1] = halka[Math.min(halka.length - 1, i + 1)], dy = y1 - y0, dr = R1 - R0, L = Math.hypot(dy, dr) || 1;
      for (let s = 0; s <= S; s++) { const a = (s / S) * Math.PI * 2, C = Math.cos(a), N = Math.sin(a); nokta(o, x + C * R, y, z + N * R, (C * dy) / L, -dr / L, (N * dy) / L, (s / S) * 2, y / 12, kat, c); }
      if (i) for (let s = 0; s < S; s++) { const a = q + (i - 1) * (S + 1) + s, b = a + S + 1; o.ix.push(a, b, a + 1, a + 1, b, b + 1); }
    });
  }
  function cami(o, P, top, alt, alan) {
    const m = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), R = Math.min(11, Math.sqrt(alan) * 0.36), kubbe = [[R, top]];
    kubbe.push([R, top + 1.6]);
    for (let i = 1; i <= 7; i++) { const a = (i / 7) * Math.PI / 2; kubbe.push([Math.max(0.02, R * Math.cos(a)), top + 1.6 + R * 0.82 * Math.sin(a)]); }
    donel(o, ...m, kubbe, 7, [1, 1, 1], 22);
    const k = P[0], d = Math.hypot(k[0] - m[0], k[1] - m[1]) || 1, mx = k[0] + ((k[0] - m[0]) / d) * 1.2, mz = k[1] + ((k[1] - m[1]) / d) * 1.2, H = Math.max(20, R * 2.6 + 14), t = [0.98, 0.97, 0.94];
    donel(o, mx, mz, [[1.5, alt - 1], [1.5, alt + 5], [1.05, alt + 6.5], [0.95, alt + H * 0.68], [1.75, alt + H * 0.7], [1.75, alt + H * 0.74], [0.85, alt + H * 0.742], [0.8, alt + H * 0.84]], 4, t, 12);
    donel(o, mx, mz, [[1, alt + H * 0.84], [0.03, alt + H]], 7, [0.9, 0.95, 1], 12);
  }

  // ---- Yollar: zemine oturan şeritler, uçları yuvarlak ki kavşaklar kapansın ----
  const YAMA = 0.3, KAPLAMA = [0, [1.85, 1.62, 1.25], [0.72, 0.84, 0.88], [1.15, 0.78, 0.68]]; // krem, mavimsi gri, kırmızımsı parke
  function serit(o, y, X, Z, en, kalk, kat, ton, uc) {
    const p = y.p, N = p.length / 2, c = Array.isArray(ton) ? ton : [ton, ton, ton], pts = [];
    for (let i = 0; i < N; i++) { // 7 metrede bir nokta: yokuşta yol zemine gömülmez
      if (i) { const ax = p[i * 2 - 2], az = p[i * 2 - 1], bx = p[i * 2], bz = p[i * 2 + 1], L = Math.hypot(bx - ax, bz - az), k = Math.ceil(L / 5); for (let s = 1; s < k; s++) pts.push([ax + ((bx - ax) * s) / k, az + ((bz - az) * s) / k]); }
      pts.push([p[i * 2], p[i * 2 + 1]]);
    }
    let yol = 0, q0 = -1; const tas = y.c === 3 ? 1.6 : 4, B = kat === 3 ? tas : kat === 6 ? 4 : 12;
    const koy = (x, z, u, v) => nokta(o, x, yer(x + X, z + Z) + kalk, z, 0, 1, 0, u, v, kat, c);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], [x, z] = pts[i];
      if (i) yol += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      let gen = en / 2;
      if (i && i < pts.length - 1) { const e = Math.hypot(x - a[0], z - a[1]) || 1, co = ((x - a[0]) * dx + (z - a[1]) * dz) / e; gen /= Math.max(0.6, co); }
      const q = koy(x + dz * gen, z - dx * gen, kat === 3 ? en / tas : 1, yol / B); koy(x, z, kat === 3 ? en / tas / 2 : 0.5, yol / B); koy(x - dz * gen, z + dx * gen, 0, yol / B);
      if (q0 >= 0) o.ix.push(q0, q0 + 1, q, q, q0 + 1, q + 1, q0 + 1, q0 + 2, q + 1, q + 1, q0 + 2, q + 2);
      q0 = q;
    }
    if (uc) for (const [e, f] of [[pts[0], pts[1]], [pts.at(-1), pts.at(-2)]]) {
      if (!f) continue;
      const a0 = Math.atan2(e[1] - f[1], e[0] - f[0]), m = koy(e[0], e[1], YAMA, 0.7), n = 6;
      for (let s = 0; s <= n; s++) { const a = a0 - Math.PI / 2 + (s / n) * Math.PI; koy(e[0] + Math.cos(a) * en / 2, e[1] + Math.sin(a) * en / 2, YAMA + Math.cos(a) * 0.1, 0.7 + Math.sin(a) * 0.1); }
      for (let s = 0; s < n; s++) o.ix.push(m, m + s + 2, m + s + 1);
    }
  }

  /** Kaldırım: 14 cm yüksek, kenarında açık renk bordür taşı */
  function kaldirim(o, [en, ...p], X, Z) {
    const pts = []; for (let i = 0; i < p.length; i += 2) { if (i) { const ax = p[i - 2], az = p[i - 1], L = Math.hypot(p[i] - ax, p[i + 1] - az), k = Math.ceil(L / 6); for (let s = 1; s < k; s++) pts.push([ax + ((p[i] - ax) * s) / k, az + ((p[i + 1] - az) * s) / k]); } pts.push([p[i], p[i + 1]]); }
    let yol = 0, q0 = -1; const bc = [0.95, 0.94, 0.9], kc = [0.98, 0.97, 0.94];
    pts.forEach(([x, z], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; if (i) yol += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      const nx = dz, nz = -dx, v = yol / 4, y0 = yer(x + X, z + Z), y1 = yer(x + nx * en + X, z + nz * en + Z), g = 0.17, X2 = x + nx * g, Z2 = z + nz * g, X3 = x + nx * en, Z3 = z + nz * en;
      const q = nokta(o, x, y0 + 0.02, z, -nx, 0, -nz, 0, v, 8, [0.6, 0.59, 0.57]); nokta(o, x, y0 + 0.25, z, -nx, 0, -nz, 0.25, v, 8, bc); nokta(o, x, y0 + 0.25, z, 0, 1, 0, 0.3, v, 8, bc); nokta(o, X2, y0 + 0.26, Z2, 0, 1, 0, 0.6, v, 8, bc); nokta(o, X2, y0 + 0.26, Z2, 0, 1, 0, g / 4, v, 3, kc); nokta(o, X3, y1 + 0.26, Z3, 0, 1, 0, en / 4, v, 3, kc); nokta(o, X3, y1 + 0.26, Z3, nx, 0, nz, 0, v, 8, bc); nokta(o, X3, y1 - 0.15, Z3, nx, 0, nz, 0.3, v, 8, [0.6, 0.59, 0.57]);
      if (q0 >= 0) for (let k = 0; k < 8; k += 2) o.ix.push(q0 + k, q + k, q0 + k + 1, q0 + k + 1, q + k, q + k + 1);
      q0 = q;
    });
  }
  /** Sahil duvarı: 45 cm yüksek, 50 cm enli bazalt taş, üstü beton (fotoğraftan) */
  function duvar(o, p, X, Z) {
    const N = p.length / 2; let q0 = -1, yol = 0; const tas = [0.34, 0.36, 0.39], ust = [1.05, 1.03, 0.98];
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), x = p[i * 2], z = p[i * 2 + 1]; let dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1]; const L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L, e = 0.25, y = yer(x + X, z + Z); if (i) yol += Math.hypot(x - p[i * 2 - 2], z - p[i * 2 - 1]); const v = yol / 1.6;
      const q = nokta(o, x + nx * e, y - 0.5, z + nz * e, nx, 0, nz, 0, v, 3, tas); nokta(o, x + nx * e, y + 0.5, z + nz * e, nx, 0, nz, 0.62, v, 3, tas); nokta(o, x + nx * e, y + 0.5, z + nz * e, 0, 1, 0, 0, yol / 4, 8, ust); nokta(o, x - nx * e, y + 0.5, z - nz * e, 0, 1, 0, 0.2, yol / 4, 8, ust); nokta(o, x - nx * e, y + 0.5, z - nz * e, -nx, 0, -nz, 0.62, v, 3, tas); nokta(o, x - nx * e, y - 0.5, z - nz * e, -nx, 0, -nz, 0, v, 3, tas);
      if (q0 >= 0) for (let k = 0; k < 6; k += 2) o.ix.push(q0 + k, q0 + k + 1, q + k, q0 + k + 1, q + k + 1, q + k); q0 = q; }
  }
  /** Yaya geçidi: yolun enine 3,2 m */
  function gecit(o, [x, z, yon, w], X, Z) {
    const s = Math.sin(yon), c = Math.cos(yon), n = Math.ceil(w / 2.5), q = o.p.length / 3, e = w / 2 - 0.3;
    for (let i = 0; i <= n; i++) for (const b of [-1.6, 1.6]) { const a = -e + (2 * e * i) / n, px = x + s * b + c * a, pz = z + c * b - s * a; nokta(o, px, yer(px + X, pz + Z) + 0.145, pz, 0, 1, 0, (a + e) / 4, b > 0 ? 1 : 0, 9, [1, 1, 1]); }
    for (let i = 0; i < n; i++) { const k = q + i * 2; o.ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  }

  // İskele: su üstünde düz tabla, kenarında yan yüz ve ayaklar. Tabla yüksekliği ölçülmedi, 1,2 m kabul edildi
  const TABLA = 1.2;
  function iskeleKur(o, p, TABLA = 1.2, c = [0.78, 0.66, 0.52], dip = -5) {
    const P = []; for (let i = 0; i < p.length; i += 2) P.push(new THREE.Vector2(p[i], p[i + 1]));
    const q = o.p.length / 3; for (const v of P) nokta(o, v.x, TABLA, v.y, 0, 1, 0, v.x / 4, v.y / 4, c[0] > 1.9 ? 8 : 3, c);
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(P, [])) (P[b].x - P[a].x) * (P[d].y - P[a].y) - (P[b].y - P[a].y) * (P[d].x - P[a].x) > 0 ? o.ix.push(q + a, q + d, q + b) : o.ix.push(q + a, q + b, q + d);
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = a.distanceTo(b); if (L < 0.1) return; const nx = (b.y - a.y) / L, nz = -(b.x - a.x) / L, yuz = (x0, z0, x1, z1, y0, y1) => { const k = nokta(o, x0, y0, z0, nx, 0, nz, 0, 0, 8, [0.5, 0.43, 0.35]); nokta(o, x1, y0, z1, nx, 0, nz, 1, 0, 8, [0.5, 0.43, 0.35]); nokta(o, x1, y1, z1, nx, 0, nz, 1, 0.3, 8, c); nokta(o, x0, y1, z0, nx, 0, nz, 0, 0.3, 8, c); o.ix.push(k, k + 2, k + 1, k, k + 3, k + 2); };
      yuz(a.x, a.y, b.x, b.y, TABLA - 0.35, TABLA); for (let s = 1; s < L; s += 5) { const x = a.x + ((b.x - a.x) * s) / L, z = a.y + ((b.y - a.y) * s) / L, w = 0.15; yuz(x - (w * (b.x - a.x)) / L, z - (w * (b.y - a.y)) / L, x + (w * (b.x - a.x)) / L, z + (w * (b.y - a.y)) / L, dip, TABLA - 0.3); } });
  }
  /** Meydandaki gölgelik: uydudan yeri ve rengi okundu, yüksekliği tahmin (sahne 7 m, pergola 3 m) */
  function golgelik(o, [tur, ...p], X, Z) { const y = yer(p[0] + X, p[1] + Z); iskeleKur(o, p, y + (tur === 9 ? 7 : 3), tur === 9 ? [2, 2, 2] : [0.72, 0.42, 0.34], y); }
  /** Meydan, otopark, saha: üçgenlere bölünür, büyükler zemine otursun diye parçalanır */
  function alan(o, [tur, ...p], X, Z) {
    const P = [], kat = [3, 2, 5, 7, 5, 3, 2, 3, 3][tur], c = [[1.05, 1.03, 1], [0.82, 0.84, 0.84], [0.3, 0.6, 0.3], [0.78, 0.78, 0.75], [0.36, 0.62, 0.3], [1, 1, 1], [0.62, 0.8, 0.72], KAPLAMA[1], [1.85, 1.2, 0.95]][tur], kalk = [0.07, 0.065, 0.06, 0.035, 0.05, 0, 0.065, 0.07, 0.09][tur], olcek = tur === 1 || tur === 6 ? 12 : tur === 3 ? 3.4 : 5;
    for (let i = 0; i < p.length; i += 2) P.push(new THREE.Vector2(p[i], p[i + 1]));
    const koy = (v) => nokta(o, v.x, yer(v.x + X, v.y + Z) + kalk, v.y, 0, 1, 0, v.x / olcek, v.y / olcek, kat, c);
    const bol = (a, b, d, n) => {
      const e = [a.distanceTo(b), b.distanceTo(d), d.distanceTo(a)], m = Math.max(...e);
      if (m < 11 || !n) { const q = koy(a); koy(b); koy(d); (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) > 0 ? o.ix.push(q, q + 2, q + 1) : o.ix.push(q, q + 1, q + 2); return; }
      const [s, t, u] = m === e[0] ? [a, b, d] : m === e[1] ? [b, d, a] : [d, a, b], w = s.clone().add(t).multiplyScalar(0.5);
      bol(s, w, u, n - 1); bol(w, t, u, n - 1);
    };
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(P, [])) bol(P[a], P[b], P[d], 9);
  }

  // ---- Ağaçlar ----
  const turler = [orman(3, 9), orman(8, 7), kayisi(5, 6)].map((l) => l.map((q) => ({ geo: q.far || q.geo, mat: q.mat, depth: q.depth, shadow: q.shadow })));
  const BOYLAR = turler.map((t) => Math.max(...t.map((q) => { q.geo.computeBoundingBox(); return q.geo.boundingBox.max.y; })));
  function agaclar(kok, a, X, Z, r) {
    const l = turler.map(() => []), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < a.length; i += 3) {
      const olcu = a[i + 2] >= 3, tk = (r() * turler.length) | 0, s = olcu ? a[i + 2] / BOYLAR[tk] : (a[i + 2] === 2 ? 1.15 : 0.8) + r() * 0.5; // 3 ve üstü: uydudan ölçülen metre
      l[tk].push(M4.clone().compose(new THREE.Vector3(a[i], yer(a[i] + X, a[i + 1] + Z), a[i + 1]), Q.setFromAxisAngle(U, r() * 6.28), new THREE.Vector3(olcu ? s * 1.3 : s, olcu ? s : s * (0.9 + r() * 0.25), olcu ? s * 1.3 : s)));
    }
    const out = [];
    turler.forEach((t, k) => { if (l[k].length) for (const q of t) {
      const m = new THREE.InstancedMesh(q.geo, q.mat, l[k].length);
      l[k].forEach((x, i) => m.setMatrixAt(i, x));
      m.castShadow = !!q.shadow; m.receiveShadow = false;
      if (q.depth) m.customDepthMaterial = q.depth;
      m.computeBoundingSphere();
      kok.add(m); out.push(m);
    } });
    return out;
  }

  // ---- Parça akışı ----
  const parca = new Map(), sira = [];
  function kur(key, i, j, v) {
    const t = parca.get(key);
    if (!t || !v) return;
    const X = i * T, Z = j * T, r = rng(i * 7919 + j * 104729 + 13), B = ag(), Y = ag();
    t.balkon = [];
    for (const b of v.b) bina(B, b, r, v.s || [], X, Z, t.balkon);
    for (const q of v.k || []) kaldirim(Y, q, X, Z);
    for (const q of v.g || []) gecit(Y, q, X, Z);
    for (const q of v.d || []) duvar(Y, q, X, Z);
    for (const p of v.p) p[0] === 5 ? iskeleKur(Y, p.slice(1)) : p[0] > 8 ? golgelik(Y, p, X, Z) : alan(Y, p, X, Z);
    for (const y of v.y) {
      const [k, w] = [y.k, y.w];
      serit(Y, y, X, Z, w, k === 2 ? 0.08 : k === 0 ? 0.12 : 0.1, k === 3 ? 4 : y.b ? 2 : k === 2 || y.c === 3 ? 3 : y.s > 2 ? 1 : y.s === 2 ? 0 : 2, y.b ? [1.75, 1.05, 0.78] : y.c ? KAPLAMA[y.c] : k === 2 ? 1.08 : 1, true); // bisiklet yolu uyduda turuncu görünüyor
    }
    for (const p of v.r || []) serit(Y, { p }, X, Z, 3, 0.135, 6, 1, false);
    if (v.b.length) { const m = bitir(B, matBina); m.castShadow = m.receiveShadow = true; t.kok.add(m); }
    if (Y.ix.length) { const m = bitir(Y, matYol); m.receiveShadow = true; t.kok.add(m); }
    t.agac = agaclar(t.kok, v.a, X, Z, r);
    Object.assign(t, { veri: v, hazir: true });
    t.kok.updateMatrixWorld(true);
    olay.kur?.(t, key);
  }
  const olay = {};
  let ci = 1e9, cj = 1e9, bekleyen = 0;
  function guncelle(x, z) {
    const i = Math.floor(x / T), j = Math.floor(z / T);
    if (i !== ci || j !== cj) {
      ci = i; cj = j;
      kare.value.set((i - yari) * T, (i + yari + 1) * T, (j - yari) * T, (j + yari + 1) * T);
      for (const [k, t] of parca) if (Math.abs(t.i - i) > yari || Math.abs(t.j - j) > yari) {
        t.kok.traverse((o) => { if (o.isInstancedMesh) o.dispose(); else o.geometry?.dispose(); });
        scene.remove(t.kok);
        olay.sil?.(t, k);
        parca.delete(k);
      }
      const yeni = [];
      for (let a = -yari; a <= yari; a++) for (let b = -yari; b <= yari; b++) {
        const key = `${i + a}_${j + b}`, X = (i + a) * T, Z = (j + b) * T;
        if (parca.has(key) || X < GX || Z < GZ || X + T > GX + (W - 1) * G || Z + T > GZ + (H - 1) * G) continue;
        const kok = new THREE.Group();
        kok.position.set(X, 0, Z);
        const g = zemin(X, Z, G, T / G, T / G, matZemin);
        g.position.set(-X, 0, -Z);
        kok.add(g);
        scene.add(kok);
        kok.updateMatrixWorld(true);
        parca.set(key, { i: i + a, j: j + b, kok, hazir: !var_.has(key) });
        if (var_.has(key)) yeni.push([Math.hypot(a, b), key, i + a, j + b]);
      }
      yeni.sort((a, b) => a[0] - b[0]);
      for (const [, key, a, b] of yeni) { bekleyen++; al(key + ".json", "json").then((v) => sira.push([key, a, b, v])).catch((e) => console.error(e.message)).finally(() => bekleyen--); }
    }
    if (sira.length) kur(...sira.shift()); // karede en çok bir parça
    // Uzak ağaçlar çizilmez
    for (const t of parca.values()) if (t.agac) { const d = Math.hypot((t.i + 0.5) * T - x, (t.j + 0.5) * T - z); for (const m of t.agac) { m.visible = d < 950; m.castShadow = d < 420; } }
  }

  // ---- Sorgular ----
  const yanlar = function* (x, z, R) { for (let a = Math.floor((x - R) / T); a <= Math.floor((x + R) / T); a++) for (let b = Math.floor((z - R) / T); b <= Math.floor((z + R) / T); b++) { const t = parca.get(`${a}_${b}`); if (t?.veri) yield t; } };
  /** En yakın yol: { d, ad, x, z, yon, w, k } */
  function yol(x, z, R = 60, arac = false) {
    let en = null;
    for (const t of yanlar(x, z, R)) for (const y of t.veri.y) {
      if (arac && y.k > 1) continue;
      for (let i = 2, p = y.p; i < p.length; i += 2) {
        const ax = p[i - 2] + t.i * T, az = p[i - 1] + t.j * T, dx = p[i] + t.i * T - ax, dz = p[i + 1] + t.j * T - az, s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), X = ax + dx * s, Z = az + dz * s, d = Math.hypot(x - X, z - Z);
        if (d < R && (!en || d < en.d)) en = { d, ad: M.adlar[y.n] || "", x: X, z: Z, yon: Math.atan2(dx, dz), w: y.w, k: y.k };
      }
    }
    return en;
  }
  /** Daireyi binalardan dışarı iter; çarpma varsa yüzey yönünü verir */
  function carp(x, z, R, tek) {
    let sonuc = null;
    for (const t of tek ? [tek] : yanlar(x, z, 40)) {
      const lx = x - t.i * T, lz = z - t.j * T;
      for (const b of t.veri.b) {
        const n = b.length;
        if (Math.abs(b[5] - lx) > 160 || Math.abs(b[6] - lz) > 160) continue;
        let ic = false, en = 1e9, nx = 0, nz = 0;
        for (let i = 5, j = n - 2; i < n; j = i, i += 2) {
          const ax = b[j], az = b[j + 1], bx = b[i], bz = b[i + 1];
          if (az > lz !== bz > lz && lx < ((bx - ax) * (lz - az)) / (bz - az) + ax) ic = !ic;
          const dx = bx - ax, dz = bz - az, s = Math.max(0, Math.min(1, ((lx - ax) * dx + (lz - az) * dz) / (dx * dx + dz * dz || 1))), ex = lx - ax - dx * s, ez = lz - az - dz * s, d = Math.hypot(ex, ez);
          if (d < en) { en = d; nx = ex / (d || 1); nz = ez / (d || 1); }
        }
        if (ic) { nx = -nx; nz = -nz; }
        const it = ic ? en + R : R - en;
        if (it > 0 && (!sonuc || it > sonuc.it)) sonuc = { it, nx, nz };
      }
    }
    return sonuc;
  }
  /** Tramvay rayına uzaklık R'den az mı */
  const rayda = (x, z, R) => { for (const t of yanlar(x, z, R)) for (const p of t.veri.r || []) for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2] + t.i * T, az = p[i - 1] + t.j * T, dx = p[i] + t.i * T - ax, dz = p[i + 1] + t.j * T - az, s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * s, z - az - dz * s) < R) return true; } return false; };
  /** Yolun ve kaldırımın üst yüzeyi: tekerlek ve ayak buraya basar */
  const iskelede = (x, z) => { for (const t of yanlar(x, z, 200)) for (const p of t.veri.p) { if (p[0] !== 5) continue; const X = x - t.i * T, Z = z - t.j * T; let c = false; for (let i = 1, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > Z !== p[j + 1] > Z && X < ((p[j] - p[i]) * (Z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c) return true; } return false; };
  const yuzey = (x, z, y) => { if (yer(x, z) < TABLA && iskelede(x, z)) return TABLA; if (!y) return yer(x, z) + 0.03; const d = Math.abs((x - y.x) * Math.cos(y.yon) - (z - y.z) * Math.sin(y.yon)), e = y.w / 2, k = y.k > 1 ? 0 : y.w > 5 ? (y.k ? 1.6 : 2.4) : 0; return yer(x, z) + (d < e ? 0.12 : d < e + k ? 0.12 + 0.14 * Math.min(1, (d - e) / 0.2) : 0.03); };
  const semt = (x, z) => { let b = [1500, ""]; for (const [ad, a, c] of M.semt) { const d = Math.hypot(a - x, c - z); if (d < b[0]) b = [d, ad]; } return b[1]; };
  return { M, olay, yer, yuzey, iskelede, yol, rayda, carp, semt, guncelle, parca, mesgul: () => bekleyen + sira.length };
}
