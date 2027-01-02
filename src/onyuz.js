// Fotoğrafa ya da sokak görünümüne bakılarak tanımlanan binaların üç boyutlu ön yüzü: cam bant, çıkma çerçeve, balkon, ahşap dikme, tente.
// Tanım veri/cephe/*.json içindeki "onyuz" alanındadır; bina izi ve boyu harita parçasından gelir.
//   yon: bakılan yön (derece) · yan: 1 ise yan duvarlar da aynı işlenir · kat: alttan üste kat listesi
//   kat: { tip: "bant" | "balkon" | "dikme", cam: renk, cer: çerçeve rengi, cik: çıkma (m), par: korkuluk rengi, bol: aralık }
//   tente: { renk, serit: ikinci renk, d: çıkma, y: yükseklik, bas: ek yapının derinliği }
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { R, kutu } from "./iskele.js";

export function onyuzKur(scene, sehir) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), cam = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.45, envMapIntensity: 2.4 }), saydam = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.55 }), kumas = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const liste = new Map();
  function kur({ c, P, ust, top }) {
    const o = c.onyuz, D = [], C = [], S = [], T = [], yx = Math.sin((o.yon * Math.PI) / 180), yz = -Math.cos((o.yon * Math.PI) / 180), K = o.kat.length, y0 = ust + (o.zemin || 3.7), kh = (top - y0) / K;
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
          const d = on ? t.cik ?? 1.3 : 0.5; k(D, -h, h, a - 0.1, a + 0.12, 0, d, t.cer); k(D, -h, h, b - 0.42, b - 0.1, 0, 0.1, t.cer); for (let j = 0; j < N; j++) { const s = -h + m + j * w; if (j % 4 === 3) { k(D, s, s + w, a, b, 0, on ? d * 0.8 : 0.1, t.dol || t.cer); continue; } k(C, s + 0.05, s + w - 0.05, a + 0.14, b - 0.45, 0.02, 0.08, t.cam); k(D, s - 0.03, s + 0.05, a + 0.1, b - 0.42, 0.02, 0.12, koyu); }
          k(S, -h + 0.05, h - 0.05, a + 0.2, a + 1.02, d - 0.06, d - 0.03, t.par); k(D, -h + 0.03, h - 0.03, a + 1.02, a + 1.07, d - 0.08, d - 0.01, "#a9afb2"); for (let s = -h + 0.05; s < h; s += bol) k(D, s, s + 0.04, a + 0.1, a + 1.05, d - 0.07, d - 0.03, "#a9afb2"); return;
        }
        // bant: çıkma çerçeve içinde boydan cam
        const ya = a + (t.alt ?? 0.55), yb = b - (t.ust ?? 0.5), cc = 0.32; k(D, -h, h, a, b + (f === K - 1 ? 0 : 0.01), 0, 0.05, t.dolgu || t.cer); k(D, -h + m - cc, h - m + cc, ya - cc, ya, 0, e, t.cer); k(D, -h + m - cc, h - m + cc, yb, yb + cc, 0, e, t.cer); for (const s of [-1, 1]) k(D, s < 0 ? -h + m - cc : h - m, s < 0 ? -h + m : h - m + cc, ya, yb, 0, e, t.cer);
        k(C, -h + m, h - m, ya, yb, 0.01, Math.max(0.09, e - 0.14), t.cam); for (let j = 1; j < N; j++) k(D, -h + m + j * w - 0.03, -h + m + j * w + 0.03, ya, yb, 0.02, Math.max(0.12, e - 0.1), koyu); if (t.bolme) for (let j = t.bolme; j < N; j += t.bolme) k(D, -h + m + j * w - 0.3, -h + m + j * w + 0.3, ya, yb, 0, e - 0.02, t.cer); if (t.yatay !== 0) k(D, -h + m, h - m, ya + (yb - ya) * 0.3, ya + (yb - ya) * 0.3 + 0.05, 0.02, Math.max(0.12, e - 0.1), koyu);
      });
      if (o.parapet) { k(D, -h - 0.05, h + 0.05, top - 0.15, top + 0.35, -0.1, 0.16, o.parapet); k(S, -h, h, top + 0.35, top + 1.15, -0.05, -0.02, "#9fc3cc"); }
      if (i === uzun && o.tente) { const t = o.tente, d0 = t.bas || 0, d1 = d0 + t.d, y = ust + t.y, n2 = Math.max(6, Math.round(L / 0.5)), w = (L - 0.3) / n2; for (let j = 0; j < n2; j++) { const s = -h + 0.15 + (j + 0.5) * w, r = t.serit && j % 2 ? t.serit : t.renk, g = R(new THREE.BoxGeometry(w, 0.03, Math.hypot(t.d, 0.55)), r, 0, 0, 0, Math.atan2(0.55, t.d)); g.translate(s, y - 0.27, (d0 + d1) / 2); g.applyMatrix4(M); T.push(g); k(T, s - w / 2, s + w / 2, y - 0.84, y - 0.54, d1 - 0.02, d1, r); } for (let s = -h + 0.4; s < h; s += 4.2) k(D, s, s + 0.06, ust + 0.1, y - 0.6, d1 - 0.1, d1 - 0.04, t.direk || "#3b3d40"); }
    });
    const g = new THREE.Group(); for (const [l, m] of [[D, mat], [C, cam], [S, saydam], [T, kumas]]) if (l.length) { const q = new THREE.Mesh(mergeGeometries(l), m); q.castShadow = m !== saydam; q.receiveShadow = true; g.add(q); }
    scene.add(g); return { g, x: P[0][0], z: P[0][1] };
  }
  return { liste, guncelle(x, z) { const k = sehir.olay.onyuz; while (k?.length) { const e = k.pop(); const es = liste.get(e.c.ad); if (!es) liste.set(e.c.ad, kur(e)); } const v = sehir.kamera?.position; if (v) { x = v.x; z = v.z; } for (const q of liste.values()) q.g.visible = Math.hypot(q.x - x, q.z - z) < 480; } };
}
