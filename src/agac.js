// Gerçek yaprak ve kabuk taramalarıyla kurulan ağaçlar: gövde, dal, sürgün ve yapraklı uçlar
import * as THREE from "three";
import { rng, material, wind } from "./ortak.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
// dal_renk.jpg hücreleri (4x2)
export const DAL = { kavak: 0, sari: 1, kayisi: 2, dar: 3, sogut: 4, igde: 5, asma: 6, bozkir: 7, igne: 1, igne2: 6 }; // 1 ve 6. hücreye taramalar yerine çam iğnesi çizilir

/** Çam sürgünü: sap, yan sürgünler ve ikişerli uzun iğneler. Hücrenin sapı alt ortada (v0), ucu yukarıda */
function igneCiz(data, W, hx, hy, tohum) {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const k = c.getContext("2d", { willReadFrequently: true }), r = rng(tohum), surgun = [[256, 2, 256, 440, 1]];
  for (let i = 0; i < 6; i++) { const y = 60 + i * 62, s = i % 2 ? 1 : -1, L = (200 - i * 16) * (0.8 + r() * 0.35), a = 0.75 + r() * 0.3; surgun.push([256, y, 256 + s * Math.sin(a) * L, y + Math.cos(a) * L, 0.6]); }
  k.lineCap = "round"; for (const [x0, y0, x1, y1, e] of surgun) { k.strokeStyle = "#5b4634"; k.lineWidth = 7 * e; k.beginPath(); k.moveTo(x0, y0); k.lineTo(x1, y1); k.stroke(); }
  const igne = []; for (const [x0, y0, x1, y1, e] of surgun) { const L = Math.hypot(x1 - x0, y1 - y0), ya = Math.atan2(x1 - x0, y1 - y0), n = e === 1 ? 62 : 46; for (let i = 0; i < n; i++) { const t = e === 1 ? 0.78 + 0.22 * r() : 0.68 + 0.32 * r(), a = ya + (r() - 0.5) * 2 * (e === 1 ? 1.15 : 1.35), u = 58 + r() * 40; igne.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, a, u, r()]); } }
  igne.sort((p, q) => p[4] - q[4]); for (const [x, y, a, u, q] of igne) { const l = 0.6 + q * 1.05; k.strokeStyle = `rgb(${(72 * l + 8) | 0},${(90 * l + 9) | 0},${(54 * l + 8) | 0})`; k.lineWidth = 2.3; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + Math.sin(a) * u * 0.55, y + Math.cos(a) * u * 0.55, x + Math.sin(a + 0.12) * u, y + Math.cos(a + 0.12) * u - 4); k.stroke(); }
  const px = k.getImageData(0, 0, S, S).data; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = (y * S + x) * 4, b = ((hy + y) * W + hx + x) * 4, v = x < 3 || x > S - 4 || y > S - 4 ? 0 : px[a + 3]; if (px[a + 3] > 8) { data[b] = px[a]; data[b + 1] = px[a + 1]; data[b + 2] = px[a + 2]; } else { data[b] = 58; data[b + 1] = 74; data[b + 2] = 40; } data[b + 3] = v; }
}

// Renk ve saydamlık tek dokuda birleşir: her yaprak pikselinde tek okuma
let sheetMap;
function atlas() {
  if (sheetMap) return sheetMap;
  const W = 2048, H = 1024, data = new Uint8Array(W * H * 4);
  sheetMap = new THREE.DataTexture(data, W, H);
  Object.assign(sheetMap, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2, needsUpdate: true });
  const loader = new THREE.ImageLoader();
  Promise.all(["renk", "alfa"].map((n) => loader.loadAsync(`/varlik/dal_${n}.jpg`))).then((images) => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.setTransform(1, 0, 0, -1, 0, H);
    images.forEach((image, k) => {
      g.drawImage(image, 0, 0, W, H);
      const px = g.getImageData(0, 0, W, H).data;
      if (k) for (let n = 0; n < px.length; n += 4) data[n + 3] = px[n + 1];
      else data.set(px);
    });
    igneCiz(data, W, 512, 512, 7); igneCiz(data, W, 1024, 0, 19);
    sheetMap.needsUpdate = true;
  }).catch(() => {
    // Görsel gelmezse ağaçlar çıplak kalmasın: düz yeşil yaprak
    for (let n = 0; n < data.length; n += 4) data.set([70, 95, 45, (n >> 5) % 5 < 2 ? 255 : 0], n);
    sheetMap.needsUpdate = true;
  });
  return sheetMap;
}

// Uzakta küçülen görselde yapraklar incelip kaybolmasın
// Çam iğnesi hücrelerinde büyütme az: yoksa iğneler birleşip geniş yaprağa döner
const IGNE = `float igne = step(.25, vMapUv.x) * step(vMapUv.x, .5) * step(.5, vMapUv.y) + step(.5, vMapUv.x) * step(vMapUv.x, .75) * step(vMapUv.y, .5);
`, ALPHA = `vec2 yb = fwidth(vMapUv) * vec2(2048., 1024.);
  diffuseColor.a *= (1. + max(0., log2(max(yb.x, yb.y))) * mix(.13, .02, igne));`;

/** Yaprak: güneş arkadan vurunca içinden sarı-yeşil ışık geçer, uçları rüzgârda oynar. */
function leafMaterial(tint, sway) {
  const map = atlas();
  const mat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true });
  mat.color.setRGB(...tint);
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = "uniform float uWind;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float faz = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .23, esne = max(position.y, 0.) * ${sway.toFixed(4)}, uc = uv.y * 2. - floor(uv.y * 2.);
      transformed.x += sin(uWind * 1.3 + faz) * esne + sin(uWind * 4.1 + position.y * 3. + position.z * 2.) * .025 * uc;
      transformed.z += cos(uWind * 1.1 + faz) * esne * .6 + cos(uWind * 3.7 + position.x * 3.) * .025 * uc;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal = normalize(vNormal);")
      .replace("#include <map_fragment>", IGNE + THREE.ShaderChunk.map_fragment.replace("texture2D( map, vMapUv )", "texture2D( map, vMapUv, igne * -2. )") + "\n diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .55, .15))), diffuseColor.rgb, .74);\n" + ALPHA)
      .replace("#include <lights_lambert_pars_fragment>", THREE.ShaderChunk.lights_lambert_pars_fragment.replace("vec3 irradiance = dotNL * directLight.color;",
        "vec3 irradiance = (dotNL * .85 + .13 + vec3(1.05, 1., .45) * pow(saturate(dot(-geometryViewDir, directLight.direction)), 3.) * .7) * directLight.color;"));
  };
  const o2 = mat.onBeforeCompile; mat.onBeforeCompile = (s) => { o2(s); s.fragmentShader = s.fragmentShader.replace("#include <aomap_fragment>", "#include <aomap_fragment>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * mix(vec3(.10, .11, .09), vec3(.19, .22, .25), normal.y * .5 + .5);"); }; // Lambert çevre ışığını almaz: gölgedeki taç gökten aydınlanır
  mat.customProgramCacheKey = () => "agac" + sway;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42 });
  return { mat, depth };
}

const sheet = () => ({ position: [], normal: [], uv: [], color: [], index: [] });
function geometry(o) {
  const geo = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2], ["color", 3]]) if (o[name].length) geo.setAttribute(name, new THREE.Float32BufferAttribute(o[name], size));
  geo.setIndex(o.index);
  return geo;
}

/** Ucu incelen, kıvrık dal */
function tube(out, limb, sides, skip) {
  const pts = limb.pts.filter((_, i) => !skip || i % skip === 0 || i === limb.pts.length - 1);
  const wrap = Math.max(1, Math.round(limb.r * 9)), a = V(), b = V(), d = V(), n = V();
  let base = out.position.length / 3, run = 0;
  pts.forEach((p, i) => {
    d.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize();
    if (!i) a.set(0.31, 0.12, 0.94).cross(d).normalize();
    a.addScaledVector(d, -a.dot(d)).normalize();
    b.crossVectors(d, a);
    if (i) run += p.distanceTo(pts[i - 1]);
    const t = i / (pts.length - 1), flare = limb.root ? 1 + 0.75 * Math.exp(-run * 3.2) : 1;
    const rad = THREE.MathUtils.lerp(limb.r, limb.tip, t) * flare;
    for (let j = 0; j <= sides; j++) {
      const w = (j / sides) * Math.PI * 2;
      n.copy(a).multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w));
      const ridge = limb.root ? 1 + 0.12 * Math.sin(w * 3 + 1) * flare : 1;
      out.position.push(p.x + n.x * rad * ridge, p.y + n.y * rad * ridge, p.z + n.z * rad * ridge);
      out.normal.push(n.x, n.y, n.z);
      out.uv.push((j / sides) * wrap, run * 0.9);
      if (i && j) {
        const k = base + i * (sides + 1) + j, m = k - sides - 1;
        out.index.push(m - 1, m, k, m - 1, k, k - 1);
      }
    }
  });
}

const TRIM = [[0.35,0.8,0.61],[1,1,1],[0.2,0.95,0.42],[0.05,0.8,0.58],[0.05,0.5,0.89],[0.5,0.95,0.57],[1,1,1],[1,1,1]];

/** Yapraklı uç: hafif sarkan, iki boğumlu kart. Işığı tacın dışına bakan yüz gibi alır. */
function spray(out, c, grow, mid, size, dark, steps) {
  const mu = (c.cell % 4) / 4 + 0.125, v0 = c.cell < 4 ? 0.5 : 0, n = V(), p = V(), o = V();
  const base = out.position.length / 3, L = c.len * grow, W = L * 0.5;
  for (let i = 0; i <= steps; i++) for (const s of [-1, 1]) {
    const t = i / steps, w = s * (steps > 1 ? TRIM[c.cell][i] : 1); // boş köşeler çizilmez
    p.copy(c.at).addScaledVector(c.dir, L * t).addScaledVector(c.side, W * w);
    p.y -= c.droop * L * t * t;
    out.position.push(p.x, p.y, p.z);
    o.copy(p).sub(mid).divide(size);
    const deep = Math.min(1, o.length());
    n.copy(o).normalize().multiplyScalar(0.9).addScaledVector(c.face, 0.45).addScaledVector(UP, 0.25).normalize();
    out.normal.push(n.x, n.y, n.z);
    out.uv.push(mu + w * 0.121, v0 + 0.003 + t * 0.49);
    const l = THREE.MathUtils.lerp(dark, 1, deep * deep) * (0.8 + 0.2 * THREE.MathUtils.clamp(o.y + 0.7, 0, 1)) * c.tone;
    out.color.push(l, l, l);
    if (i && s > 0) { const k = base + i * 2; out.index.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); }
  }
}

/**
 * tiers: her boyda dal sayısı, çıktığı yer, açısı, boyu. leaf: uç kartları.
 * Aynı iskeletten yakın ve uzak geometri çıkar.
 */
function grow(seed, { height, radius, lean = 0.06, wob = 0.05, tiers, leaf, tint, bark = "#ffffff", shadow = true, sway = 0.003, dark = 0.35, stems = 1 }) {
  const r = rng(seed), limbs = [], cards = [], rnd = (k = 1) => (r() - 0.5) * 2 * k;
  const limb = (from, dir, len, rad, tier, up, bend) => {
    const n = tier ? 5 : 9, pts = [from.clone()], d = dir.clone().normalize(), p = from.clone(), dirs = [d.clone()];
    for (let i = 1; i <= n; i++) {
      d.add(V(rnd(bend), rnd(bend * 0.5), rnd(bend))).addScaledVector(UP, up / n).normalize();
      p.addScaledVector(d, len / n);
      pts.push(p.clone());
      dirs.push(d.clone());
    }
    const me = { pts, r: rad, tip: rad * (tier === tiers.length ? 0.25 : 0.32), root: !tier, tier };
    limbs.push(me);
    const at = (t) => { const f = Math.min(t, 0.9999) * n, i = f | 0; return [pts[i].clone().lerp(pts[i + 1], f - i), dirs[i + 1], THREE.MathUtils.lerp(me.r, me.tip, t)]; };
    const next = tiers[tier];
    if (next) {
      const turn = r() * 6.28;
      for (let i = 0; i < next.n; i++) {
        const t = THREE.MathUtils.lerp(next.from, next.to ?? 1, (i + 0.5 + rnd(0.35)) / next.n), [o, along, wide] = at(t);
        const a = turn + i * 2.39996 + rnd(0.35), out = V(Math.cos(a), 0, Math.sin(a));
        out.addScaledVector(along, -out.dot(along)).normalize();
        const ang = next.angle + rnd(0.16);
        limb(o, along.clone().multiplyScalar(Math.cos(ang)).addScaledVector(out, Math.sin(ang)), next.len(t) * (0.8 + r() * 0.4), Math.min(wide * 0.75, next.r * (0.8 + r() * 0.4)), tier + 1, next.up ?? 0.3, next.bend ?? 0.12);
      }
    }
    if (tier >= tiers.length || (leaf.also && tier >= leaf.also)) {
      for (let i = 0; i < leaf.per; i++) {
        const last = i === leaf.per - 1, [o, along] = at(last ? 0.97 : leaf.from + (1 - leaf.from) * (i + r()) / leaf.per);
        const a = r() * 6.28, out = V(Math.cos(a), 0.15, Math.sin(a)), dir2 = along.clone().multiplyScalar(last ? 1.6 : leaf.along).add(out);
        if (leaf.hang) dir2.multiplyScalar(0.35).addScaledVector(UP, -leaf.hang);
        dir2.normalize();
        const side = V(rnd(), rnd(0.6), rnd()).cross(dir2).normalize(), face = dir2.clone().cross(side);
        cards.push({ at: o, dir: dir2, side, face, cell: Array.isArray(leaf.cell) ? leaf.cell[(r() * leaf.cell.length) | 0] : leaf.cell, len: leaf.size * (0.75 + r() * 0.5), droop: leaf.droop ?? 0.18, tone: 0.78 + r() * 0.44 });
      }
    }
  };
  for (let i = 0; i < stems; i++) {
    const a = (i / stems) * 6.28 + r(), wide = stems > 1 ? 0.35 : 0;
    limb(V(Math.cos(a) * wide * 0.3, -0.25, Math.sin(a) * wide * 0.3), V(rnd(lean) + Math.cos(a) * wide, 1, rnd(lean) + Math.sin(a) * wide), height * (stems > 1 ? 0.75 + r() * 0.4 : 1) + 0.25, radius, 0, 0.35, wob);
  }
  const box = new THREE.Box3();
  for (const c of cards) box.expandByPoint(c.at);
  const mid = box.getCenter(V()), size = box.getSize(V()).multiplyScalar(0.5).addScalar(leaf.size * 0.5);
  mid.y -= size.y * 0.12;
  const near = [sheet(), sheet()], far = [sheet(), sheet()];
  for (const l of limbs) {
    const thin = stems > 1 || l.r < 0.03;
    tube(near[0], l, thin ? 3 : l.tier ? 5 : 9, thin ? 3 : 0);
    if (stems === 1 && l.tier < 2) tube(far[0], l, l.tier ? 3 : 5, l.tier ? 9 : 3);
  }
  const every = leaf.every ?? 3, fine = 2;
  cards.forEach((c, i) => {
    spray(near[1], c, 1, mid, size, dark, fine);
    if (i % every === 0) spray(far[1], c, Math.sqrt(every) * 1.02, mid, size, dark, 2);
  });
  const kabuk = material("govde", [1, 1], { color: bark }); kabuk.color.multiplyScalar(1.9); // tarama koyu: gövdeler siyah görünüyordu
  const swap = stems > 1 ? 14 : 48; // sade modele geçiş uzaklığı
  return [
    { near: swap, geo: geometry(near[0]), far: stems > 1 ? null : geometry(far[0]), mat: kabuk, shadow: shadow && stems === 1 },
    { near: swap, geo: geometry(near[1]), far: geometry(far[1]), ...leafMaterial(tint, sway), shadow },
  ];
}

/** Kavak: göğe uzanan ince taç, gövdeye yatık dallar */
export const kavak = (seed, height, { sari = false, tint } = {}) => grow(seed, {
  height, radius: height * 0.016, lean: 0.04, wob: 0.015, bark: "#d8d2c4", dark: 0.42,
  tiers: [
    { n: 46, from: 0.12, to: 0.98, angle: 0.5, r: 0.045, up: 0.7, len: (t) => height * 0.2 * Math.sin(0.6 + t * 2.3) + 0.3 },
  ],
  leaf: { cell: sari ? DAL.sari : DAL.kavak, per: 11, from: 0.06, along: 1, size: 0.8, every: 2 },
  tint: tint || (sari ? [1.05, 0.9, 0.75] : [1.7, 1.55, 1.3]),
});

/** Kayısı: kısa gövde, kadeh gibi açılan dallar, yuvarlak taç */
export const kayisi = (seed, height, { tint = [1.05, 0.95, 0.75], cell = DAL.kayisi, size = 0.8 } = {}) => grow(seed, {
  height: height * 0.4, radius: height * 0.034, lean: 0.16, wob: 0.09, bark: "#8d7a6a",
  tiers: [
    { n: 6, from: 0.62, angle: 0.85, r: height * 0.018, up: 0.55, len: () => height * 0.42 },
    { n: 6, from: 0.3, angle: 0.7, r: 0.025, up: 0.35, len: (t) => height * 0.24 * (1.25 - t * 0.5) },
  ],
  leaf: { cell, per: 14, from: 0.1, along: 0.7, size: size * 0.84, also: 2, every: 3 }, tint,
});

/** İğde: eğri gövde, gümüşi dar yaprak, dağınık taç */
export const igde = (seed, height) => grow(seed, {
  height: height * 0.55, radius: height * 0.03, lean: 0.4, wob: 0.14, bark: "#7d6a5a",
  tiers: [
    { n: 8, from: 0.35, angle: 0.95, r: height * 0.014, up: 0.3, bend: 0.2, len: () => height * 0.42 },
    { n: 5, from: 0.3, angle: 0.8, r: 0.022, up: 0, bend: 0.2, len: () => height * 0.2 },
  ],
  leaf: { cell: DAL.igde, per: 8, from: 0.1, along: 0.8, size: 0.7, droop: 0.3, every: 2 }, tint: [1.35, 1.4, 1.4],
});

/** Söğüt: yukarı açılan kalın dallar, uçlarından sarkan sürgünler */
export const sogut = (seed, height) => grow(seed, {
  height: height * 0.42, radius: height * 0.042, lean: 0.2, wob: 0.08, bark: "#a39888", sway: 0.006,
  tiers: [
    { n: 8, from: 0.6, angle: 0.75, r: height * 0.018, up: 0.4, len: () => height * 0.5 },
    { n: 6, from: 0.35, angle: 0.9, r: 0.025, up: -0.9, len: () => height * 0.26 },
  ],
  leaf: { cell: [DAL.sogut, DAL.sogut, DAL.dar], per: 9, from: 0.05, along: 0.5, size: 1.35, hang: 1, droop: 0.1, every: 2 }, tint: [1.6, 1.55, 1.5],
});

/** Orman ağacı: yüksek gövde, geniş taç */
export const orman = (seed, height, { cell = [DAL.kayisi, DAL.kavak], tint = [1.35, 1.35, 1] } = {}) => grow(seed, {
  height: height * 0.62, radius: height * 0.028, lean: 0.14, wob: 0.06, bark: "#9a8b78",
  tiers: [
    { n: 9, from: 0.5, angle: 0.95, r: height * 0.013, up: 0.45, len: (t) => height * 0.4 * (1.2 - t * 0.4) },
    { n: 5, from: 0.35, angle: 0.75, r: 0.035, up: 0.25, len: () => height * 0.17 },
  ],
  leaf: { cell, per: 14, from: 0.1, along: 0.7, size: height * 0.092, also: 2, every: 4 }, tint,
});

/** Bağ kütüğü: kalın boğumlu kısa gövde, yere yayılan asma */
export const bag = (seed) => grow(seed, {
  height: 0.5, radius: 0.075, lean: 0.5, wob: 0.25, bark: "#6e5a48", shadow: true,
  tiers: [{ n: 7, from: 0.55, angle: 1.0, r: 0.018, up: -0.1, bend: 0.2, len: () => 0.75 }],
  leaf: { cell: DAL.asma, per: 5, from: 0.1, along: 0.8, size: 0.5, droop: 0.3, every: 2 }, tint: [1.35, 1.05, 0.7],
});

/** Çalı: dipten açılan çok sayıda ince sap; toprağa oturur, içinden arkası görünür */
export const cali = (seed, height, { cell = DAL.bozkir, tint = [1.5, 1.35, 1.1], stems = 9, per = 5, size = height * 0.55, shadow = true } = {}) => grow(seed, {
  height: height * 0.62, radius: 0.014 * Math.max(1, height), lean: 1.5, wob: 0.16, stems, bark: "#8a7660", shadow, sway: 0.012, dark: 0.45,
  tiers: [{ n: 3, from: 0.25, angle: 0.6, r: 0.008, up: 0.2, len: () => height * 0.38 }],
  leaf: { cell, per, from: 0.15, along: 1.3, size, droop: 0.2, every: 4 }, tint,
});

/** Çam: dik gövde, aralıklı dal katları, koyu iğne kümeleri; Atatürk Bulvarı refüjündeki gibi seyrek ve düzensiz */
export const cam = (seed, height) => grow(seed, {
  height, radius: height * 0.02, lean: 0.07, wob: 0.03, bark: "#7a6858", dark: 0.32,
  tiers: [
    { n: 26, from: 0.24, to: 0.99, angle: 1.15, r: height * 0.007, up: 0.35, bend: 0.12, len: (t) => height * 0.3 * (1.12 - t) + 0.35 },
    { n: 4, from: 0.35, angle: 0.75, r: 0.014, up: 0.3, len: (t) => height * 0.075 },
  ],
  leaf: { cell: [DAL.igne, DAL.igne2], per: 5, from: 0.1, along: 1.1, size: height * 0.1, droop: 0.05, also: 1, every: 2 }, tint: [1, 1, 1],
});

/** Sahil karaçamı: uzun, hafif yatık çıplak gövde, üstte kat kat düzensiz iğne yastıkları */
export const karacam = (seed, height) => grow(seed, {
  height: height * 0.95, radius: height * 0.019, lean: 0.2, wob: 0.045, bark: "#8c7f74", dark: 0.42,
  tiers: [
    { n: 19, from: 0.36, to: 0.99, angle: 1.2, r: height * 0.0085, up: 0.45, bend: 0.2, len: (t) => height * (0.13 + 0.17 * Math.sin(Math.min(1, (t - 0.3) * 1.9) * 2.4)) },
    { n: 6, from: 0.35, angle: 0.8, r: 0.018, up: 0.4, bend: 0.18, len: () => height * 0.085 },
  ],
  leaf: { cell: [DAL.igne, DAL.igne2], per: 9, from: 0.1, along: 1, size: height * 0.088, droop: 0.04, also: 2, every: 2 }, tint: [0.72, 0.82, 0.82],
});

/** Fıstık çamı: alçaktan ayrılan kalın dallar, geniş ve sık yuvarlak taç */
export const fistik = (seed, height) => grow(seed, {
  height: height * 0.5, radius: height * 0.03, lean: 0.24, wob: 0.07, bark: "#8c7a6c", dark: 0.42,
  tiers: [
    { n: 9, from: 0.5, angle: 0.95, r: height * 0.014, up: 0.5, bend: 0.14, len: (t) => height * 0.46 * (1.15 - t * 0.2) },
    { n: 8, from: 0.25, angle: 0.8, r: 0.022, up: 0.35, bend: 0.15, len: () => height * 0.16 },
  ],
  leaf: { cell: [DAL.igne, DAL.igne2], per: 10, from: 0.1, along: 0.9, size: height * 0.125, droop: 0.05, also: 2, every: 3 }, tint: [0.9, 1, 0.82],
});

/** Alçak sahil çamı: rüzgârla eğilmiş kısa gövde, yere yakın dağınık dallar */
export const alcakCam = (seed, height) => grow(seed, {
  height: height * 0.9, radius: height * 0.02, lean: 0.3, wob: 0.07, bark: "#87786a", dark: 0.46,
  tiers: [
    { n: 20, from: 0.24, to: 0.98, angle: 1.1, r: height * 0.009, up: 0.5, bend: 0.16, len: (t) => height * 0.34 * (1.2 - t * 0.85) },
    { n: 5, from: 0.35, angle: 0.75, r: 0.014, up: 0.35, len: () => height * 0.15 },
  ],
  leaf: { cell: [DAL.igne, DAL.igne2], per: 8, from: 0.15, along: 1.1, size: height * 0.14, droop: 0.04, also: 1, every: 2 }, tint: [0.88, 0.98, 0.88],
});

/** Yuvarlak taçlı cadde ağacı: ince düz gövde, top gibi sık taç */
export const yuvarlak = (seed, height) => grow(seed, {
  height: height * 0.62, radius: height * 0.018, lean: 0.05, wob: 0.03, bark: "#8b7d6d", dark: 0.38,
  tiers: [
    { n: 11, from: 0.55, angle: 0.95, r: height * 0.009, up: 0.75, len: (t) => height * 0.3 * (1.15 - t * 0.35) },
    { n: 5, from: 0.3, angle: 0.8, r: 0.014, up: 0.35, len: () => height * 0.13 },
  ],
  leaf: { cell: [DAL.kayisi, DAL.kavak], per: 11, from: 0.1, along: 0.7, size: height * 0.104, also: 2, every: 3 }, tint: [0.85, 1.05, 0.62],
});
