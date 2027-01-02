// Sürüş: ivme, yanal tutunma, yokuş, bina ve araç çarpması
/** Sürüş: ivme, yanal tutunma, yokuş ve bina çarpması */
export function surus(sehir, canli) {
  const a = { x: 0, z: 0, yon: 0, vx: 0, vz: 0, hiz: 0, dum: 0, egimX: 0, egimZ: 0, y: 0, vur: 0, don: 0, on: 1.3, arka: 1.3, boy: 4, yol: 0 };
  a.adim = (dt, gir) => {
    const s = Math.sin(a.yon), c = Math.cos(a.yon);
    let ileri = a.vx * s + a.vz * c, yan = a.vx * c - a.vz * s;
    const cadde = sehir.yol(a.x, a.z, 14), asfalt = cadde && cadde.d < cadde.w / 2 + 1.5, tut = asfalt ? 1 : 0.55;
    const tabla = sehir.iskelede(a.x, a.z), suDer = tabla ? 0 : Math.max(0, -sehir.yer(a.x, a.z)); // iskelenin üstü kuru ve düz
    const egim = tabla ? 0 : (sehir.yer(a.x + s * 1.5, a.z + c * 1.5) - sehir.yer(a.x - s * 1.5, a.z - c * 1.5)) / 3;
    const v = Math.abs(ileri), azami = asfalt ? 50 : 19, dal = Math.min(1, suDer / 0.9), yuz = Math.max(0, Math.min(1, (suDer - 0.6) / 0.45)), cekis = 1 - 0.8 * yuz; // yuz: gövde yüzmeye başlar, tekerlek dibe zor basar
    let iv = 0;
    if (gir.gaz) iv += ileri < -0.5 ? 11 : 6.4 * cekis * Math.max(0, 1 - v / azami);
    if (gir.fren) iv -= ileri > 0.5 ? 11 : 4.2 * cekis * Math.max(0, 1 - v / 9);
    if (gir.el) iv -= Math.sign(ileri) * Math.min(9, v * 6);
    iv -= egim * 6 * (1 - 0.7 * yuz) + ileri * (asfalt ? 0.018 : 0.12) + ileri * v * Math.min(1, suDer) * 0.32 + Math.sign(ileri) * Math.min(0.5, v);
    ileri += iv * dt;
    if (!gir.gaz && !gir.fren && Math.abs(ileri) < 0.35 && Math.abs(egim) < 0.35) ileri = 0;
    yan *= Math.exp(-dt * ((gir.el ? 1.6 : 8.5 * tut * (1 - 0.65 * yuz)) + dal * 2));
    const hedef = gir.yon * (0.62 / (1 + v * 0.055)) * (1 - 0.35 * dal);
    a.dum += (hedef - a.dum) * (1 - Math.exp(-dt * 7));
    a.don = (ileri / (a.on + a.arka)) * Math.tan(a.dum) * (gir.el && v > 4 ? 1.35 : 1);
    a.yon += a.don * dt;
    const S = Math.sin(a.yon), C = Math.cos(a.yon);
    a.vx = S * ileri + C * yan; a.vz = C * ileri - S * yan;
    a.x += a.vx * dt; a.z += a.vz * dt;
    a.vur = 0;
    for (const u of [a.boy / 2 - 0.95, 0, 0.95 - a.boy / 2]) for (const kim of [sehir, canli, { carp: sehir.engel }]) {
      const k = kim.carp(a.x + S * u, a.z + C * u, 0.95, kim === canli ? a.vx : undefined, a.vz);
      if (!k) continue;
      a.x += k.nx * k.it; a.z += k.nz * k.it;
      const g = a.vx * k.nx + a.vz * k.nz;
      if (g < 0) { a.vur = Math.max(a.vur, -g); a.vx -= k.nx * g * 1.25; a.vz -= k.nz * g * 1.25; a.vx *= 0.96; a.vz *= 0.96; }
    }
    a.hiz = a.vx * S + a.vz * C;
    a.ivme = iv;
    const Y = (f, r) => sehir.yuzey(a.x + S * f + C * r, a.z + C * f - S * r, cadde), on = (Y(a.on, 0.78) + Y(a.on, -0.78)) / 2, ar = (Y(-a.arka, 0.78) + Y(-a.arka, -0.78)) / 2, sag = (Y(a.on, 0.78) + Y(-a.arka, 0.78)) / 2, sol = (Y(a.on, -0.78) + Y(-a.arka, -0.78)) / 2, k = 1 - Math.exp(-dt * 16);
    a.y += (Math.max((on + ar) / 2, -0.72 - 0.1 * yuz) - a.y) * (dt > 1 ? 1 : k);
    a.egimX += (Math.atan2(on - ar, a.on + a.arka) * (1 - 0.8 * yuz) - Math.min(0.05, v * suDer * 0.012) * Math.sign(ileri) - a.egimX) * k; // su önden iter, burun hafif dalar
    a.egimZ += (Math.atan2(sag - sol, 1.56) - a.egimZ) * k;
    a.asfalt = asfalt;
    a.su = suDer;
    a.cadde = cadde; a.yol += a.hiz * dt;
  };
  return a;
}
