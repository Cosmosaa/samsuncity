// Simge yapılar: veri/simge/*.json kartındaki katman tarifinden, binanın gerçek taban izi üstüne kurulur. Kodda yapı adı geçmez.
// Kart: { ad, yer:[enlem,boylam], boy, katman:[...], serit:[...], kutu:[...], kubbe, yazi:[...], kaynak }
// katman: { y:[alt,üst], ic: içeri çekme m (eksi: dışarı taşar), tur: cam|bant|lamel|izgara|duz, renk, kayit, ara, kat }
// bantYon: { yon, yay, y:[...], h, renk } o yöne bakan kenarlarda kat bantları (kıvrımlı teras)
// serit/kutu/yazi bir cepheye konur: yon = cephenin baktığı yön (derece, 0 kuzey, 90 doğu); s = dışarıdan bakana göre soldan sağa 0..1
import * as THREE from "three";

export function simgeKur({ nokta, dort, duvarda, donel, CAM, DUZ }) {
  /** Çokgeni kenarları kadar içeri çeker (d < 0: dışarı) */
  function cek(P, d) {
    if (!d) return P;
    const n = P.length, K = P.map((a, i) => { const b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { u, p: [a[0] - u[1] * d, a[1] + u[0] * d] }; });
    return K.map((k, i) => { const o = K[(i + n - 1) % n], D = o.u[0] * k.u[1] - o.u[1] * k.u[0]; if (Math.abs(D) < 0.08) return k.p; const t = ((k.p[0] - o.p[0]) * k.u[1] - (k.p[1] - o.p[1]) * k.u[0]) / D; return [o.p[0] + o.u[0] * t, o.p[1] + o.u[1] * t]; });
  }
  const kenarlar = (P) => P.map((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return { a, b, L, ux: dx / L, uz: dz / L, nx: dz / L, nz: -dx / L }; });
  function kapak(o, P, y, c, ust = true) {
    const v = P.map((p) => new THREE.Vector2(...p)), q = o.p.length / 3; for (const p of P) nokta(o, p[0], y, p[1], 0, ust ? 1 : -1, 0, p[0] / 4, p[1] / 4, 6, c);
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(v, [])) { const s = (v[b].x - v[a].x) * (v[d].y - v[a].y) - (v[b].y - v[a].y) * (v[d].x - v[a].x) > 0 !== ust; s ? o.ix.push(q + a, q + b, q + d) : o.ix.push(q + a, q + d, q + b); }
  }
  /** Yöne en çok bakan, uzun cephe */
  const cephe = (P, yon) => { const x = Math.sin((yon * Math.PI) / 180), z = -Math.cos((yon * Math.PI) / 180); return kenarlar(P).reduce((e, k) => { const p = (k.nx * x + k.nz * z) * 60 + Math.min(k.L, 60); return !e || p > e.p ? { ...k, p } : e; }, null); };
  return function (o, P, K, alt, taban, yazilar) {
    let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) P = [...P].reverse();
    for (const k of kenarlar(P)) dort(o, [[k.a[0], alt, k.a[1]], [k.b[0], alt, k.b[1]], [k.b[0], taban + 0.25, k.b[1]], [k.a[0], taban + 0.25, k.a[1]]], [k.nx, 0, k.nz], [0.42, 0.41, 0.4]);
    kapak(o, P, taban + 0.25, [0.55, 0.54, 0.52]);
    for (const m of K.katman) {
      const Q = cek(P, m.ic || 0), [y0, y1] = m.y.map((v) => v + taban), H = m.kat || y1 - y0, fs = Math.max(1, Math.round((y1 - y0) / H)), h = (y1 - y0) / fs, rk = m.renk || [0.8, 0.8, 0.78], ky = m.kayit || [0.12, 0.13, 0.14];
      for (const k of kenarlar(Q)) {
        if (k.L < 0.2) continue; const { a, ux, uz, nx, nz, L } = k, kutu = (s0, s1, d0, d1, h0, h1, c) => duvarda(o, a, ux, uz, nx, nz, s0, s1, d0, d1, h0, h1, c), duvar = (h0, h1, c, kt, uv) => dort(o, [[a[0], h0, a[1]], [k.b[0], h0, k.b[1]], [k.b[0], h1, k.b[1]], [a[0], h1, a[1]]], [nx, 0, nz], c, kt, uv);
        duvar(y0, y1, m.tur === "duz" || m.tur === "lamel" ? m.zemin || rk : m.cam || [0.5, 0.56, 0.6], m.tur === "duz" || m.tur === "lamel" ? 4 : 9010, m.tur === "duz" || m.tur === "lamel" ? DUZ : CAM);
        if (m.tur === "duz") continue; const n = Math.max(1, Math.round(L / (m.ara || 2.4))), en = L / n;
        if (m.tur === "lamel") { for (let i = 0; i < n; i++) kutu((i + 0.5) * en - 0.06, (i + 0.5) * en + 0.06, 0.05, m.derin || 0.35, y0, y1, rk); kutu(0, L, 0, (m.derin || 0.35) + 0.04, y1 - 0.18, y1, rk); kutu(0, L, 0, (m.derin || 0.35) + 0.04, y0, y0 + 0.14, rk); continue; }
        const d = m.derin || 0.09, e = m.ince || 0.05; for (let i = 0; i <= n; i++) kutu(Math.max(0, i * en - e), Math.min(L, i * en + e), 0, d, y0, y1, m.tur === "izgara" ? rk : ky);
        if (m.tur === "izgara") { const r = Math.round((y1 - y0) / (m.sira || 1)); for (let f = 0; f <= r; f++) { const y = y0 + ((y1 - y0) * f) / r; kutu(0, L, 0, d + 0.02, y - (m.dolu || 0.12) / 2, y + (m.dolu || 0.12) / 2, rk); } }
        else for (let f = 0; f <= fs; f++) { const y = y0 + f * h, q = m.tur === "bant" ? h * (m.oran || 0.5) : 0.4; if (f < fs) kutu(0, L, 0, m.tur === "bant" ? 0.22 : d + 0.03, y, y + q, m.tur === "bant" ? rk : m.doseme || rk); else kutu(0, L, 0, m.tur === "bant" ? 0.22 : d + 0.03, y - 0.35, y, m.tur === "bant" ? rk : m.doseme || rk); }
      }
      if (m.y[0] > 1) kapak(o, Q, y0, rk, false); kapak(o, Q, y1, m.ust || [0.55, 0.55, 0.54]);
    }
    if (K.kubbe) { const { r: R, y, yuk } = K.kubbe, m = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]); donel(o, m[0], m[1], [[R, taban + y], [R, taban + y + 0.8], ...[0.2, 0.45, 0.7, 0.9, 1].map((t) => [R * Math.cos((t * Math.PI) / 2) + 0.01, taban + y + 0.8 + yuk * Math.sin((t * Math.PI) / 2)])], 6, K.kubbe.renk || [0.62, 0.7, 0.74], 28); }
    if (K.bantYon) { const b = K.bantYon, x = Math.sin((b.yon * Math.PI) / 180), z = -Math.cos((b.yon * Math.PI) / 180), e = Math.cos((b.yay * Math.PI) / 180); for (const k of kenarlar(cek(P, b.ic))) if (k.nx * x + k.nz * z > e && k.L > 0.3) for (const y of b.y) duvarda(o, k.a, k.ux, k.uz, k.nx, k.nz, 0, k.L, -1.6, 0, taban + y, taban + y + b.h, b.renk); }
    for (const t of K.kutu || []) { const k = cephe(P, t.yon), s = [1 - t.s[1], 1 - t.s[0]].map((v) => v * k.L); duvarda(o, k.a, k.ux, k.uz, k.nx, k.nz, s[0], s[1], t.d[0], t.d[1], taban + t.y[0], taban + t.y[1], t.renk); }
    // Duvar düzleminde kıvrılan kalın şerit (kemer)
    for (const t of K.serit || []) { const k = cephe(P, t.yon), yer = ([s, y], d) => [k.a[0] + k.ux * (1 - s) * k.L + k.nx * d, taban + y, k.a[1] + k.uz * (1 - s) * k.L + k.nz * d], N = t.nokta, w = t.en / 2, d = t.derin || 0.7;
      const yan = N.map((p, i) => { const a = N[Math.max(0, i - 1)], b = N[Math.min(N.length - 1, i + 1)], X = (b[0] - a[0]) * k.L, Y = b[1] - a[1], l = Math.hypot(X, Y) || 1; return [[p[0] - (Y / l) * w / k.L, p[1] + (X / l) * w], [p[0] + (Y / l) * w / k.L, p[1] - (X / l) * w]]; });
      const yuz = (l, n) => { const q = o.p.length / 3; for (const p of l) nokta(o, ...p, ...n, ...DUZ, 4, t.renk); o.ix.push(q, q + 1, q + 2, q, q + 2, q + 3, q, q + 2, q + 1, q, q + 3, q + 2); };
      for (let i = 1; i < N.length; i++) { const [A1, B1] = yan[i - 1], [A2, B2] = yan[i]; yuz([yer(A1, d), yer(A2, d), yer(B2, d), yer(B1, d)], [k.nx, 0, k.nz]); yuz([yer(A1, 0), yer(A2, 0), yer(A2, d), yer(A1, d)], [0, 1, 0]); yuz([yer(B1, d), yer(B2, d), yer(B2, 0), yer(B1, 0)], [0, -1, 0]); } }
    for (const t of K.yazi || []) { const k = cephe(P, t.yon), s = (1 - t.s) * k.L, d = t.d ?? 0.8; yazilar.push({ ...t, x: k.a[0] + k.ux * s + k.nx * d, y: taban + t.y, z: k.a[1] + k.uz * s + k.nz * d, don: Math.atan2(k.nx, k.nz) }); }
  };
}

const doku = new Map();
/** Işıklı harf tabela: saydam zemin üstüne yazı; t.h harf yüksekliği m, t.egim açı (derece) */
export function yaziMesh(t) {
  const ad = t.metin + t.renk; let m = doku.get(ad);
  if (!m) { const c = document.createElement("canvas"), g = c.getContext("2d"), f = '900 96px "Arial Black",Arial,sans-serif'; g.font = f; c.width = Math.ceil(g.measureText(t.metin).width) + 16; c.height = 128; g.font = f; g.textBaseline = "middle"; g.fillStyle = t.renk; g.fillText(t.metin, 8, 66); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; m = { oran: c.width / 128, mat: new THREE.MeshStandardMaterial({ map: x, alphaTest: 0.4, roughness: 0.5, side: THREE.DoubleSide }) }; doku.set(ad, m); }
  const e = new THREE.Mesh(new THREE.PlaneGeometry(t.h * 1.6 * m.oran, t.h * 1.6), m.mat); e.position.set(t.x, t.y, t.z); e.rotation.set(0, t.don, ((t.egim || 0) * Math.PI) / 180, "YXZ"); return e;
}
