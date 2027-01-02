// Fotoğrafa ya da sokak görünümüne bakılarak tanımlanan binaların üç boyutlu ön yüzü: cam bant, çıkma çerçeve, balkon, ahşap dikme, tente.
// Tanım veri/cephe/*.json içindeki "onyuz" alanındadır; bina izi ve boyu harita parçasından gelir.
//   yon: bakılan yön (derece) · yan: 1 ise yan duvarlar da aynı işlenir · kat: alttan üste kat listesi
//   kat: { tip: "bant" | "balkon" | "dikme", cam: renk, cer: çerçeve rengi, cik: çıkma (m), par: korkuluk rengi, bol: aralık }
//   tente: { renk, serit: ikinci renk, d: çıkma, y: yükseklik, bas: ek yapının derinliği }
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { R, kutu } from "./iskele.js";
import { yuz } from "./salon.js";

export function onyuzKur(scene, sehir) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), cam = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.45, envMapIntensity: 2.4 }), saydam = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.55 }), kumas = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const liste = new Map();
  function kur({ c, P, ust, top }) {
    const o = c.onyuz, D = [], C = [], S = [], T = [], Y = [], yx = Math.sin((o.yon * Math.PI) / 180), yz = -Math.cos((o.yon * Math.PI) / 180), K = o.kat.length, y0 = ust + (o.zemin || 3.7), kh = (top - y0) / K;
    const A = P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0);
    const uzun = P.reduce((e, p, i) => { const q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = ((A > 0 ? 1 : -1) * ((q[1] - p[1]) * yx - (q[0] - p[0]) * yz)) / L > 0.8 ? L : 0; return u > e[0] ? [u, i] : e; }, [0, -1])[1];
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), sg = A > 0 ? 1 : -1, n = [(sg * (q[1] - p[1])) / L, (-sg * (q[0] - p[0])) / L], nokta = n[0] * yx + n[1] * yz, on = nokta > 0.8; if (L < 3.5 || (!on && !(o.yan && Math.abs(nokta) < 0.5))) return;
      // Yerel eksen: x kenar boyunca, z dışa
      const M = new THREE.Matrix4().makeRotationY(Math.atan2(n[0], n[1])).setPosition((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2), k = (l, x0, x1, a, b, d0, d1, r) => { const g = R(kutu(x1 - x0, b - a, d1 - d0), r, (x0 + x1) / 2, (a + b) / 2, (d0 + d1) / 2); g.applyMatrix4(M); l.push(g); }, h = L / 2;
      o.kat.forEach((t, f) => {
        const a = y0 + f * kh, b = a + kh, m = t.pay ?? 0.35, e = on ? t.cik ?? 0.25 : 0.14, bol = t.bol || 1.6, N = Math.max(2, Math.round((L - 2 * m) / bol)), w = (L - 2 * m) / N, koyu = t.dog || "#1c1e21";
        if (t.tip === "dikme") { // ahşap dikmeler arasında dar pencereler
          k(D, -h, h, a, b, 0, 0.06, t.cer); for (let s = -h + 0.1; s < h; s += 0.34) k(D, s, s + 0.2, a + 0.05, b - 0.05, 0.06, 0.14, Math.round(s * 7) % 3 ? t.cer : t.cer2 || t.cer); for (let s = -h + 1.6; s < h - 1.6; s += 3.3) { k(C, s, s + 1.25, a + 0.5, b - 0.35, 0.1, 0.17, t.cam); k(D, s + 0.6, s + 0.65, a + 0.5, b - 0.35, 0.17, 0.2, koyu); } k(D, -h - 0.05, h + 0.05, b - 0.14, b + 0.02, 0, 0.22, t.par || t.cer); return;
        }
        if (t.tip === "balkon") { // döşeme taşar; arkada boydan cam kapılar, önde korkuluk
          if (t.yarim && on) { // sol yanı pencereli duvar, balkon yalnız sağda
            const xs = -h + L * t.yarim, d = t.cik ?? 1.3; for (const [x0, x1] of [[-h + 1.1, xs - 0.5]]) { k(C, x0, x1, a + 0.95, b - 0.55, 0.01, 0.06, t.cam); for (let j = 0; j <= 3; j++) { const x = x0 + ((x1 - x0) * j) / 3; k(D, x - 0.04, x + 0.04, a + 0.95, b - 0.55, 0.02, 0.1, "#f4f5f5"); } k(D, x0, x1, a + 0.88, a + 0.97, 0, 0.14, "#f4f5f5"); k(D, x0, x1, b - 0.57, b - 0.49, 0, 0.1, "#f4f5f5"); }
            k(D, xs, h + 0.25, a - 0.18, a + 0.12, 0, d, t.cer); k(C, xs + 0.2, h - 0.3, a + 0.14, b - 0.5, 0.02, 0.07, t.cam); for (let x = xs + 0.2; x < h; x += 1.25) k(D, x - 0.05, x + 0.05, a + 0.12, b - 0.45, 0.02, 0.12, "#f4f5f5"); for (let x = xs + 0.05; x < h + 0.25; x += 0.12) k(D, x, x + 0.03, a + 0.12, a + 1, d - 0.06, d - 0.03, t.par); k(D, xs, h + 0.25, a + 1, a + 1.06, d - 0.08, d, t.par); return;
          }
          const d = on ? t.cik ?? 1.3 : 0.5; k(D, -h, h, a - 0.1, a + 0.12, 0, d, t.cer); k(D, -h, h, b - 0.42, b - 0.1, 0, 0.1, t.cer); for (let j = 0; j < N; j++) { const s = -h + m + j * w; if (j % 4 === 3) { k(D, s, s + w, a, b, 0, on ? d * 0.8 : 0.1, t.dol || t.cer); continue; } k(C, s + 0.05, s + w - 0.05, a + 0.14, b - 0.45, 0.02, 0.08, t.cam); k(D, s - 0.03, s + 0.05, a + 0.1, b - 0.42, 0.02, 0.12, koyu); }
          k(S, -h + 0.05, h - 0.05, a + 0.2, a + 1.02, d - 0.06, d - 0.03, t.par); k(D, -h + 0.03, h - 0.03, a + 1.02, a + 1.07, d - 0.08, d - 0.01, "#a9afb2"); for (let s = -h + 0.05; s < h; s += bol) k(D, s, s + 0.04, a + 0.1, a + 1.05, d - 0.07, d - 0.03, "#a9afb2"); return;
        }
        if (t.tip === "panjur") { // beyaz kalın çerçeveler içinde inik panjurlar, arada dar demir kafesli pencere
          k(D, -h, h, b - 0.5, b - 0.05, 0, 0.3, t.cer); k(D, -h, h, a, a + 0.35, 0, 0.12, t.cer); let s = -h + 0.45, j = 0; k(D, -h, -h + 0.45, a, b, 0, 0.22, t.cer); while (s < h - 0.9) { const dar = j % 2 === 1, en = Math.min(dar ? 0.75 : t.bol || 2.9, h - 0.45 - s), ac = (j + f) % 5 === 4; if (en < 0.5) break; if (dar) { k(C, s, s + en, a + 0.5, b - 0.5, 0.01, 0.05, "#3a4246"); for (let x = s + 0.06; x < s + en; x += 0.12) k(D, x, x + 0.025, a + 0.5, b - 0.5, 0.05, 0.08, "#4b5053"); for (let y = a + 0.7; y < b - 0.5; y += 0.4) k(D, s, s + en, y, y + 0.025, 0.05, 0.08, "#4b5053"); } else { k(C, s, s + en, a + 0.4, b - 0.5, 0.01, 0.05, t.cam); const alt = ac ? a + 1.3 : a + 0.4; for (let y = alt; y < b - 0.52; y += 0.13) k(D, s, s + en, y, y + 0.115, 0.05, 0.09, t.dol || "#8b8071"); k(D, s + en * 0.5 - 0.03, s + en * 0.5 + 0.03, a + 0.4, b - 0.5, 0.05, 0.11, "#6d6559"); } k(D, s + en, Math.min(h, s + en + 0.45), a, b, 0, 0.22, t.cer); s += en + 0.45; j++; } if (s < h) k(D, s - 0.45, h, a, b, 0, 0.22, t.cer); return;
        }
        // bant: çıkma çerçeve içinde boydan cam
        const ya = a + (t.alt ?? 0.55), yb = b - (t.ust ?? 0.5), cc = 0.32; k(D, -h, h, a, b + (f === K - 1 ? 0 : 0.01), 0, 0.05, t.dolgu || t.cer); k(D, -h + m - cc, h - m + cc, ya - cc, ya, 0, e, t.cer); k(D, -h + m - cc, h - m + cc, yb, yb + cc, 0, e, t.cer); for (const s of [-1, 1]) k(D, s < 0 ? -h + m - cc : h - m, s < 0 ? -h + m : h - m + cc, ya, yb, 0, e, t.cer);
        k(C, -h + m, h - m, ya, yb, 0.01, Math.max(0.09, e - 0.14), t.cam); for (let j = 1; j < N; j++) k(D, -h + m + j * w - 0.03, -h + m + j * w + 0.03, ya, yb, 0.02, Math.max(0.12, e - 0.1), koyu); if (t.bolme) for (let j = t.bolme; j < N; j += t.bolme) k(D, -h + m + j * w - 0.3, -h + m + j * w + 0.3, ya, yb, 0, e - 0.02, t.cer); if (t.yatay !== 0) k(D, -h + m, h - m, ya + (yb - ya) * 0.3, ya + (yb - ya) * 0.3 + 0.05, 0.02, Math.max(0.12, e - 0.1), koyu);
      });
      if (o.parapet) { k(D, -h - 0.05, h + 0.05, top - 0.15, top + 0.35, -0.1, 0.16, o.parapet); k(S, -h, h, top + 0.35, top + 1.15, -0.05, -0.02, "#9fc3cc"); }
      if (i === uzun && o.alinlik) { // beşik çatı, üçgen alnı sokağa bakar; ortada çatı penceresi
        const t = o.alinlik, der = Math.max(...P.map((v) => (p[0] - v[0]) * n[0] + (p[1] - v[1]) * n[1])), sc = new THREE.Shape([[-h, 0], [h, 0], [0, t.h]].map((v) => new THREE.Vector2(...v))), e = new THREE.ExtrudeGeometry(sc, { depth: der, bevelEnabled: false }), ek = (g) => { const v = g.index ? g.toNonIndexed() : g; v.applyMatrix4(M); D.push(v); }, aci = Math.atan2(t.h, h), es = Math.hypot(h, t.h) + 0.7; ek(R(e, t.renk, 0, top - 0.02, -der));
        for (const s of [-1, 1]) ek(R(kutu(es, 0.2, der + 1.5), t.cati, s * (es / 2) * Math.cos(aci), top + t.h - (es / 2) * Math.sin(aci) + 0.12, -der / 2 + 0.45, 0, 0, -s * aci)); k(C, -1.7, 1.7, top + 0.5, top + t.h * 0.62, 0.02, 0.08, "#4d626c"); for (const x of [-1.7, -0.85, 0, 0.85, 1.7]) k(D, x - 0.05, x + 0.05, top + 0.5, top + t.h * 0.62, 0.05, 0.13, "#f4f5f5"); for (const s of [-1, 1]) k(C, s * h * 0.55 - 0.4, s * h * 0.55 + 0.4, top + 0.45, top + 0.95, 0.02, 0.06, "#4d626c"); k(D, -h * 0.1, h + 0.3, top - 0.2, top + 0.35, 0, 1.2, t.renk);
      }
      if (i === uzun) for (const t of o.tabela || []) { const m = new THREE.Mesh(new THREE.PlaneGeometry(t.en, t.boy), yuz(t)); m.applyMatrix4(M.clone().multiply(new THREE.Matrix4().makeTranslation(t.x * L, ust + t.y, t.z))); Y.push(m); k(D, t.x * L - t.en / 2, t.x * L + t.en / 2, ust + t.y - t.boy / 2, ust + t.y + t.boy / 2, t.z - 0.12, t.z - 0.01, t.zemin); }
      if (i === uzun && o.tente) { const t = o.tente, d0 = t.bas || 0, d1 = d0 + t.d, y = ust + t.y, n2 = Math.max(6, Math.round(L / 0.5)), w = (L - 0.3) / n2; for (let j = 0; j < n2; j++) { const s = -h + 0.15 + (j + 0.5) * w, r = t.serit && j % 2 ? t.serit : t.renk, g = R(new THREE.BoxGeometry(w, 0.03, Math.hypot(t.d, 0.55)), r, 0, 0, 0, Math.atan2(0.55, t.d)); g.translate(s, y - 0.27, (d0 + d1) / 2); g.applyMatrix4(M); T.push(g); k(T, s - w / 2, s + w / 2, y - 0.84, y - 0.54, d1 - 0.02, d1, r); } for (let s = -h + 0.4; s < h; s += 4.2) k(D, s, s + 0.06, ust + 0.1, y - 0.6, d1 - 0.1, d1 - 0.04, t.direk || "#3b3d40"); }
    });
    const g = new THREE.Group(); for (const [l, m] of [[D, mat], [C, cam], [S, saydam], [T, kumas]]) if (l.length) { const q = new THREE.Mesh(mergeGeometries(l), m); q.castShadow = m !== saydam; q.receiveShadow = true; g.add(q); }
    if (Y.length) g.add(...Y); scene.add(g); return { g, x: P[0][0], z: P[0][1] };
  }
  return { liste, guncelle(x, z) { const k = sehir.olay.onyuz; while (k?.length) { const e = k.pop(); const es = liste.get(e.c.ad); if (!es) liste.set(e.c.ad, kur(e)); } const v = sehir.kamera?.position; if (v) { x = v.x; z = v.z; } for (const q of liste.values()) q.g.visible = Math.hypot(q.x - x, q.z - z) < 480; } };
}
