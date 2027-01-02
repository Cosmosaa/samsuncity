// Şehir: gerçek Samsun haritası 400 metrelik parçalar hâlinde oyuncunun çevresinde kurulur
import * as THREE from "three";
import { tabelaRenk, cerceve } from "./isyeri.js";
import { ilceKur, xz, SEHIR } from "./ilce.js";
import { diziMalzeme, KUM } from "./doku.js";
import { doku, rng } from "./ortak.js";
import { orman, kayisi, cam, yuvarlak, karacam, fistik, alcakCam } from "./agac.js";

const al = (yol, tur) => fetch(`/harita/${yol}`).then((r) => { if (!r.ok) throw new Error(yol + " " + r.status); return r[tur](); });
// İlçe kuralları (sıva ve süs renkleri, klima, bahçe...) ilce/*.json, fotoğraftan işlenen binalar veri/cephe/*.json
const kisa = (g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k.split("/").pop().slice(0, -5), v]));
const ilceBul = ilceKur(kisa(import.meta.glob("../ilce/*.json", { eager: true, import: "default" })));
import { simgeKur, yaziMesh } from "./simge.js";
const CEPHE = Object.values(import.meta.glob(["../veri/cephe/*.json", "../veri/simge/*.json"], { eager: true, import: "default" })).flatMap((c) => c.bina);

export async function sehirKur(scene, { yari = 3, golge = true } = {}) {
  const [M, ham] = await Promise.all([al("sehir.json", "json"), al("yukseklik.bin", "arrayBuffer")]);
  const { T, G, GX, GZ, W, H } = M, h = new Int16Array(ham);
  const var_ = new Set(M.parca);

  /** Zemin yüksekliği: çizilen üçgenlerle birebir aynı yüzey */
  const olay = {};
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
      s.uniforms.uKare = kare; s.uniforms.uYol = { value: matYol.userData.renk }; s.uniforms.uYolKab = { value: matYol.userData.kab };
      s.vertexShader = "varying vec3 vDunya;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vDunya = (modelMatrix * vec4(position, 1.)).xyz;");
      s.fragmentShader = "precision highp sampler2DArray; varying vec3 vDunya; uniform sampler2D uAyrinti; uniform sampler2DArray uYol, uYolKab; uniform vec4 uKare; float zYesil = 0., zKar = 0.;\n" + KUM + "\nvec3 iki(float kt, vec2 p, float k) { vec2 q = mat2(.8, .6, -.6, .8) * p * .83 + 3.7; return mix(texture(uYol, vec3(p, kt)).rgb, texture(uYol, vec3(q, kt)).rgb, k); }\nfloat gz(vec2 p){ return clamp((dot(texture2D(uAyrinti, p).rgb, vec3(.333)) - .05) * 6., 0., 1.); }\n" + s.fragmentShader.replace("#include <map_fragment>", `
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
        float gur = gz(vDunya.xz * .023) * .5 + gz(vDunya.zx * .19) * .5;
        yesil = smoothstep(.44, .56, yesil * .72 + gur * .42 - .02); // bulanık geçiş yerine düzensiz ama net çim sınırı
        // Gerçek çim ve otlu çakıl taramaları; iki farklı açıyla karışır ki tekrar göze batmasın
        float zg = smoothstep(.35, .65, gz(vDunya.xz * .061)); zKar = zg; zYesil = yesil; vec3 cim = iki(5., vDunya.xz * .4, zg) * vec3(.88, .98, .92) * (.78 + gur * .42); cim = mix(cim, dot(cim, vec3(.333)) * vec3(1.3, 1.12, .52) * 1.12, smoothstep(.55, .9, gz(vDunya.zx * .009)) * .4);
        vec3 beton = iki(4., vDunya.xz * .27, zg) * vec3(.92, .9, .88) * (.74 + gur * .4);
        float kumsal = smoothstep(2.7, 1.9, vDunya.y + gur * .5); if (kumsal > 0.) beton = mix(beton, kumRenk(uYol, vDunya, length(vViewPosition)) * vec3(.78, .78, .75), kumsal); // plaj çokgenleri arasında çakıl görünmez
        diffuseColor.rgb = mix(uydu, mix(beton, cim, yesil * (1. - kumsal)), yakin * .92);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .285, .225) * mix(1., pay, .25) * mix(.55, 1., smoothstep(.05, .35, vDunya.y)), smoothstep(.95, .55, vDunya.y));`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { float yk = (1. - smoothstep(8., 45., length(vViewPosition))) * smoothstep(.6, 1., vDunya.y); if (yk > 0.) { vec2 e = mix(texture(uYolKab, vec3(vDunya.xz * .27, 4.)).rg, texture(uYolKab, vec3(vDunya.xz * .4, 5.)).rg, zYesil) * 2. - 1.004; vec3 dn = vec3(e.x, 0., -e.y) * .8 * yk * (1. - zKar * .5); normal = normalize(normal + (viewMatrix * vec4(dn, 0.)).xyz); } }`);
    };
    m.customProgramCacheKey = () => "zemin" + uzak;
    return m;
  };
  const [matBina, matYol] = await Promise.all([diziMalzeme("bina"), diziMalzeme("yol", { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })]);
  const matZemin = zeminMat(false), matUzak = zeminMat(true);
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
    m.receiveShadow = true; m.renderOrder = 2; // en son: bina ve yolun örttüğü zemin pikselleri hesaplanmaz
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
    for (let i = 0; i < n; i++) { K[i * 4] = o.k[i] % 100; K[i * 4 + 1] = Math.floor(o.k[i] / 100); /* yüzler: vitrinin iç mekânı */ for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, o.n[i * 3 + k])) * 127); C[i * 4 + k] = Math.round(Math.max(0, Math.min(1, o.c[i * 3 + k] / kat2)) * 255); } C[i * 4 + 3] = 255; }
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
  // Tabela türü (0 genel, 1 eczane, 2 market, 3 lokanta, 4 kafe, 5 fırın, 6 banka; 7 addan anlaşılan kuaför) -> [doku katmanı, satır]
  const ODA = { 1: 800, 3: 400, 5: 900, 7: 300 }; // eczane, lokanta, pastane, kuaför içi
  // Türü "genel" ya da "hizmet" olan işletmede iç mekân addan seçilir: otel, spor, banka, raflı dükkân, ev eşyası; hiçbiri değilse ofis
  const ADODA = [[11, /otel|hotel|suit|apart(?!man)|pansiyon|konaklama|residence|konuk ?evi/], [12, /gym|fitness|(?<!\p{L})spor(?!t)|pilates|yoga|crossfit|(?<!\p{L})boks|(?<!\p{L})dans(?!\p{L})/u], [13, /bank|halkbank|garanti|ptt\b|finansbank/], [6, /pet\b|petshop|kırtasiye|oyunca|kitap|hırdavat|boya|çiçek|kozmetik|parfüm|kuruyemiş|tuhafiye|züccaciye|market|tekel|şarküteri|manav|kasap|akvaryum|bebe|yapı malzeme|petrol|shell|opet|lukoil|alpet|total\b|\bbp\b/], [1, /mobilya|perde|halı|yatak|dekor|avize|tekstil|galeri/], [3, /tattoo|dövme|spa\b|masaj|estetik/]], adOda = (ad) => { const k = ad.toLocaleLowerCase("tr"); return (ADODA.find((q) => q[1].test(k)) || [10])[0] * 100; };
  const VITRIN = [[3, 0], [10, 0], [3, 1], [3, 2], [3, 3], [10, 3], [10, 1], [10, 2], [3, 0], [10, 0], [10, 3]], KUAFOR = /kuaf|berber|güzellik|beauty|hair|nail|tırnak|barber/i, BUTIK = /butik|boutique|giyim|moda|fashion|outlet|tekstil|gelinlik|ayakkab|shoes|store|mağaza/i, BANKA = /bank|ptt|finans/i;
  const DUZ = [0.3, 0.1], CAM = [0.197, 0.094]; // düz sıva ve cam okunan doku noktaları
  /** Düz renkli dörtgen: köşeler dışarıdan bakınca [sol alt, sağ alt, sağ üst, sol üst] değil, duvar yönünde a->b sırasında */
  const dort = (o, l, n, c, k = 4, uv = DUZ) => { const q = o.p.length / 3; for (const p of l) nokta(o, ...p, ...n, ...uv, k, c); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); };
  /** Dik prizma: yanlar ve üst; köşe sırası kendiliğinden düzeltilir */
  function prizma(o, Q, y0, y1, c, cu = c, k = 4) {
    let A = 0; Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) Q = [...Q].reverse();
    Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; dort(o, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [dz / L, 0, -dx / L], c, k); });
    const q = o.p.length / 3; for (const p of Q) nokta(o, p[0], y1, p[1], 0, 1, 0, ...DUZ, k, cu); for (let i = 1; i < Q.length - 1; i++) o.ix.push(q, q + i + 1, q + i);
  }
  /** Duvara göre kutu: a duvar başı, (ux,uz) duvar yönü, (nx,nz) dışarı */
  const duvarda = (o, a, ux, uz, nx, nz, s0, s1, d0, d1, y0, y1, c, cu) => prizma(o, [[s0, d0], [s1, d0], [s1, d1], [s0, d1]].map(([s, d]) => [a[0] + ux * s + nx * d, a[1] + uz * s + nz * d]), y0, y1, c, cu);
  const BALKONLU = new Set([1, 8, 12, 13]); // tek sütunları balkon kapısı olan cepheler
  /** Kemerli pencere: açık renk söve, koyu cam, ince kayıt */
  function kemerli(o, a, ux, uz, nx, nz, m, y1, y2, yari, sove, cam = [0.42, 0.5, 0.56]) {
    for (const [w, e, k, c, kt, uv] of [[yari + 0.16, 0.05, 0.14, sove, 4, DUZ], [yari, 0.08, 0, cam, 10, CAM]]) { const N = [[-w, y1 - k], [w, y1 - k]]; for (let q = 0; q <= 8; q++) N.push([Math.cos((q / 8) * Math.PI) * w, y2 + Math.sin((q / 8) * Math.PI) * w]);
      const q0 = o.p.length / 3; for (const [u, y] of N) nokta(o, a[0] + ux * (m + u) + nx * e, y, a[1] + uz * (m + u) + nz * e, nx, 0, nz, ...uv, kt, c); for (let q = 1; q < N.length - 1; q++) o.ix.push(q0, q0 + q + 1, q0 + q); }
    const cz = (s0, s1, h0, h1) => { const e = 0.1, p = (s, h) => [a[0] + ux * (m + s) + nx * e, h, a[1] + uz * (m + s) + nz * e]; dort(o, [p(s0, h0), p(s1, h0), p(s1, h1), p(s0, h1)], [nx, 0, nz], sove); };
    cz(-0.025, 0.025, y1, y2 + yari); for (let h = y1 + 0.7; h < y2 + 0.05; h += 0.7) cz(-yari, yari, h - 0.02, h + 0.02);
  }
  /** Bina çevresi: parke şerit, duvar dibinde koyulaşır (ortam gölgesi). Zemine oturması için 5 m'de bir bölünür */
  function etek(o, P, X, Z) {
    let A = 0; const n = P.length; P.forEach((p, i) => { const q = P[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }); const yn = A > 0 ? 1 : -1, W = 1.5;
    const kose = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], L1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, L2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, n1 = [((p[1] - a[1]) / L1) * yn, (-(p[0] - a[0]) / L1) * yn], n2 = [((b[1] - p[1]) / L2) * yn, (-(b[0] - p[0]) / L2) * yn], t = Math.max(0.5, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [(n1[0] + n2[0]) / t, (n1[1] + n2[1]) / t]; });
    const K = [[0, 0.3], [0.45, 0.62], [W, 1]];
    P.forEach((a, i) => { const j = (i + 1) % n, b = P[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return; const k = Math.ceil(L / 5); let q0 = -1;
      for (let s = 0; s <= k; s++) { const t = s / k, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, mx = kose[i][0] + (kose[j][0] - kose[i][0]) * t, mz = kose[i][1] + (kose[j][1] - kose[i][1]) * t; let q = -1; for (const [w, c] of K) { const x1 = x + mx * w, z1 = z + mz * w, v = nokta(o, x1, yer(x1 + X, z1 + Z) + 0.045, z1, 0, 1, 0, x1 / 4, z1 / 4, 3, [0.8 * c, 0.79 * c, 0.76 * c]); if (q < 0) q = v; }
        if (q0 >= 0) for (let w = 0; w < 2; w++) yn > 0 ? o.ix.push(q0 + w, q + w, q0 + w + 1, q0 + w + 1, q + w, q + w + 1) : o.ix.push(q0 + w, q0 + w + 1, q + w, q0 + w + 1, q + w + 1, q + w); q0 = q; } });
  }
  let binaDuzen = [], alanDuzen = [];
  const icinde = (p, b, x, z) => { let c = false; for (let i = b, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  /** Ön bahçe: alçak duvar, demir korkuluk, arkasında çim ve çit. Hangi binada olduğu bilinmiyor; yol ile bina arasında gerçekten boşluk varsa kurulur (temsilî) */
  function bahce(B, Y, veri, X, Z, r, tabela) {
    const n = (veri.length - 5) / 2, P = Array.from({ length: n }, (_, i) => [veri[5 + i * 2], veri[6 + i * 2]]), zar = r(), rk = [[0.86, 0.84, 0.79], [0.72, 0.7, 0.66], [0.9, 0.86, 0.76], [0.62, 0.5, 0.42]][(r() * 4) | 0], dm = r() < 0.7 ? [0.13, 0.14, 0.15] : [0.75, 0.76, 0.76];
    P.forEach((a, i) => { const b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 4 || L > 60) return; const acik = zar > 0.72 || L < 7 || tabela.some((q) => Math.abs(((q[0] - a[0]) * dz - (q[1] - a[1]) * dx) / L) < 1 && ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L > -1 && ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L < L + 1); const ux = dx / L, uz = dz / L, nx = uz, nz = -ux, no = (s, w) => [a[0] + ux * s + nx * w, a[1] + uz * s + nz * w], u = yolaUzak(...no(L / 2, 0.1)); if (u < (acik ? 3 : 5) || u > (acik ? 28 : 15)) return;
      const D = acik ? Math.min(u - 1.9, 26) : Math.min(u - 2.7, 8); for (let s = 0; s <= 6; s++) for (const w of acik ? [D, D * 0.75, D * 0.5, D * 0.25] : [D, D * 0.55]) { const [x, z] = no((s / 6) * L, w); if (yolaUzak(x, z) < (acik ? 1.2 : 2.3) || binaDuzen.some((q) => q !== veri && icinde(q, 5, x, z)) || alanDuzen.some((q) => icinde(q, 1, x, z))) return; }
      if (acik) { const m = Math.max(1, Math.ceil(L / 4)), dn = Math.max(1, Math.ceil((D - 1.45) / 5)); for (let q = 0; q < m; q++) for (let e = 0; e < dn; e++) { const w0 = 1.45 + ((D - 1.45) * e) / dn, w1 = 1.45 + ((D - 1.45) * (e + 1)) / dn, v = [[(L * q) / m, w0], [(L * (q + 1)) / m, w0], [(L * (q + 1)) / m, w1], [(L * q) / m, w1]].map(([s, w]) => { const [x, z] = no(s, w); return nokta(Y, x, yer(x + X, z + Z) + 0.05, z, 0, 1, 0, x / 4, z / 4, 3, [0.84, 0.83, 0.8]); }); Y.ix.push(v[0], v[1], v[2], v[0], v[2], v[3]); } return; }
      const kapi = [L / 2 - 1.5, L / 2 + 1.5], k = Math.ceil(L / 5);
      // çim: kapı yolu ortada parke kalır
      for (const [s0, s1, kt, c, yk] of [[0.3, kapi[0], 5, [0.4, 0.6, 0.3], 0.055], [kapi[0], kapi[1], 3, [0.82, 0.81, 0.78], 0.05], [kapi[1], L - 0.3, 5, [0.4, 0.6, 0.3], 0.055]]) { const m = Math.max(1, Math.ceil((s1 - s0) / 4)); for (let q = 0; q < m; q++) { const A = s0 + ((s1 - s0) * q) / m, C = s0 + ((s1 - s0) * (q + 1)) / m, v = [[A, 1.5], [C, 1.5], [C, D], [A, D]].map(([s, w]) => { const [x, z] = no(s, w); return nokta(Y, x, yer(x + X, z + Z) + yk, z, 0, 1, 0, x / 4, z / 4, kt, c); }); Y.ix.push(v[0], v[1], v[2], v[0], v[2], v[3]); } }
      for (const [s0, s1] of [[0, kapi[0]], [kapi[1], L]]) { const m = Math.max(1, Math.ceil((s1 - s0) / 5)); for (let q = 0; q < m; q++) { const A = s0 + ((s1 - s0) * q) / m, C = s0 + ((s1 - s0) * (q + 1)) / m, [x, z] = no((A + C) / 2, D), y = yer(x + X, z + Z), p = no(0, D);
          duvarda(B, p, ux, uz, nx, nz, A, C, -0.2, 0, y - 0.5, y + 0.55, rk, [0.88, 0.87, 0.84]); for (const h of [0.68, 1.3]) duvarda(B, p, ux, uz, nx, nz, A, C, -0.12, -0.08, y + h, y + h + 0.05, dm);
          const ds = Math.max(1, Math.round((C - A) / 0.6)); for (let t = 0; t < ds; t++) { const s = A + ((C - A) * (t + 0.5)) / ds, w = 0.018, g = (s2, d2) => [p[0] + ux * s2 + nx * d2, p[1] + uz * s2 + nz * d2]; const [e, f2] = [g(s - w, -0.08), g(s + w, -0.08)]; dort(B, [[e[0], y + 0.55, e[1]], [f2[0], y + 0.55, f2[1]], [f2[0], y + 1.42, f2[1]], [e[0], y + 1.42, e[1]]], [nx, 0, nz], dm); }
          if (zar < 0.45) { const c = [0.2, 0.34, 0.13], hy = y + 1.05 + ((q * 7 + i) % 3) * 0.08; for (const [w0, w1, tepe] of [[-0.35, -0.35, 0], [-0.95, -0.95, 0], [-0.35, -0.95, 1]]) { const l = tepe ? [[A, -0.35, hy], [C, -0.35, hy], [C, -0.95, hy], [A, -0.95, hy]] : [[A, w0, y], [C, w0, y], [C, w0, hy], [A, w0, hy]], v = l.map(([s, w, h]) => { const [x2, z2] = [p[0] + ux * s + nx * w, p[1] + uz * s + nz * w]; return nokta(Y, x2, h, z2, tepe ? 0 : nx * (w0 > -0.5 ? 1 : -1), tepe, tepe ? 0 : nz * (w0 > -0.5 ? 1 : -1), s / 1.6, tepe ? w / 1.6 : h / 1.6, 5, tepe ? c.map((e) => e * 1.35) : c); }); Y.ix.push(v[0], v[2], v[1], v[0], v[3], v[2], v[0], v[1], v[2], v[0], v[2], v[3]); } } } }
      for (const s of kapi) { const p = no(0, D), [x, z] = no(s, D), y = yer(x + X, z + Z); duvarda(B, p, ux, uz, nx, nz, s - 0.2, s + 0.2, -0.3, 0.1, y - 0.3, y + 1.65, rk, [0.9, 0.89, 0.86]); }
    });
  }
  let yolDuzen = []; // işlenen parçanın yol parçaları: kapı yönü ve cami önü için
  const yolaUzak = (x, z) => { let e = 1e9; for (const [a, b, c, d, w] of yolDuzen) { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); e = Math.min(e, Math.hypot(x - a - dx * t, z - b - dz * t) - w); } return e; };
  const nearRoadYan = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) < 90; // çok uzun cephelerde balkon modeli yok
  /** İlçe kartındaki [cephe katmanı, pay, en az yükseklik, en çok yükseklik] listesinden seçer (hangi binada hangisi olduğu temsilî) */
  const cepheSec = (l, zar, boy) => { let t = 0; const u = l.filter((q) => boy >= (q[2] || 0) && boy <= (q[3] || 1e3)); for (const q of u) t += q[1]; let z = zar * t; for (const q of u) if ((z -= q[1]) < 0) return q[0]; return 1; };
  let IL = ilceBul(0, 0).gorunum; // işlenen parçanın ilçe kuralları
  function bina(o, veri, r, tabela, X, Z, balkon, klima) {
    const oz = veri.oz || {}, [kod, boy, alt, ust] = veri, tip = kod % 10 === 3 && /kilise/i.test(M.adlar[veri[4]] || "") ? 1 : kod % 10, n = (veri.length - 5) / 2, P = [];
    for (let i = 0; i < n; i++) P.push([veri[5 + i * 2], veri[6 + i * 2]]);
    if (oz.katman) return simge(o, P, oz, alt - 1, ust, simgeYazi);
    const y0 = alt - 1, top = ust + boy, s = IL.siva[(r() * IL.siva.length) | 0], t = 0.78 + r() * 0.2, c0 = oz.renk || (tip === 3 ? [0.95, 0.95, 0.95] : tip === 2 ? [0.8 * t + 0.1, 0.85 * t, 0.9 * t] : s.map((v) => v * t));
    const zar = r(), kat = oz.doku ?? (tip === 3 ? 4 : tip === 2 ? 2 : cepheSec(IL.cephe, zar, boy)), c = kat === 12 && !oz.renk ? [0.95, 0.92, 0.88].map((v) => v * t) : c0, dip = c.map((v) => v * 0.74), bt0 = IL.sus[(r() * IL.sus.length) | 0], bt = oz.sus || bt0, silme0 = IL.silme && tip < 2 && boy > 8 && r() < IL.silme, silme = veri.oz ? oz.silme : silme0, isyeri = Math.floor(kod / 10) % 10 === 1;
    const kay = kat === 9 ? ((r() * 2) | 0) / 2 : ((r() * 4) | 0) / 4;
    let yol = (r() * 4) | 0; const zb = (Math.abs(Math.sin(veri[5] * 12.7 + veri[6] * 7.3 + boy)) * 43758.5) % 1, balTip = oz.balTip ?? (kat === 8 || kat > 11 ? (zb < 0.6 ? 1 : 4) : zb < 0.42 ? 0 : zb < 0.75 ? 2 : 3); // balkon korkuluğunun türü (temsilî)
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.05) continue;
      const nx = dz / L, nz = -dx / L, goz = Math.max(1, Math.round(L / 3.2)) / 4; // pencereler köşede kesilmez
      const bas = (k) => (k > 10 ? Math.round(kay * 2) / 2 : k < 4 || k > 7 ? kay : 0); // pencere sütunları binadan binaya kayar
      const yuz = (ya, yb, va, vb, k, renk, en = goz, altR = renk) => { if (oz.renk && k === 4) (va = 0.1), (vb = 0.13), (en = 0.1); const u = oz.renk && k === 4 ? 0.3 : bas(k), q = nokta(o, a[0], ya, a[1], nx, 0, nz, u + en, va, k, altR); nokta(o, b[0], ya, b[1], nx, 0, nz, u, va, k, altR); nokta(o, b[0], yb, b[1], nx, 0, nz, u, vb, k, renk); nokta(o, a[0], yb, a[1], nx, 0, nz, u + en, vb, k, renk); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); };
      // Her cephe kendi önündeki zemine oturur; yokuş aşağı cephede kat sayısı artar, beton blok kalmaz
      const ya = yer(a[0] + X, a[1] + Z), yb = yer(b[0] + X, b[1] + Z), yMin = Math.min(ya, yb), yMax = Math.max(ya, yb);
      const dukkan = !oz.vitrin && oz.isyeri !== 0 && isyeri && boy > 3.4 && tabela.some((q) => { const s = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L; return s > -0.5 && s < L + 0.5 && Math.abs((q[0] - a[0]) * nx + (q[1] - a[1]) * nz) < 0.5; });
      let taban = dukkan ? yMax + 3.3 : yMin;
      if (dukkan) { // her dükkân gözü en yakın tabelanın türüne göre vitrin alır
        const gs = Math.max(1, Math.round(L / 3.2)), yk = tabela.filter((q) => Math.abs((q[0] - a[0]) * nx + (q[1] - a[1]) * nz) < 0.5).map((q) => [((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L, q]).filter((q) => q[0] > -0.5 && q[0] < L + 0.5);
        for (let w = 0; w < gs; w++) { { const o2 = ((w + 0.5) / gs) * L, y2 = yk.reduce((e, q) => (Math.abs(q[0] - o2) < Math.abs(e[0] - o2) ? q : e), yk[0]); // tabelaya uzak gözde işletme bilinmiyor: dükkân uydurulmaz, konut penceresi kalır
            if (!y2 || Math.abs(y2[0] - o2) > (/^(A101|ŞOK|BİM|Migros|CarrefourSA|File|Ekomini)$/.test(M.adlar[y2[1][5]]) ? 7.5 : 4.6)) { const u1 = bas(kat) + (gs - w) / 4, [e0, e1] = [w / gs, (w + 1) / gs], q = nokta(o, a[0] + dx * e0, yMax, a[1] + dz * e0, nx, 0, nz, u1, 0, kat, dip); nokta(o, a[0] + dx * e1, yMax, a[1] + dz * e1, nx, 0, nz, u1 - 0.25, 0, kat, dip); nokta(o, a[0] + dx * e1, taban, a[1] + dz * e1, nx, 0, nz, u1 - 0.25, 0.25, kat, c); nokta(o, a[0] + dx * e0, taban, a[1] + dz * e0, nx, 0, nz, u1, 0.25, kat, c); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); continue; }
            const rk = new THREE.Color(tabelaRenk(M.adlar[y2[1][5]] || "", y2[1][5], y2[1][6])[0]); duvarda(o, a, dx / L, dz / L, nx, nz, (w / gs) * L, ((w + 1) / gs) * L, 0, 0.12, yMax + 2.36, yMax + 3.24, [rk.r, rk.g, rk.b]); const w0 = w / gs, w1 = (w + 1) / gs; (y2[1].serit ||= []).push([a[0] + dx * w0, a[1] + dz * w0, a[0] + dx * w1, a[1] + dz * w1, yMax + 2.35, yMax + 3.25]); /* şeridin önü tabelayla aynı boyanır (sahil.js) */ }
          const s0 = (w / gs) * L, s1 = ((w + 1) / gs) * L, or = (s0 + s1) / 2, en = yk.reduce((e, q) => (!e || Math.abs(q[0] - or) < Math.abs(e[0] - or) ? q : e), null), tr = en[1][6], isim = M.adlar[en[1][5]] || "", vt = tr || (KUAFOR.test(isim) ? 7 : BUTIK.test(isim) ? 0 : 6), [k, sr] = VITRIN[vt], ko = k + (ODA[vt] || (vt === 6 ? adOda(isim) : 0)), cr = cerceve(isim) || [1, 1, 1], sut = (w * 3 + yol) % 4, u0 = (k === 10 && sr === 1 && sut === 1 && !BANKA.test(isim) ? 3 : sut) / 4 + 0.001, /* ATM yalnız bankada */ p = [a[0] + (dx * s0) / L, a[1] + (dz * s0) / L, a[0] + (dx * s1) / L, a[1] + (dz * s1) / L];
          const q = nokta(o, p[0], yMax, p[1], nx, 0, nz, u0 + 0.248, sr / 4 + 0.002, ko, cr); nokta(o, p[2], yMax, p[3], nx, 0, nz, u0, sr / 4 + 0.002, ko, cr); nokta(o, p[2], taban, p[3], nx, 0, nz, u0, sr / 4 + 0.248, ko, cr); nokta(o, p[0], taban, p[1], nx, 0, nz, u0 + 0.248, sr / 4 + 0.248, ko, cr); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); }
        yol++;
      }
      const ks = Math.max(1, Math.round((top - taban) / 3.05)), kh = (top - taban) / ks;
      if (top - taban > 1) yuz(taban, top, 0, tip === 2 || tip === 3 ? (top - taban) / 12.2 : ks / 4, kat, c, goz, dukkan ? c : dip);
      // Subasman: zemini izleyen, duvardan 5 cm taşan ince şerit
      { const e = 0.05, h1 = dukkan ? yMax + 0.02 : ya + 0.42, h2 = dukkan ? yMax + 0.02 : yb + 0.42, k1 = [0.5, 0.49, 0.47], k2 = [0.82, 0.81, 0.78], q = nokta(o, a[0] + nx * e, ya - 0.7, a[1] + nz * e, nx, 0, nz, L / 4, 0, 6, k1); nokta(o, b[0] + nx * e, yb - 0.7, b[1] + nz * e, nx, 0, nz, 0, 0, 6, k1); nokta(o, b[0] + nx * e, h2, b[1] + nz * e, nx, 0, nz, 0, 0.28, 6, k2); nokta(o, a[0] + nx * e, h1, a[1] + nz * e, nx, 0, nz, L / 4, 0.28, 6, k2); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); }
      if (oz.vitrin && L > 2.5) { // lokanta camı: alçak duvar üstünde boydan boya cam, ince doğrama
        const say = Math.max(1, Math.round(L / 2.3)), ar = L / say, y1 = yMax + 0.85, y2 = yMax + 3.05, dik = (s0, s1, h0, h1, e, c0, c1 = c0) => { const X0 = a[0] + (dx / L) * s0 + nx * e, Z0 = a[1] + (dz / L) * s0 + nz * e, X1 = a[0] + (dx / L) * s1 + nx * e, Z1 = a[1] + (dz / L) * s1 + nz * e, q = nokta(o, X0, h0, Z0, nx, 0, nz, 0.3, 0.1, 4, c0); nokta(o, X1, h0, Z1, nx, 0, nz, 0.4, 0.1, 4, c0); nokta(o, X1, h1, Z1, nx, 0, nz, 0.4, 0.13, 4, c1); nokta(o, X0, h1, Z0, nx, 0, nz, 0.3, 0.13, 4, c1); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); };
        for (let w = 0; w < say; w++) { dik(w * ar + 0.12, (w + 1) * ar - 0.12, y1, y2, 0.05, [0.1, 0.14, 0.17], [0.3, 0.25, 0.18]); dik(w * ar + 0.12, (w + 1) * ar - 0.12, y1 + 1.5, y1 + 1.56, 0.07, [0.08, 0.09, 0.1]); dik((w + 0.5) * ar - 0.03, (w + 0.5) * ar + 0.03, y1, y2, 0.07, [0.08, 0.09, 0.1]); }
        dik(0, L, top - 0.3, top - 0.02, 0.1, c.map((v) => Math.min(1, v * 1.25)));
      }
      if (oz.kemer && L > 4) { // kemerli siyah doğramalı pencereler (Diyarbakır Ocakbaşı)
        const say = Math.max(2, Math.floor(L / 2.3)), ar = L / say;
        for (let f = 1; f < ks; f++) for (let w = 0; w < say; w++) for (const [yari, e, k, boya] of [[0.72, 0.05, 0.12, [0.86, 0.86, 0.84]], [0.58, 0.08, 0, [0.07, 0.08, 0.09]]]) {
          const m = (w + 0.5) * ar, y1 = taban + f * kh + 0.55 - k, y2 = taban + f * kh + 1.75, N = [[-yari, y1], [yari, y1]]; for (let q = 0; q <= 6; q++) N.push([Math.cos((q / 6) * Math.PI) * yari, y2 + Math.sin((q / 6) * Math.PI) * yari]);
          const q0 = o.p.length / 3; for (const [u, y] of N) { const h = m + u; nokta(o, a[0] + (dx / L) * h + nx * e, y, a[1] + (dz / L) * h + nz * e, nx, 0, nz, 0.3, 0.1, 4, boya); }
          for (let q = 1; q < N.length - 1; q++) o.ix.push(q0, q0 + q + 1, q0 + q);
        }
      }
      if (oz.panel && L > 6) for (const u of [0.3, 0.7]) { // düşey renkli cephe paneli
        const e = 0.09, w = 0.8, m = u * L, [x1, z1, x2, z2] = [a[0] + (dx / L) * (m - w) + nx * e, a[1] + (dz / L) * (m - w) + nz * e, a[0] + (dx / L) * (m + w) + nx * e, a[1] + (dz / L) * (m + w) + nz * e], q = nokta(o, x1, taban + 0.4, z1, nx, 0, nz, 0.3, 0.1, 4, oz.panel); nokta(o, x2, taban + 0.4, z2, nx, 0, nz, 0.4, 0.1, 4, oz.panel); nokta(o, x2, top - 0.35, z2, nx, 0, nz, 0.4, 0.13, 4, oz.panel); nokta(o, x1, top - 0.35, z1, nx, 0, nz, 0.3, 0.13, 4, oz.panel); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2);
      }
      if (oz.cubuk && L > 3) { const RK = [[0.8, 0.12, 0.14], [0.95, 0.7, 0.1], [0.15, 0.45, 0.75], [0.25, 0.6, 0.3], [0.9, 0.42, 0.12], [0.85, 0.85, 0.85]], N = Math.round(L / 0.9); for (let q = 0; q < N * 5; q++) { const h = (k) => (Math.abs(Math.sin(q * 12.9 + k * 78.2 + i * 5.1)) * 43758) % 1, s = 0.3 + h(1) * (L - 0.6), y1 = taban + 0.3 + h(2) * Math.max(0.5, top - taban - 2.4), u = 0.7 + h(3) * 1.1; duvarda(o, a, dx / L, dz / L, nx, nz, s - 0.05, s + 0.05, 0, 0.07, y1, y1 + u, RK[(h(4) * 6) | 0]); } } // renkli dikey çubuklar (Hak-iş)
      // Yağmur borusu: cephe başında, çatıdan yere (yeri temsilî)
      if (tip < 2 && !oz.vitrin && L > 6 && boy > 5 && i % 2 === (zb > 0.5 ? 1 : 0)) { const bc = zb < 0.6 ? [0.8, 0.79, 0.76] : [0.46, 0.45, 0.43], y0b = (dukkan ? taban : ya) + 0.1, k = (d0, d1, w, h0, h1) => duvarda(o, a, dx / L, dz / L, nx, nz, 0.28 - w, 0.28 + w, d0, d1, h0, h1, bc); k(0.05, 0.15, 0.05, y0b, top - 0.15); for (let h = y0b + 1.4; h < top - 0.5; h += 2.4) k(0, 0.165, 0.065, h, h + 0.05); }
      // Kat silmesi: döşeme hizasında duvardan 7 cm taşan renkli bant
      if (silme && L > 4) for (let f = 1; f <= ks; f++) { const e = 0.07, y1 = taban + f * kh - (f === ks ? 0.34 : 0.16), y2 = taban + f * kh + 0.06, q = nokta(o, a[0] + nx * e, y1, a[1] + nz * e, nx, 0.05, nz, 0.3, 0.1, 4, bt); nokta(o, b[0] + nx * e, y1, b[1] + nz * e, nx, 0.05, nz, 0.4, 0.1, 4, bt); nokta(o, b[0] + nx * e, y2, b[1] + nz * e, nx, 0.05, nz, 0.4, 0.13, 4, bt); nokta(o, a[0] + nx * e, y2, a[1] + nz * e, nx, 0.05, nz, 0.3, 0.13, 4, bt); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); }
      // Klima dış üniteleri: pencere arasındaki boş duvarda, kat hizasında (hangi dairede olduğu temsilî)
      if (IL.klima && tip < 2 && !oz.vitrin && !oz.onyuz && oz.doku !== 4 && L > 5) { const gs = Math.round(goz * 4), en = L / gs; for (let i = 1; i < gs; i++) for (let f = dukkan ? 0 : 1; f < ks; f++) if ((Math.abs(Math.sin(i * 12.9 + f * 78.2 + a[0] * 3.7 + a[1])) * 43758) % 1 < IL.klima) { const kb = i * en + (!BALKONLU.has(kat) ? 0 : (kay * 4 + i) % 2 ? -0.58 : 0.58); klima.push(b[0] - (dx / L) * kb + nx * 0.02, taban + f * kh + 0.44, b[1] - (dz / L) * kb + nz * 0.02, Math.atan2(nx, nz)); } }
      // Üç boyutlu balkonlar: dokudaki balkon gözlerinin önüne
      if (BALKONLU.has(kat) && !oz.onyuz && tip < 2 && L > 5.5 && nearRoadYan(a, b)) { const gs = Math.round(goz * 4), en = L / gs; for (let i = 0; i < gs; i++) if ((kay * 4 + i) % 2) for (let f = dukkan ? 0 : 1; f < ks; f++) { const by = [b[0] - (dx / L) * (i + 0.5) * en, taban + f * kh, b[1] - (dz / L) * (i + 0.5) * en, Math.atan2(nx, nz), en * 0.94]; if (IL.camBalkon && !oz.renk && balTip !== 3 && (Math.abs(Math.sin(i * 41.3 + f * 17.9 + a[0] * 2.3 + a[1] * 1.7)) * 43758) % 1 < IL.camBalkon) balkon.push(...by, 5, bt); balkon.push(b[0] - (dx / L) * (i + 0.5) * en, taban + f * kh, b[1] - (dz / L) * (i + 0.5) * en, Math.atan2(nx, nz), en * 0.94, balTip, bt); } }
    }
    const alan = Math.abs(THREE.ShapeUtils.area(P.map((p) => new THREE.Vector2(...p))));
    const cati = oz.cati ?? Math.floor(kod / 1000), zarC = r(); // çatı rengi biliniyorsa biçimi ona uyar
    if (n === 4 && tip < 2 && (cati ? cati === 1 && alan < 900 : alan < 700 && (tip === 1 || zarC < 0.7))) {
      // Kırma kiremit çatı, saçağı duvardan taşar
      const m = [(P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4];
      let Q = P.map((p) => { const dx = p[0] - m[0], dz = p[1] - m[1], L = Math.hypot(dx, dz) || 1; return [p[0] + (dx / L) * 0.7, p[1] + (dz / L) * 0.7]; });
      const uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (uz(Q[0], Q[1]) < uz(Q[1], Q[2])) Q = [Q[1], Q[2], Q[3], Q[0]];
      const [A, B, C, D] = Q, en = uz(B, C), boyu = uz(A, B), k = Math.min(0.5, (en * 0.5) / boyu), yy = top + en * 0.24, orta = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], K1 = orta(A, D), K2 = orta(B, C);
      const R1 = [K1[0] + (K2[0] - K1[0]) * k, K1[1] + (K2[1] - K1[1]) * k], R2 = [K2[0] + (K1[0] - K2[0]) * k, K2[1] + (K1[1] - K2[1]) * k];
      const tn0 = [0.85 + r() * 0.3, 0.8 + r() * 0.25, 0.78 + r() * 0.2], tn = oz.catiRenk || tn0, egim = Math.hypot(en / 2, en * 0.24) / 3;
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
      const v = P.map((p) => new THREE.Vector2(p[0], p[1])), q = o.p.length / 3, cc = oz.catiRenk || [tip === 2 ? [0.95, 0.97, 1] : [0.9, 0.88, 0.84], [1, 0.86, 0.8], [0.9, 0.88, 0.84], [1, 1, 1], [0.5, 0.8, 1], [0.5, 0.78, 0.58], [0.42, 0.4, 0.4]][cati], kc = oz.renk && cati === 3 ? 4 : tip === 3 ? 7 : cati === 1 ? 5 : cati === 3 ? 4 : 6, bc = cati === 1 ? 3 : 9;
      for (const p of P) nokta(o, p[0], top, p[1], 0, 1, 0, oz.renk && cati === 3 ? 0.3 : p[0] / bc, oz.renk && cati === 3 ? 0.1 : p[1] / bc, kc, cc);
      for (const f of THREE.ShapeUtils.triangulateShape(v, [])) { const [a, b, c2] = f, s2 = (P[b][0] - P[a][0]) * (P[c2][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c2][0] - P[a][0]); s2 > 0 ? o.ix.push(q + a, q + c2, q + b) : o.ix.push(q + a, q + b, q + c2); }
    }
    if (tip === 3) cami(o, P, top, ust, alan);
    if (IL.girisKapisi && tip < 2 && boy > 4.5 && !oz.vitrin && alan > 60 && alan < 1500) {
      const m = P.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), kr = n === 4 && (cati === 1 || (!cati && zarC < 0.7)), zr = r(), zr2 = r(); let en = null;
      // Apartman girişi: yola en yakın, dükkânsız cephenin ortasında (kapının yeri temsilî)
      P.forEach((a, i) => { const b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 4.5) return; const nx = dz / L, nz = -dx / L, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (isyeri && tabela.some((q) => Math.abs((q[0] - a[0]) * nx + (q[1] - a[1]) * nz) < 0.5)) return; const u = yolaUzak(x + nx, z + nz); if (u > 0.8 && (!en || u < en.u)) en = { u, a, L, ux: dx / L, uz: dz / L, nx, nz, x, z }; });
      if (en) { const { a, L, ux, uz, nx, nz } = en, y = yer(en.x + X, en.z + Z), s = L / 2, k = (s0, s1, d0, d1, y0, y1, c) => duvarda(o, a, ux, uz, nx, nz, s + s0, s + s1, d0, d1, y + y0, y + y1, c), cr = zr < 0.4 ? [0.2, 0.21, 0.23] : zr < 0.7 ? [0.42, 0.28, 0.19] : [0.8, 0.8, 0.78];
        k(-1.25, 1.25, 0, 0.12, -0.3, 2.85, [0.78, 0.76, 0.72]); k(-0.95, 0.95, 0.1, 0.16, 0.3, 2.6, cr); for (const w of [-0.46, 0.46]) { const p = (q, h) => [a[0] + ux * (s + w + q) + nx * 0.18, y + h, a[1] + uz * (s + w + q) + nz * 0.18]; dort(o, [p(-0.36, 0.55), p(0.36, 0.55), p(0.36, 2.45), p(-0.36, 2.45)], [nx, 0, nz], [0.5, 0.56, 0.6], 10, CAM); }
        k(-1.6, 1.6, 0, 1.25, 2.85, 3.02, [0.86, 0.85, 0.82]); k(-1.3, 1.3, 0, 1.2, -0.3, 0.15, [0.7, 0.69, 0.66]); k(-1.3, 1.3, 0, 0.8, 0.1, 0.3, [0.74, 0.73, 0.7]); }
      // Çatıda güneş enerjisi ve çanak antenler (temsilî: hangi binada olduğu bilinmiyor)
      const ic = (f, g) => { const p = P[f % n]; return [m[0] + (p[0] - m[0]) * g, m[1] + (p[1] - m[1]) * g]; };
      if (!kr && zr2 < IL.gunesEnerjisi) { const [x, z] = ic(1, 0.6), y = top; dort(o, [[x + 1, y + 0.35, z + 0.75], [x - 1, y + 0.35, z + 0.75], [x - 1, y + 1.25, z - 0.5], [x + 1, y + 1.25, z - 0.5]].reverse(), [0, 0.8, 0.6], [0.16, 0.2, 0.3], 10, CAM); prizma(o, [[x - 0.95, z - 0.95], [x + 0.95, z - 0.95], [x + 0.95, z - 0.45], [x - 0.95, z - 0.45]], y + 1.2, y + 1.7, [0.93, 0.93, 0.91]); for (const [u, w, h] of [[-0.9, 0.7, 0.4], [0.9, 0.7, 0.4], [-0.9, -0.7, 1.2], [0.9, -0.7, 1.2]]) prizma(o, [[x + u - 0.03, z + w - 0.03], [x + u + 0.03, z + w - 0.03], [x + u + 0.03, z + w + 0.03], [x + u - 0.03, z + w + 0.03]], y, y + h, [0.5, 0.52, 0.54]); }
      if (!kr) for (let i = 0; i < 1 + ((zr * 9) | 0) % 3; i++) { const [x, z] = ic(i + 2, 0.78); prizma(o, [[x - 0.03, z - 0.03], [x + 0.03, z - 0.03], [x + 0.03, z + 0.03], [x - 0.03, z + 0.03]], top, top + 0.9, [0.5, 0.5, 0.5]); const q = o.p.length / 3, c = [0.82, 0.82, 0.8]; for (let t = 0; t < 10; t++) { const g = (t / 10) * 6.2832; nokta(o, x + Math.cos(g) * 0.42, top + 1 + Math.sin(g) * 0.4, z + 0.12 + Math.sin(g) * 0.18, 0, 0.45, 0.89, ...DUZ, 4, c); } for (let t = 1; t < 9; t++) o.ix.push(q, q + t, q + t + 1, q, q + t + 1, q + t); }
      // Düz çatıda parapet
      if (!kr && n < 9 && tip === 0) P.forEach((a, i) => { const b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) return; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; duvarda(o, a, ux, uz, uz, -ux, -0.05, L + 0.05, -0.16, 0.06, top - 0.1, top + 0.55, c.map((v) => v * 0.95), [0.82, 0.81, 0.78]); });
    }
    if (IL.cekmeKat && tip < 2 && boy > 8 && alan > 110 && alan < 1100) {
      const m = P.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), kapa = (Q, y1, y2, k, renk, us) => { Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L, g = k === kat ? Math.max(1, Math.round(L / 3.2)) / 4 : L / 4, q = nokta(o, a[0], y1, a[1], nx, 0, nz, g, 0, k, renk); nokta(o, b[0], y1, b[1], nx, 0, nz, 0, 0, k, renk); nokta(o, b[0], y2, b[1], nx, 0, nz, 0, 0.25, k, renk); nokta(o, a[0], y2, a[1], nx, 0, nz, g, 0.25, k, renk); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); }); const q = o.p.length / 3; for (const p of Q) nokta(o, p[0], y2, p[1], 0, 1, 0, p[0] / 9, p[1] / 9, 6, us); for (let i = 1; i < Q.length - 1; i++) o.ix.push(q, q + i + 1, q + i); };
      const kirma = n === 4 && (cati === 1 || (!cati && zarC < 0.7)), z2 = r();
      if (n === 4 && !kirma && (veri.oz ? oz.cekme : z2 < IL.cekmeKat)) kapa(P.map((p) => [m[0] + (p[0] - m[0]) * 0.74, m[1] + (p[1] - m[1]) * 0.74]), top - 0.05, top + 2.75, kat, z2 < 0.3 ? c : [0.5, 0.51, 0.53], [0.8, 0.79, 0.77]); // çekme çatı katı
      for (let i = 0, B2 = oz.baca ?? (kirma ? 2 : 1); i < B2; i++) { const p = P[(i * 2 + 1) % n], x = p[0] + (m[0] - p[0]) * 0.42, z = p[1] + (m[1] - p[1]) * 0.42, e = 0.38; kapa([[x - e, z - e], [x + e, z - e], [x + e, z + e], [x - e, z + e]], top - 0.1, top + (kirma ? 3.2 : 3.9), 4, kirma ? [0.66, 0.34, 0.27] : [0.85, 0.84, 0.81], [0.4, 0.38, 0.36]); } // baca
    }
  }
  /** Fotoğraftan işlenen binalar: en yakın bina bulunur, ön eklentileri ayrı bina olarak eklenir ki çarpışma da doğru olsun */
  const ozel = CEPHE.map((c) => { const [x, z] = xz(...c.yer); return { ...c, x, z }; });
  const cepheler = (olay.cepheler = []);
  function cepheIsle(v, X, Z) {
    if (v.islendi) return; v.islendi = true;
    for (const c of ozel) {
      if (c.x < X - 5 || c.x > X + T + 5 || c.z < Z - 5 || c.z > Z + T + 5) continue;
      const b = v.b.find((b) => { let x = 0, z = 0; const n = (b.length - 5) / 2; for (let i = 0; i < n; i++) { x += b[5 + i * 2] / n; z += b[6 + i * 2] / n; } return Math.hypot(x + X - c.x, z + Z - c.z) < (c.yakin || 4) && (!c.yakin || n > 3 && Math.abs(THREE.ShapeUtils.area(Array.from({ length: n }, (_, i) => ({ x: b[5 + i * 2], y: b[6 + i * 2] })))) > 900); });
      if (!b) continue;
      b.oz = c; b[1] = c.boy; cepheler.push(c.ad); const n = (b.length - 5) / 2, P = Array.from({ length: n }, (_, i) => [b[5 + i * 2], b[6 + i * 2]]);
      if (c.onyuz) (olay.onyuz ||= []).push({ c, P: P.map(([x, z]) => [x + X, z + Z]), ust: b[3], top: b[2] + c.boy });
      for (const e of c.ek || []) {
        const yx = Math.sin((e.yon * Math.PI) / 180), yz = -Math.cos((e.yon * Math.PI) / 180); let en = null, sg = P.reduce((t, a, i) => { const q = P[(i + 1) % n]; return t + a[0] * q[1] - q[0] * a[1]; }, 0) < 0 ? -1 : 1;
        P.forEach((a, i) => { const q = P[(i + 1) % n], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz), nx = (sg * dz) / L, nz = (-sg * dx) / L, p = L > 4 ? nx * yx + nz * yz + Math.min(L, 40) * 0.002 : -1; // aynı yöne bakan kenarlardan uzunu
          if (!en || p > en.p) en = { p, a, q, L, nx, nz, ux: dx / L, uz: dz / L }; });
        const w = (e.en || en.L) / 2, m = en.L / 2 + (e.kay || 0) * en.L, k = (s, d) => [en.a[0] + en.ux * s + en.nx * d, en.a[1] + en.uz * s + en.nz * d], l = [k(m - w, 0.02), k(m - w, e.d), k(m + w, e.d), k(m + w, 0.02)], ek = [1, e.h, b[2], b[3], -1, ...l.flat()];
        let A = 0; l.forEach((p, i) => { const q = l[(i + 1) % 4]; A += p[0] * q[1] - q[0] * p[1]; }); let A0 = 0; P.forEach((p, i) => { const q = P[(i + 1) % n]; A0 += p[0] * q[1] - q[0] * p[1]; }); if (A * A0 < 0) ek.splice(5, 8, ...l.reverse().flat());
        ek.oz = { renk: e.renk, sus: e.renk, doku: 4, cati: 3, vitrin: e.vitrin ?? 1, cekme: 0, catiRenk: e.renk }; v.b.push(ek);
        if (e.yazi) { const ad = M.adlar.indexOf(e.yazi), [x, z] = k(m, e.d); for (const t of parca.values()) if (t.veri?.s) t.veri.s = t.veri.s.filter((s) => s[5] !== ad); v.s = (v.s || []).filter((s) => s[5] !== ad && M.adlar[s[5]] !== "Janti Boutique Hotel"); v.s.push([x, z, en.nx, en.nz, Math.min(e.en ? e.en - 0.6 : 7, 7), ad, e.tur, b[3] + e.yaziY]); }
      }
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
  const simge = simgeKur({ nokta, dort, duvarda, donel, CAM, DUZ }), simgeYazi = [];
  /** Cami: iki sıra kemerli pencere, kasnaklı kurşun kubbe, köşe kuleleri, kuzeyde kubbeli son cemaat yeri, şerefeli minare. Taban izi gerçek; biçim klasik Osmanlı planına göre temsilî */
  function cami(o, P, top, alt, alan) {
    const n = P.length, m = P.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), TAS = [0.98, 0.96, 0.9], SOVE = [0.97, 0.96, 0.93], KUR = [0.92, 0.97, 1], ALTIN = [1, 0.78, 0.3], R = Math.min(12, Math.sqrt(alan) * 0.37);
    const kubbe = (x, z, r, y, S = 28, k = 0.8) => { const h = [[r * 1.04, y - 0.25], [r * 1.04, y]]; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; h.push([Math.max(0.02, r * Math.cos(a)), y + r * k * Math.sin(a)]); } donel(o, x, z, h, 7, KUR, S); alem(x, z, y + r * k, Math.max(0.35, r * 0.13)); };
    const alem = (x, z, y, b) => donel(o, x, z, [[0.05 * b, y - 0.05], [0.09 * b, y + 0.3 * b], [0.3 * b, y + 0.55 * b], [0.08 * b, y + 0.85 * b], [0.2 * b, y + 1.1 * b], [0.05 * b, y + 1.35 * b], [0.01, y + 2.4 * b]], 6, ALTIN.map((v) => Math.min(1, v * 1.4)), 8);
    let on = null; const sag = [];
    P.forEach((a, i) => { const b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.5) return; const ux = dx / L, uz = dz / L, nx = uz, nz = -ux, e = { a, b, L, ux, uz, nx, nz }; sag.push(e); const p = -nz * 0.985 - nx * 0.17 + Math.min(1, L / 30) * 0.4; if (L > 6 && (!on || p > on.p)) on = Object.assign(e, { p }); }); // kıble yaklaşık 170 derece: giriş karşı cephede
    for (const e of sag) { const { a, ux, uz, nx, nz, L } = e; duvarda(o, a, ux, uz, nx, nz, -0.25, L + 0.25, 0, 0.28, top - 0.35, top + 0.12, SOVE); duvarda(o, a, ux, uz, nx, nz, -0.1, L + 0.1, 0, 0.12, alt + 4.55, alt + 4.75, SOVE);
      if (L < 3.4) continue; const say = Math.max(1, Math.floor(L / 3.3)), ar = L / say; for (let w = 0; w < say; w++) { const s = (w + 0.5) * ar; if (e !== on) kemerli(o, a, ux, uz, nx, nz, s, alt + 1.3, alt + 3.1, 0.62, SOVE); kemerli(o, a, ux, uz, nx, nz, s, alt + 5.5, alt + 6.9, 0.55, SOVE, [0.5, 0.56, 0.52]); } }
    // Kasnak: sekizgen gövde, pencereli silindir, ana kubbe
    const y1 = top + 1.5; donel(o, ...m, [[R * 1.12, top - 0.1], [R * 1.12, y1 - 0.2], [R * 1.18, y1 - 0.2], [R * 1.18, y1], [R * 1.02, y1]], 4, TAS, 8); donel(o, ...m, [[R * 1.02, y1 - 0.02], [R * 1.02, y1 + 1.7], [R * 1.07, y1 + 1.7], [R * 1.07, y1 + 1.95], [R, y1 + 1.95]], 4, TAS, 28);
    const ks = Math.max(8, Math.round(R * 2)); for (let i = 0; i < ks; i++) { const g = (i / ks) * 6.2832, nx = Math.cos(g), nz = Math.sin(g), ux = -nz, uz = nx; kemerli(o, [m[0] + nx * R * 1.02, m[1] + nz * R * 1.02], ux, uz, nx, nz, 0, y1 + 0.35, y1 + 1.0, Math.min(0.42, R * 0.09), SOVE, [0.55, 0.6, 0.55]); }
    kubbe(...m, R, y1 + 1.95);
    if (n === 4 && alan > 150) for (const p of P) { const x = m[0] + (p[0] - m[0]) * 0.86, z = m[1] + (p[1] - m[1]) * 0.86, q = Math.max(0.7, R * 0.15); donel(o, x, z, [[q, top - 0.1], [q, top + 1.7], [q * 1.15, top + 1.7], [q * 1.15, top + 1.9]], 4, TAS, 8); kubbe(x, z, q * 1.1, top + 1.9, 12); }
    if (!on) return;
    const { a, ux, uz, nx, nz, L } = on, bos = [0.1, 0.5, 0.9].every((t) => yolaUzak(a[0] + ux * L * t + nx * 4, a[1] + uz * L * t + nz * 4) > 0.6), D = 3.4, goz = Math.max(3, Math.min(7, Math.round(L / 3.4) | 1)), g = L / goz, yk = alt + 3.9;
    // Taç kapı
    kemerli(o, a, ux, uz, nx, nz, L / 2, alt + 0.15, alt + 2.2, 0.95, [0.86, 0.82, 0.74], [0.36, 0.2, 0.11]);
    if (bos) { duvarda(o, a, ux, uz, nx, nz, 0, L, 0, D + 0.3, alt - 0.6, alt + 0.16, [0.86, 0.85, 0.82]);
      for (let i = 0; i <= goz; i++) { const s = Math.max(0.25, Math.min(L - 0.25, i * g)), x = a[0] + ux * s + nx * (D - 0.2), z = a[1] + uz * s + nz * (D - 0.2); donel(o, x, z, [[0.3, alt + 0.1], [0.3, alt + 0.35], [0.2, alt + 0.42], [0.19, alt + 2.3], [0.32, alt + 2.6], [0.32, alt + 2.75]], 4, [1, 0.99, 0.96], 10); }
      // Kemer dizisi: her gözün üstünde yarım daire boşluk bırakan alın duvarı
      for (let i = 0; i < goz; i++) { const w = g / 2 - 0.2, N = 10, on2 = []; for (let q = 0; q <= N; q++) { const t = Math.PI - (q / N) * Math.PI; on2.push([(i + 0.5) * g + Math.cos(t) * w, Math.min(yk - 0.15, alt + 2.7 + Math.sin(t) * Math.min(w, 1.05))]); }
        const pk = [[i * g, alt + 2.7], ...on2, [(i + 1) * g, alt + 2.7]]; for (const [dd, yn] of [[D, 1], [D - 0.35, -1]]) for (let q = 0; q < pk.length - 1; q++) { const [s0, h0] = pk[q], [s1, h1] = pk[q + 1], p = (s, h) => [a[0] + ux * s + nx * dd, h, a[1] + uz * s + nz * dd]; if (s1 - s0 < 0.01) continue; const l = [p(s0, h0), p(s1, h1), p(s1, yk), p(s0, yk)]; dort(o, yn > 0 ? l : [l[1], l[0], l[3], l[2]], [nx * yn, 0, nz * yn], q % 2 ? [0.98, 0.96, 0.9] : [0.86, 0.74, 0.66]); }
        kubbe(a[0] + ux * (i + 0.5) * g + nx * D / 2, a[1] + uz * (i + 0.5) * g + nz * D / 2, Math.min(g, D) * 0.44, yk + 0.55, 16); }
      duvarda(o, a, ux, uz, nx, nz, -0.15, L + 0.15, 0, D + 0.15, yk, yk + 0.35, SOVE, [0.72, 0.78, 0.82]); }
    // Minare: girişin sağ köşesinde; kaide, çokgen gövde, mukarnaslı şerefe, petek, kurşun külah, alem
    const H = Math.max(24, R * 2.4 + 16), mx = a[0] + ux * 1.1 + nx * 0.2 - ux * 2.4, mz = a[1] + uz * 1.1 + nz * 0.2 - uz * 2.4, r0 = 0.95 + R * 0.02, y = alt; let sx = mx, sz = mz; if (yolaUzak(mx, mz) < 1.8) { sx = a[0] + ux * 1.4 - nx * 1.4; sz = a[1] + uz * 1.4 - nz * 1.4; }
    donel(o, sx, sz, [[r0 * 1.55, y - 1], [r0 * 1.55, y + 5], [r0 * 1.65, y + 5], [r0 * 1.65, y + 5.3], [r0, y + 7.2]], 4, TAS, 8);
    const sr = y + H * 0.7; donel(o, sx, sz, [[r0, y + 7.2], [r0 * 1.08, y + 7.2], [r0 * 1.08, y + 7.5], [r0 * 0.98, y + 7.5], [r0 * 0.9, sr - 1.5], [r0 * 1.05, sr - 1.5], [r0 * 1.05, sr - 1.15], [r0 * 1.3, sr - 1.0], [r0 * 1.3, sr - 0.7], [r0 * 1.6, sr - 0.55], [r0 * 1.6, sr - 0.2], [r0 * 1.85, sr], [r0 * 1.85, sr + 1.05], [r0 * 1.74, sr + 1.05], [r0 * 1.74, sr + 0.05], [r0 * 0.78, sr + 0.05], [r0 * 0.76, y + H * 0.86], [r0 * 0.95, y + H * 0.865], [r0 * 0.95, y + H * 0.875]], 4, SOVE, 16);
    donel(o, sx, sz, [[r0 * 0.98, y + H * 0.875], [r0 * 0.55, y + H * 0.955], [0.05, y + H * 1.06]], 7, KUR, 16); alem(sx, sz, y + H * 1.06, 0.75);
  }

  // ---- Yollar: zemine oturan şeritler, uçları yuvarlak ki kavşaklar kapansın ----
  const YAMA = 0.3, KAPLAMA = [0, [1.85, 1.62, 1.25], [0.72, 0.84, 0.88], [1.15, 0.78, 0.68]]; // krem, mavimsi gri, kırmızımsı parke
  function serit(o, y, X, Z, en, kalk, kat, ton, uc) {
    const p = y.p, N = p.length / 2, c = Array.isArray(ton) ? ton : [ton, ton, ton], pts = [];
    for (let i = 0; i < N; i++) { // 7 metrede bir nokta: yokuşta yol zemine gömülmez
      if (i) { const ax = p[i * 2 - 2], az = p[i * 2 - 1], bx = p[i * 2], bz = p[i * 2 + 1], L = Math.hypot(bx - ax, bz - az), k = Math.ceil(L / 5); for (let s = 1; s < k; s++) pts.push([ax + ((bx - ax) * s) / k, az + ((bz - az) * s) / k]); }
      pts.push([p[i * 2], p[i * 2 + 1]]);
    }
    let yol = 0, q0 = -1; const tas = 4, B = kat === 3 ? tas : kat === 6 ? 4 : 12;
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
  /** Yaya üst geçidi: beton tabla, basamaklı merdivenler, ayaklar ve demir korkuluk. Noktalar [x, mutlak yükseklik, z] */
  function ustGecit(o, { d, m }, X, Z) {
    const beton = [0.7, 0.69, 0.66], koyu = [0.16, 0.17, 0.19], ucer = (l) => Array.from({ length: l.length / 3 }, (_, i) => [l[i * 3], l[i * 3 + 1], l[i * 3 + 2]]);
    const kol = (P, yari, merdiven) => { for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz); if (L < 0.1) continue; const ux = dx / L, uz = dz / L, nx = -uz, nz = ux, e = merdiven || i === P.length - 1 ? 0 : 0.6, y = (s) => a[1] + ((b[1] - a[1]) * s) / L;
      const kut = (s0, s1, e0, e1, y0, y1, c) => prizma(o, [[s0, e0], [s1, e0], [s1, e1], [s0, e1]].map(([s, q]) => [a[0] + ux * s + nx * q, a[2] + uz * s + nz * q]), y0, y1, c), n = merdiven ? Math.max(1, Math.round(Math.abs(b[1] - a[1]) / 0.17)) : 1;
      for (let k = 0; k < n; k++) { const s0 = (k * L) / n, s1 = ((k + 1) * L) / n + (n < 2 ? e : 0), t = y((s0 + s1) / 2); kut(s0, s1, -yari, yari, t - 0.42, t, beton); }
      for (const q of [-yari, yari]) { for (let s = 0; s <= L; s += 1.4) kut(s - 0.03, s + 0.03, q - 0.03, q + 0.03, y(s) - 0.1, y(s) + 1.1, koyu);
        for (const h of [0.35, 0.72, 1.08]) for (const w of [1, -1]) { const p = (s, dy) => [a[0] + ux * s + nx * (q + 0.03 * w), y(s) + h + dy, a[2] + uz * s + nz * (q + 0.03 * w)], l = [p(0, -0.03), p(L, -0.03), p(L, 0.03), p(0, 0.03)]; dort(o, w > 0 ? [l[1], l[0], l[3], l[2]] : l, [nx * w, 0, nz * w], koyu); } }
    } };
    const P = ucer(d), ayak = (p) => { const y = yer(p[0] + X, p[2] + Z), e = 0.35; if (p[1] - y > 2) prizma(o, [[p[0] - e, p[2] - e], [p[0] + e, p[2] - e], [p[0] + e, p[2] + e], [p[0] - e, p[2] + e]], y - 0.5, p[1] - 0.4, beton); };
    kol(P, 1.6); ayak(P[0]); ayak(P.at(-1)); for (const l of m) { const q = ucer(l); kol(q, 1.3, true); if (q.length > 2) ayak(q[1]); }
    // Tablanın alt yüzü aşağıdan görünür
    for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (-(b[2] - a[2]) / L) * 1.6, nz = ((b[0] - a[0]) / L) * 1.6; for (const s of [1, -1]) { const l = [[a[0] + nx, a[1] - 0.42, a[2] + nz], [b[0] + nx, b[1] - 0.42, b[2] + nz], [b[0] - nx, b[1] - 0.42, b[2] - nz], [a[0] - nx, a[1] - 0.42, a[2] - nz]]; dort(o, s > 0 ? l : l.reverse(), [0, -1, 0], [0.5, 0.5, 0.48]); } }
  }
  /** Yaya geçidi: yolun enine 3,2 m */
  function gecit(o, [x, z, yon, w], X, Z) {
    const s = Math.sin(yon), c = Math.cos(yon), n = Math.ceil(w / 2.5), q = o.p.length / 3, e = w / 2 - 0.3;
    for (let i = 0; i <= n; i++) for (const b of [-1.6, 1.6]) { const a = -e + (2 * e * i) / n, px = x + s * b + c * a, pz = z + c * b - s * a; nokta(o, px, yer(px + X, pz + Z) + 0.145, pz, 0, 1, 0, (a + e) / 4, b > 0 ? 1 : 0, 9, [1, 1, 1]); }
    for (let i = 0; i < n; i++) { const k = q + i * 2; o.ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  }

  // İskele: su üstünde düz tabla, kenarında yan yüz ve ayaklar. Tabla yüksekliği ölçülmedi, 1,2 m kabul edildi
  const TABLA = 1.2;
  /** İskele kapısına inen yaya yolu meydanla aynı kaplamadadır */
  const iskeleYolu = (y, X, Z) => (M.iskele || []).some((k) => { for (let i = 0; i < y.p.length; i += 2) if (Math.hypot(y.p[i] + X - (k.x0 + k.x1) / 2, y.p[i + 1] + Z - k.z1) < 15) return true; return false; });
  /** Ayakları src/iskele.js'te ayrıca kurulan iskele mi */
  const ozelIskele = (x, z) => (M.iskele || []).some((k) => x > k.bas[0] - 5 && x < (k.yan?.[2] ?? k.x1) + 5 && z > k.bas[1] - 5 && z < k.z1 + 60);
  function iskeleKur(o, p, TABLA = 1.2, c = [0.78, 0.66, 0.52], dip = -5) {
    const P = []; for (let i = 0; i < p.length; i += 2) P.push(new THREE.Vector2(p[i], p[i + 1]));
    const q = o.p.length / 3; for (const v of P) nokta(o, v.x, TABLA, v.y, 0, 1, 0, v.x / 4, v.y / 4, c[0] > 1.9 ? 8 : 3, c);
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(P, [])) (P[b].x - P[a].x) * (P[d].y - P[a].y) - (P[b].y - P[a].y) * (P[d].x - P[a].x) > 0 ? o.ix.push(q + a, q + d, q + b) : o.ix.push(q + a, q + b, q + d);
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = a.distanceTo(b); if (L < 0.1) return; const nx = (b.y - a.y) / L, nz = -(b.x - a.x) / L, yuz = (x0, z0, x1, z1, y0, y1) => { const k = nokta(o, x0, y0, z0, nx, 0, nz, 0, 0, 8, [0.5, 0.43, 0.35]); nokta(o, x1, y0, z1, nx, 0, nz, 1, 0, 8, [0.5, 0.43, 0.35]); nokta(o, x1, y1, z1, nx, 0, nz, 1, 0.3, 8, c); nokta(o, x0, y1, z0, nx, 0, nz, 0, 0.3, 8, c); o.ix.push(k, k + 2, k + 1, k, k + 3, k + 2); };
      yuz(a.x, a.y, b.x, b.y, TABLA - 0.35, TABLA); if (dip < TABLA) for (let s = 1; s < L; s += 5) { const x = a.x + ((b.x - a.x) * s) / L, z = a.y + ((b.y - a.y) * s) / L, w = 0.15; yuz(x - (w * (b.x - a.x)) / L, z - (w * (b.y - a.y)) / L, x + (w * (b.x - a.x)) / L, z + (w * (b.y - a.y)) / L, dip, TABLA - 0.3); } });
  }
  const ozelXZ = xz;
  /** Meydandaki gölgelik: uydudan yeri ve rengi okundu, yüksekliği tahmin (sahne 7 m, pergola 3 m) */
  function golgelik(o, [tur, ...p], X, Z) { const y = yer(p[0] + X, p[1] + Z); iskeleKur(o, p, y + (tur === 9 ? 7 : 3), tur === 9 ? [2, 2, 2] : [0.72, 0.42, 0.34], y); }
  /** Meydan, otopark, saha: üçgenlere bölünür, büyükler zemine otursun diye parçalanır */
  const PM = SEHIR.parkeMeydan, MEYDAN = PM ? [ozelXZ(PM[0], PM[1]), PM[2]] : [[0, 0], -1]; // Türk-İş otoparkı: fotoğrafta gri parke, krem bordür ve sarı durdurucular
  function alan(o, [tur, ...p], X, Z) {
    const refuj = tur === 11 ? 0.17 : 0; if (refuj) tur = 4; // refüj çimi bordürün üst kotuna yakın
    const parke = tur === 1 && Math.hypot(p[0] + X - MEYDAN[0][0], p[1] + Z - MEYDAN[0][1]) < MEYDAN[1];
    let mx = 0, mz = 0; for (let i = 0; i < p.length; i += 2) { mx += (p[i] * 2) / p.length; mz += (p[i + 1] * 2) / p.length; }
    const bantli = tur === 7 && (M.iskele || []).some((k) => k.harf && Math.hypot(mx + X - k.harf.x, mz + Z - k.harf.z) < 70); // iskele meydanı: kahve baskı beton, açık bantlar
    const P = [], kat = parke ? 3 : [3, 2, 5, 7, 5, 3, 2, 3, 3][tur], c = parke ? [0.66, 0.67, 0.66] : bantli ? [0.84, 0.7, 0.58] : [[1.05, 1.03, 1], [0.82, 0.84, 0.84], [0.5, 0.66, 0.4], [0.78, 0.78, 0.75], [0.5, 0.62, 0.42], [1, 1, 1], [0.62, 0.8, 0.72], KAPLAMA[1], [1.85, 1.2, 0.95]][tur], kalk = [0.07, 0.065, 0.06, 0.055, 0.05, 0, 0.065, 0.07, 0.09][tur], olcek = parke ? 4 : tur === 1 || tur === 6 ? 12 : tur === 3 ? 2.3 : 5;
    for (let i = 0; i < p.length; i += 2) P.push(new THREE.Vector2(p[i], p[i + 1]));
    const koy = (v) => nokta(o, v.x, yer(v.x + X, v.y + Z) + kalk + refuj, v.y, 0, 1, 0, v.x / olcek, v.y / olcek, kat, c);
    // Otopark çizgileri: uzun kenarlardan içeri 5 m, 2,5 m arayla (otoparkın yeri gerçek, çizgi düzeni temsilî)
    if (tur === 1 && !parke) { const ic = (x, z) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i].y > z !== P[j].y > z && x < ((P[j].x - P[i].x) * (z - P[i].y)) / (P[j].y - P[i].y) + P[i].x) k = !k; return k; };
      P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = a.distanceTo(b); if (L < 12) return; const ux = (b.x - a.x) / L, uz = (b.y - a.y) / L; let nx = -uz, nz = ux; if (!ic((a.x + b.x) / 2 + nx, (a.y + b.y) / 2 + nz)) (nx = -nx), (nz = -nz);
        for (let s = 1.2; s < L - 1; s += 2.5) { const n = (e, d) => [a.x + ux * (s + e) + nx * d, a.y + uz * (s + e) + nz * d], q = [n(-0.06, 0.3), n(0.06, 0.3), n(0.06, 5.1), n(-0.06, 5.1)]; if (!ic(...n(0, 11)) || q.some((v) => !ic(...v))) continue; let A = 0; q.forEach((v, k) => { const w = q[(k + 1) % 4]; A += v[0] * w[1] - w[0] * v[1]; }); if (A > 0) q.reverse(); const k = o.p.length / 3; for (const v of q) nokta(o, v[0], yer(v[0] + X, v[1] + Z) + kalk + 0.012, v[1], 0, 1, 0, v[0] / 4, v[1] / 4, 8, [1.25, 1.25, 1.22]); o.ix.push(k, k + 1, k + 2, k, k + 2, k + 3); } }); }
    const bol = (a, b, d, n) => {
      const e = [a.distanceTo(b), b.distanceTo(d), d.distanceTo(a)], m = Math.max(...e);
      if (m < 11 || !n) { const q = koy(a); koy(b); koy(d); (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) > 0 ? o.ix.push(q, q + 2, q + 1) : o.ix.push(q, q + 1, q + 2); return; }
      const [s, t, u] = m === e[0] ? [a, b, d] : m === e[1] ? [b, d, a] : [d, a, b], w = s.clone().add(t).multiplyScalar(0.5);
      bol(s, w, u, n - 1); bol(w, t, u, n - 1);
    };
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(P, [])) bol(P[a], P[b], P[d], 9);
    if (bantli) { const ic = (x, z) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i].y > z !== P[j].y > z && x < ((P[j].x - P[i].x) * (z - P[i].y)) / (P[j].y - P[i].y) + P[i].x) k = !k; return k; }, xs = P.map((v) => v.x), zs = P.map((v) => v.y), A = 7, e = 0.22;
      for (const d of [0, 1]) { const [u0, u1, w0, w1] = d ? [Math.min(...zs), Math.max(...zs), Math.min(...xs), Math.max(...xs)] : [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], O = d ? X : Z; for (let w = Math.ceil((w0 + O) / A) * A - O; w < w1; w += A) for (let u = u0; u < u1; u += 2) { const q = [[u, w - e], [u, w + e], [u + 2, w + e], [u + 2, w - e]].map(([a, b]) => (d ? [b, a] : [a, b])); if (q.some((v) => !ic(...v))) continue; if (d) q.reverse(); const k = o.p.length / 3; for (const v of q) nokta(o, v[0], yer(v[0] + X, v[1] + Z) + kalk + 0.014 + d * 0.002, v[1], 0, 1, 0, v[0] / 4, v[1] / 4, 8, [1.25, 1.18, 1.06]); o.ix.push(k, k + 1, k + 2, k, k + 2, k + 3); } } }
    if (parke) { const E = ozelXZ(41.34244, 36.25995); P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = a.distanceTo(b); if (L < 3 || Math.hypot((a.x + b.x) / 2 + X - E[0], (a.y + b.y) / 2 + Z - E[1]) > 75) return;
      const ux = (b.x - a.x) / L, uz = (b.y - a.y) / L, kutu = (s0, s1, w0, w1, h, c) => { const k = [[s0, w0], [s1, w0], [s1, w1], [s0, w1]].map(([s, w]) => [a.x + ux * s + uz * w, a.y + uz * s - ux * w]), y = k.map(([x, z]) => yer(x + X, z + Z) + 0.06), q = o.p.length / 3; k.forEach(([x, z], j) => nokta(o, x, y[j] + h, z, 0, 1, 0, x / 4, z / 4, 6, c)); o.ix.push(q, q + 2, q + 1, q, q + 3, q + 2); o.ix.push(q, q + 1, q + 2, q, q + 2, q + 3); k.forEach(([x, z], j) => { const m = (j + 1) % 4, [x2, z2] = k[m], D = Math.hypot(x2 - x, z2 - z), n0 = (z2 - z) / D, n1 = -(x2 - x) / D, t = nokta(o, x, y[j] - 0.1, z, n0, 0, n1, 0, 0, 6, c); nokta(o, x2, y[m] - 0.1, z2, n0, 0, n1, 0.2, 0, 6, c); nokta(o, x2, y[m] + h, z2, n0, 0, n1, 0.2, 0.1, 6, c); nokta(o, x, y[j] + h, z, n0, 0, n1, 0, 0.1, 6, c); o.ix.push(t, t + 2, t + 1, t, t + 3, t + 2, t, t + 1, t + 2, t, t + 2, t + 3); }); };
      for (let s = 0; s < L; s += 8) kutu(s, Math.min(L, s + 8), -0.45, 0.45, 0.12, [1.75, 1.66, 1.45]); for (let s = 1.6; s < L - 1.6; s += 2.6) kutu(s - 0.8, s + 0.8, -0.1, 0.1, 0.26, [1.9, 1.5, 0.25]); }); }
  }

  // ---- Ağaçlar ----
  const turler = [orman(3, 9), orman(8, 7), kayisi(5, 6), cam(4, 9), cam(9, 7), yuvarlak(6, 5), yuvarlak(11, 5), orman(21, 10), yuvarlak(17, 6), karacam(13, 11), karacam(29, 10), fistik(23, 7), alcakCam(31, 3.4)].map((l) => l.map((q) => ({ yakin: q.geo, geo: q.far || q.geo, mat: q.mat, depth: q.depth, shadow: q.shadow })));
  const BOYLAR = turler.map((t) => Math.max(...t.map((q) => { q.geo.computeBoundingBox(); return q.geo.boundingBox.max.y; })));
  /** Ağacın konumundan gelen yeşil tonu: kimi sarıya, kimi koyuya çalar */
  const YES = new THREE.Color(), yesil = (x, z) => { const a = Math.abs(Math.sin(x * 3.17 + z * 1.91) * 9301.7) % 1, b = (a * 53.7) % 1, l = 0.8 + b * 0.38; return YES.setRGB(l * (0.9 + a * 0.28), l * (0.97 + a * 0.06), l * (1.05 - a * 0.25)); };
  function agaclar(kok, a, X, Z, r) {
    const l = turler.map(() => []), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
    for (let i = 0; i < a.length; i += 3) {
      const kodT = Math.min(6, (a[i + 2] / 100) | 0), bo = a[i + 2] - kodT * 100, zr = r();
      const olcu = bo >= 3, h1 = Math.abs(Math.sin(a[i] * 12.99 + a[i + 1] * 78.23) * 43758.5) % 1, h2 = (h1 * 97.3) % 1, h3 = (h1 * 631.7) % 1; let tk = kodT === 3 ? (h1 < 0.5 ? 9 : 10) : kodT === 4 ? 11 : kodT === 5 ? 12 : kodT === 6 ? 7 : kodT === 1 ? 3 + ((zr * 2) | 0) : kodT === 2 ? 5 + ((zr * 2) | 0) : bo > 6 && zr < 0.3 ? 3 + ((zr * 6.6) | 0) : bo < 6.5 && zr > 0.55 ? 5 + ((zr * 20) | 0) % 2 : ((zr * 37) | 0) % 3; if (tk === 0 && h1 < 0.45) tk = 7; else if (tk > 4 && tk < 7 && h1 < 0.4) tk = 8; const s = olcu ? (bo / BOYLAR[tk]) * (kodT > 2 && kodT < 5 ? 0.88 : 1) : (bo === 2 ? 1.15 : 0.8) + r() * 0.5; // 3 ve üstü: uydudan ölçülen metre
      l[tk].push(M4.clone().compose(new THREE.Vector3(a[i], yer(a[i] + X, a[i + 1] + Z), a[i + 1]), Q.setFromEuler(new THREE.Euler((h2 - 0.5) * (kodT === 5 ? 0.42 : 0.11), r() * 6.28, (h3 - 0.5) * (kodT === 5 ? 0.42 : 0.11))), new THREE.Vector3((olcu && kodT < 3 ? s * 1.3 : s) * (0.82 + h2 * 0.36), olcu ? s * (0.93 + h3 * 0.14) : s * (0.9 + r() * 0.25), (olcu && kodT < 3 ? s * 1.3 : s) * (0.82 + h3 * 0.36)))); // her ağacın eni, eğimi ve yeşili farklı
    }
    const out = [], yakin = (out.yakin = []);
    turler.forEach((t, k) => { const mm = []; l[k].forEach((x, i) => yakin.push({ x: x.elements[12] + X, z: x.elements[14] + Z, X, Z, k, i, M: x, mm })); if (l[k].length) for (const q of t) {
      const m = new THREE.InstancedMesh(q.geo, q.mat, l[k].length);
      l[k].forEach((x, i) => { m.setMatrixAt(i, x); if (q.depth) m.setColorAt(i, yesil(x.elements[12] + X, x.elements[14] + Z)); });
      m.castShadow = !!q.shadow; m.receiveShadow = false;
      if (q.depth) m.customDepthMaterial = q.depth;
      m.computeBoundingSphere();
      kok.add(m); out.push(m); mm.push(m);
    } });
    return out;
  }
  // Yakındaki ağaçlar ayrıntılı modelle çizilir; parçadaki sade eşleri o sırada gizlenir
  const YAKIN = 48, havuz = turler.map((t) => t.map((q) => { const m = new THREE.InstancedMesh(q.yakin, q.mat, YAKIN); m.castShadow = !!q.shadow; m.receiveShadow = true; if (q.depth) m.customDepthMaterial = q.depth; m.frustumCulled = false; if (q.depth) m.setColorAt(0, YES.setRGB(1, 1, 1)); m.count = 0; m.visible = false; scene.add(m); return m; })), SIFIR = new THREE.Matrix4().makeScale(0, 0, 0);
  let gizli = [], ax = 1e9, az = 1e9, an = -1;
  function yakinAgac(x, z) {
    let n = 0; for (const t of parca.values()) if (t.agac) n++; if (Math.hypot(x - ax, z - az) < 7 && n === an) return; ax = x; az = z; an = n;
    const yaz = (a, M) => { for (const m of a.mm) { m.setMatrixAt(a.i, M); m.instanceMatrix.needsUpdate = true; } }, sec = turler.map(() => []);
    for (const t of parca.values()) if (t.agac && x > t.i * T - 60 && x < t.i * T + T + 60 && z > t.j * T - 60 && z < t.j * T + T + 60) for (const a of t.agac.yakin) { const d = Math.hypot(a.x - x, a.z - z); if (d < 60) sec[a.k].push([d, a]); }
    const yeni = new Set(), M = new THREE.Matrix4(); sec.forEach((l, k) => { l.sort((p, q) => p[0] - q[0]); l.length = Math.min(l.length, YAKIN); l.forEach(([, a], i) => { yeni.add(a); M.copy(a.M); M.elements[12] += a.X; M.elements[14] += a.Z; for (const m of havuz[k]) { m.setMatrixAt(i, M); if (m.instanceColor) m.setColorAt(i, yesil(M.elements[12], M.elements[14])); } }); for (const m of havuz[k]) { m.count = l.length; m.visible = l.length > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } });
    for (const a of gizli) if (!yeni.has(a)) yaz(a, a.M); for (const a of yeni) if (!gizli.has?.(a)) yaz(a, SIFIR); gizli = yeni;
  }

  // ---- Parça akışı ----
  const parca = new Map(), sira = [];
  function kur(key, i, j, v) {
    const t = parca.get(key);
    if (!t || !v) return;
    const X = i * T, Z = j * T, r = rng(i * 7919 + j * 104729 + 13), B = ag(), Y = ag();
    IL = ilceBul(X + T / 2, Z + T / 2).gorunum; t.balkon = []; t.klima = []; cepheIsle(v, X, Z);
    yolDuzen = []; for (const y of v.y) if (y.k < 2) for (let q = 2; q < y.p.length; q += 2) yolDuzen.push([y.p[q - 2], y.p[q - 1], y.p[q], y.p[q + 1], y.w / 2]);
    binaDuzen = v.b; alanDuzen = v.p.filter((q) => q[0] !== 4 && q[0] < 9); const rb = rng(i * 331 + j * 7541 + 5);
    for (const b of M.bulvar || []) if (b.tabelasiz) v.s = (v.s || []).filter((s) => !b.tabelasiz.includes(M.adlar[s[5]])); // adı sokak görünümünden çizilen ön yapıda yazan işletmeler
    for (const q of v.s || []) q.serit = null;
    for (const b of v.b) bina(B, b, r, v.s || [], X, Z, t.balkon, t.klima);
    if (IL.binaEtegi) for (const b of v.b) { etek(Y, Array.from({ length: (b.length - 5) / 2 }, (_, q) => [b[5 + q * 2], b[6 + q * 2]]), X, Z); if (b[0] % 10 < 2 && b[1] > 5 && !b.oz && IL.onBahce) bahce(B, Y, b, X, Z, rb, v.s || []); }
    for (const q of v.u || []) ustGecit(B, q, X, Z);
    for (const q of v.k || []) kaldirim(Y, q, X, Z);
    for (const q of v.g || []) gecit(Y, q, X, Z);
    for (const q of v.d || []) duvar(Y, q, X, Z);
    for (const p of v.p) p[0] === 5 ? iskeleKur(Y, p.slice(1), TABLA, undefined, ozelIskele(p[1] + X, p[2] + Z) ? 9 : -5) : p[0] > 8 && p[0] < 11 ? golgelik(Y, p, X, Z) : alan(Y, p, X, Z);
    for (const y of v.y) {
      const [k, w] = [y.k, y.w];
      serit(Y, y, X, Z, w, k === 2 ? 0.08 : k === 0 ? 0.12 : 0.1, k === 3 ? 4 : y.b ? 2 : k === 2 || y.c === 3 ? 3 : y.s > 2 ? 1 : y.s === 2 ? 0 : 2, y.b ? [1.75, 1.05, 0.78] : y.c === 1 && iskeleYolu(y, X, Z) ? [0.84, 0.7, 0.58] : y.c ? KAPLAMA[y.c] : k === 2 ? 1.08 : 0.74, true); // bisiklet yolu uyduda turuncu görünüyor
    }
    for (const p of v.r || []) serit(Y, { p }, X, Z, 3, 0.135, 6, 1, false);
    for (const y of simgeYazi.splice(0)) t.kok.add(yaziMesh(y));
    if (B.ix.length) { const m = bitir(B, matBina); m.castShadow = m.receiveShadow = true; t.kok.add(m); }
    if (Y.ix.length) { const m = bitir(Y, matYol); m.receiveShadow = true; t.kok.add(m); }
    t.agac = agaclar(t.kok, v.a, X, Z, r);
    Object.assign(t, { veri: v, hazir: true });
    t.kok.updateMatrixWorld(true);
    olay.kur?.(t, key);
  }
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
    yakinAgac(x, z);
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
  const kutular = new WeakMap();
  /** Daireyi binalardan dışarı iter; çarpma varsa yüzey yönünü verir */
  function carp(x, z, R, tek) {
    let sonuc = null;
    for (const t of tek ? [tek] : yanlar(x, z, 40)) {
      const lx = x - t.i * T, lz = z - t.j * T;
      for (const b of t.veri.b) {
        const n = b.length;
        if (Math.abs(b[5] - lx) > 160 || Math.abs(b[6] - lz) > 160) continue;
        let kt = kutular.get(b); if (!kt) { kt = [1e9, 1e9, -1e9, -1e9]; for (let i = 5; i < n; i += 2) { kt[0] = Math.min(kt[0], b[i]); kt[1] = Math.min(kt[1], b[i + 1]); kt[2] = Math.max(kt[2], b[i]); kt[3] = Math.max(kt[3], b[i + 1]); } kutular.set(b, kt); }
        if (lx < kt[0] - R || lx > kt[2] + R || lz < kt[1] - R || lz > kt[3] + R) continue;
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
  /** Daireyi refüj çitinden, palmiye ve ağaç gövdesinden dışarı iter (yalnız oyuncu için) */
  const ekEngel = new Map();
  /** Veride olmayan engel (iskele korkuluğu, direk, kafe): [x, z, ux, uz, r], parça ±1 birim uzanır */
  const engelEkle = (l) => { for (const e of l) { const k = Math.floor(e[0] / 8) + "_" + Math.floor(e[1] / 8); (ekEngel.get(k) || ekEngel.set(k, []).get(k)).push(e); } };
  const engel = (x, z, R) => {
    let s = null; const G = 8;
    if (ekEngel.size) for (let i = Math.floor(x / G) - 1, a = i + 2; i <= a; i++) for (let j = Math.floor(z / G) - 1, b = j + 2; j <= b; j++) for (const [ax, az, ux, uz, r] of ekEngel.get(i + "_" + j) || []) { const q = Math.max(-1, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), ex = x - ax - ux * q, ez = z - az - uz * q, d = Math.hypot(ex, ez), it = R + r - d; if (it > 0 && (!s || it > s.it)) s = { it, nx: ex / (d || 1), nz: ez / (d || 1) }; }
    for (const t of yanlar(x, z, 4)) {
      if (!t.engel) { const m = (t.engel = new Map()), ek = (X, Z, e) => { const k = Math.floor(X / G) + "_" + Math.floor(Z / G); (m.get(k) || m.set(k, []).get(k)).push(e); }, n = t.veri.n || [], a = t.veri.a || [];
        for (let i = 0; i < n.length; i += 4) if (n[i] === 14 || n[i] === 4) ek(n[i + 1], n[i + 2], n[i] === 14 ? [n[i + 1], n[i + 2], Math.cos(n[i + 3]), -Math.sin(n[i + 3]), 0.05] : [n[i + 1], n[i + 2], 0, 0, 0.24]);
        for (let i = 0; i < a.length; i += 3) ek(a[i], a[i + 1], [a[i], a[i + 1], 0, 0, 0.16]); }
      const lx = x - t.i * T, lz = z - t.j * T, ci = Math.floor(lx / G), cj = Math.floor(lz / G);
      for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const [ax, az, ux, uz, r] of t.engel.get(i + "_" + j) || []) { const q = Math.max(-1, Math.min(1, (lx - ax) * ux + (lz - az) * uz)), ex = lx - ax - ux * q, ez = lz - az - uz * q, d = Math.hypot(ex, ez), it = R + r - d; if (it > 0 && (!s || it > s.it)) s = { it, nx: ex / (d || 1), nz: ez / (d || 1) }; }
    }
    return s;
  };
  /** Tramvay rayına uzaklık R'den az mı */
  const rayda = (x, z, R) => { for (const t of yanlar(x, z, R)) for (const p of t.veri.r || []) for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2] + t.i * T, az = p[i - 1] + t.j * T, dx = p[i] + t.i * T - ax, dz = p[i + 1] + t.j * T - az, s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * s, z - az - dz * s) < R) return true; } return false; };
  /** Yolun ve kaldırımın üst yüzeyi: tekerlek ve ayak buraya basar */
  const iskelede = (x, z) => { for (const t of yanlar(x, z, 200)) for (const p of t.veri.p) { if (p[0] !== 5) continue; const X = x - t.i * T, Z = z - t.j * T; let c = false; for (let i = 1, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > Z !== p[j + 1] > Z && X < ((p[j] - p[i]) * (Z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c) return true; } return false; };
  /** İskelenin kıyı ucu: meydandan tablaya çıkan 7 m'lik rampa */
  const rampada = (x, z) => { for (const k of M.iskele || []) if (x > k.x0 && x < k.x1 && z >= k.z1 - 0.2 && z < k.z1 + 7) { const a = yer(x, k.z1 + 7) + 0.06, t = Math.min(1, (k.z1 + 7 - z) / 7); return Math.max(yer(x, z) + 0.03, a + (TABLA - a) * t); } return null; };
  const yuzey = (x, z, y) => { const rm = rampada(x, z); if (rm !== null) return rm; if (yer(x, z) < TABLA && iskelede(x, z)) return TABLA; if (!y) return yer(x, z) + 0.03; const d = Math.abs((x - y.x) * Math.cos(y.yon) - (z - y.z) * Math.sin(y.yon)), e = y.w / 2, k = y.k > 1 ? 0 : y.w > 5 ? (y.k ? 1.6 : 2.4) : 0; return yer(x, z) + (d < e ? 0.12 : d < e + k ? 0.12 + 0.14 * Math.min(1, (d - e) / 0.2) : 0.03); };
  const semt = (x, z) => { let b = [1500, ""]; for (const [ad, a, c] of M.semt) { const d = Math.hypot(a - x, c - z); if (d < b[0]) b = [d, ad]; } return b[1]; };
  return { M, olay, yer, yuzey, iskelede, yol, rayda, carp, engel, engelEkle, semt, guncelle, parca, mesgul: () => bekleyen + sira.length };
}
