// Araba: markasız hatchback. Gövde yandan çizilen profilden kurulur.
import * as THREE from "three";

export function arabaKur(renk = "#b3261e") {
  const kok = new THREE.Group(), govde = new THREE.Group();
  kok.add(govde);
  const boya = new THREE.MeshPhysicalMaterial({ color: renk, roughness: 0.35, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
  const cam = new THREE.MeshStandardMaterial({ color: "#10161a", roughness: 0.06, metalness: 0.3 });
  const siyah = new THREE.MeshStandardMaterial({ color: "#15161a", roughness: 0.8 });
  const profil = (nokta, en, mat, egim = 0.05) => {
    const s = new THREE.Shape();
    nokta.forEach(([z, y, ...q], i) => (i ? (q.length ? s.quadraticCurveTo(q[0], q[1], z, y) : s.lineTo(z, y)) : s.moveTo(z, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: en - egim * 2, bevelEnabled: true, bevelSize: egim, bevelThickness: egim, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, 0, -en / 2 + egim);
    g.rotateY(-Math.PI / 2); // profil z ekseni boyunca, en x ekseninde
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    govde.add(m);
    return m;
  };
  // [ileri, yükseklik]; ileri + yönde
  profil([[-1.95, 0.42], [-2.0, 0.85, -2.06, 0.6], [-1.85, 0.98], [0.75, 0.96], [1.8, 0.78, 1.5, 0.9], [2.02, 0.5, 2.04, 0.68], [1.95, 0.3], [1.72, 0.28], [1.28, 0.7, 1.7, 0.72], [0.88, 0.28, 0.86, 0.72], [-0.88, 0.28], [-1.28, 0.7, -0.86, 0.72], [-1.72, 0.28, -1.7, 0.72], [-1.92, 0.3]], 1.74, boya, 0.07);
  const kabin = profil([[-1.82, 0.95], [-1.62, 1.36], [-1.3, 1.45, -1.52, 1.45], [-0.1, 1.45], [0.2, 1.38, 0.08, 1.44], [0.98, 0.94]], 1.5, cam, 0.05);
  kabin.scale.x = 0.98;
  profil([[-1.66, 1.42], [-1.32, 1.54, -1.56, 1.54], [-0.1, 1.54], [0.26, 1.44, 0.12, 1.53], [-0.1, 1.47], [-1.3, 1.47]], 1.46, boya, 0.02);
  for (const [z, w] of [[-0.62, 0.09], [-1.45, 0.13]]) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, w), boya); m.position.set(s * 0.71, 1.18, z); m.rotation.z = s * 0.2; govde.add(m); }
  const kutu = (w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); govde.add(m); return m; };
  const far = new THREE.MeshStandardMaterial({ color: "#f4f6f8", emissive: "#fff3d8", emissiveIntensity: 0.5, roughness: 0.15 });
  const stop = new THREE.MeshStandardMaterial({ color: "#7c0d0a", emissive: "#ff1a0a", emissiveIntensity: 0.25, roughness: 0.3 });
  for (const s of [-1, 1]) {
    kutu(0.42, 0.13, 0.16, s * 0.6, 0.72, 1.93, far);
    kutu(0.2, 0.26, 0.1, s * 0.72, 0.84, -2.0, stop);
    kutu(0.18, 0.12, 0.1, s * 0.96, 1.0, 0.62, boya);
  }
  kutu(1.0, 0.16, 0.08, 0, 0.48, 2.04, siyah);
  kutu(1.5, 0.14, 0.1, 0, 0.42, -2.0, siyah);
  kutu(0.52, 0.12, 0.03, 0, 0.62, -2.07, new THREE.MeshStandardMaterial({ color: "#eeeeea", roughness: 0.5 }));
  // Tekerlekler
  const lastik = new THREE.CylinderGeometry(0.32, 0.32, 0.21, 22).rotateZ(Math.PI / 2), jant = new THREE.CylinderGeometry(0.2, 0.2, 0.225, 10).rotateZ(Math.PI / 2), gri = new THREE.MeshStandardMaterial({ color: "#a9adb1", metalness: 0.8, roughness: 0.35 }), kol = new THREE.BoxGeometry(0.235, 0.36, 0.05);
  const teker = [[0.78, 1.28], [-0.78, 1.28], [0.78, -1.28], [-0.78, -1.28]].map(([x, z]) => {
    const g = new THREE.Group(), d = new THREE.Group();
    const l = new THREE.Mesh(lastik, siyah);
    l.castShadow = true;
    d.add(l, new THREE.Mesh(jant, siyah));
    for (let i = 0; i < 5; i++) { const k = new THREE.Mesh(kol, gri); k.rotation.x = (i / 5) * Math.PI; d.add(k); }
    g.add(d);
    g.position.set(x, 0.32, z);
    kok.add(g);
    return { g, d, on: z > 0 };
  });
  return { kok, govde, teker, stop };
}

/** Sürüş: ivme, yanal tutunma, yokuş ve bina çarpması */
export function surus(sehir) {
  const a = { x: 0, z: 0, yon: 0, vx: 0, vz: 0, hiz: 0, dum: 0, egimX: 0, egimZ: 0, y: 0, vur: 0, don: 0 };
  a.adim = (dt, gir) => {
    const s = Math.sin(a.yon), c = Math.cos(a.yon);
    let ileri = a.vx * s + a.vz * c, yan = a.vx * c - a.vz * s;
    const yol = sehir.yol(a.x, a.z, 14), asfalt = yol && yol.d < yol.w / 2 + 1.5, tut = asfalt ? 1 : 0.55;
    const egim = (sehir.yer(a.x + s * 1.5, a.z + c * 1.5) - sehir.yer(a.x - s * 1.5, a.z - c * 1.5)) / 3;
    const v = Math.abs(ileri), azami = asfalt ? 50 : 19;
    let iv = 0;
    if (gir.gaz) iv += ileri < -0.5 ? 11 : 6.4 * Math.max(0, 1 - v / azami);
    if (gir.fren) iv -= ileri > 0.5 ? 11 : 4.2 * Math.max(0, 1 - v / 9);
    if (gir.el) iv -= Math.sign(ileri) * Math.min(9, v * 6);
    iv -= egim * 6 + ileri * (asfalt ? 0.018 : 0.12) + Math.sign(ileri) * Math.min(0.5, v);
    ileri += iv * dt;
    if (!gir.gaz && !gir.fren && Math.abs(ileri) < 0.35 && Math.abs(egim) < 0.35) ileri = 0;
    yan *= Math.exp(-dt * (gir.el ? 1.6 : 8.5 * tut));
    const hedef = gir.yon * (0.62 / (1 + v * 0.055));
    a.dum += (hedef - a.dum) * (1 - Math.exp(-dt * 7));
    a.don = (ileri / 2.56) * Math.tan(a.dum) * (gir.el && v > 4 ? 1.35 : 1);
    a.yon += a.don * dt;
    const S = Math.sin(a.yon), C = Math.cos(a.yon);
    a.vx = S * ileri + C * yan; a.vz = C * ileri - S * yan;
    a.x += a.vx * dt; a.z += a.vz * dt;
    a.vur = 0;
    for (const u of [1.25, -1.25]) {
      const k = sehir.carp(a.x + S * u, a.z + C * u, 0.95);
      if (!k) continue;
      a.x += k.nx * k.it; a.z += k.nz * k.it;
      const g = a.vx * k.nx + a.vz * k.nz;
      if (g < 0) { a.vur = Math.max(a.vur, -g); a.vx -= k.nx * g * 1.25; a.vz -= k.nz * g * 1.25; a.vx *= 0.96; a.vz *= 0.96; }
    }
    a.hiz = a.vx * S + a.vz * C;
    a.ivme = iv;
    const Y = (f, r) => sehir.yer(a.x + S * f + C * r, a.z + C * f - S * r), on = (Y(1.28, 0.78) + Y(1.28, -0.78)) / 2, ar = (Y(-1.28, 0.78) + Y(-1.28, -0.78)) / 2, sag = (Y(1.28, 0.78) + Y(-1.28, 0.78)) / 2, sol = (Y(1.28, -0.78) + Y(-1.28, -0.78)) / 2, k = 1 - Math.exp(-dt * 12);
    a.y += ((on + ar) / 2 + (asfalt ? 0.2 : 0.02) - a.y) * (dt > 1 ? 1 : k);
    a.egimX += (Math.atan2(on - ar, 2.56) - a.egimX) * k;
    a.egimZ += (Math.atan2(sag - sol, 1.56) - a.egimZ) * k;
    a.asfalt = asfalt;
    a.yol = yol;
  };
  return a;
}
