// Yaşayan şehir: araç modelleri, trafik, park etmiş araçlar ve yayalar
import * as THREE from "three";
import { rng } from "./ortak.js";
import { katmanlar } from "./doku.js";

const TUR = { Float32Array, Uint32Array, Uint16Array, Int16Array, Int8Array, Uint8Array };
async function paket(ad) {
  const b = await (await fetch(`/varlik/${ad}.bin`)).arrayBuffer(), n = new DataView(b).getUint32(0, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  return { j, al: ([t, at, k]) => new TUR[t](b, 4 + n + at, k) };
}
// Türkiye trafiğindeki gibi: çoğu beyaz, gri ve siyah
const BOYA = ["#eeeeec", "#eeeeec", "#eeeeec", "#e6e6e3", "#c4c7ca", "#a9adb1", "#83878c", "#5a5e63", "#3a3d41", "#141517", "#141517", "#8e1318", "#b51f1c", "#16305a", "#2a5a8f", "#7d6a52"].map((c) => new THREE.Color(c));
const TAKSI = new THREE.Color("#f2b705");

// ---------------------------------------------------------------- Araç modelleri
async function aracModelleri(scene) {
  const { j, al } = await paket("arac"), doku = await katmanlar("/varlik/arac.webp", j.katman, j.boyut), sinir = { yakin: 60, uzak: 260 };
  const TEKER = `vec3 tz = position; vec3 tn = normal;
    if (tek.x > 0.) { float a = iHal.x / tek.x, c = cos(a), s = sin(a); vec2 q = vec2(tz.y - tek.x, tz.z - tek.y); tz.y = tek.x + q.x * c - q.y * s; tz.z = tek.y + q.x * s + q.y * c; tn.yz = vec2(tn.y * c - tn.z * s, tn.y * s + tn.z * c);
      if (tek.y > 0.) { float d = iHal.y, C = cos(d), S = sin(d), mx = sign(position.x) * iHal.z; vec2 r = vec2(tz.x - mx, tz.z - tek.y); tz.x = mx + r.x * C + r.y * S; tz.z = tek.y - r.x * S + r.y * C; tn.xz = vec2(tn.x * C + tn.z * S, -tn.x * S + tn.z * C); } }`;
  // mal = [katman+1, pürüz, metal, tür]; tür: 0 düz, 1 boya, 2 cam, 3 stop, 4 far, 5 plaka, 6 ışıklı tabela (arac/arac.html)
  const hook = (cam) => (s) => {
    s.uniforms.uDizi = { value: doku };
    s.vertexShader = "attribute vec4 mal; attribute vec3 ren; attribute vec2 tek, uv2x; attribute vec3 iBoya; attribute vec4 iHal; attribute float iPlaka; varying vec4 vMal; varying vec3 vRen, vBoya; varying vec2 vDoku; varying float vFren;\n" + s.vertexShader
      .replace("#include <beginnormal_vertex>", TEKER + "\n vec3 objectNormal = tn;")
      .replace("#include <begin_vertex>", `vec3 transformed = tz; vMal = vec4(mal.x - 1., mal.yz / 255., mal.w); vRen = ren * ren; vBoya = iBoya; vDoku = uv2x; vFren = iHal.w;
        if (mal.w > 4.5 && mal.w < 5.5) { float no = iPlaka > .99 ? floor(iPlaka + .01) - 1. : floor(fract(sin(dot(iBoya.rgb, vec3(12.9, 78.2, 37.7)) + iPlaka * 91.7) * 43758.5) * 14.); vDoku = vec2((mod(no, 2.) + uv2x.x) * .5, (floor(no * .5) + uv2x.y) / 8.); }`);
    s.fragmentShader = "precision highp sampler2DArray; uniform sampler2DArray uDizi; varying vec4 vMal; varying vec3 vRen, vBoya; varying vec2 vDoku; varying float vFren;\n" + s.fragmentShader
      .replace("#include <map_fragment>", `int tur = int(vMal.w + .5); bool boyali = tur == 1; vec3 dk = vMal.x > -.5 ? texture(uDizi, vec3(vDoku, floor(vMal.x + .5))).rgb : vec3(1.); float boyaPay = 1.;
        if (boyali) { if (vMal.x > -.5) { // dokulu boya: aracın kendi rengi seçilen renge çevrilir, plastik ve contalar olduğu gibi kalır
            float mx = max(dk.r, max(dk.g, dk.b)), mn = min(dk.r, min(dk.g, dk.b)); boyaPay = smoothstep(.35, .7, (mx - mn) / max(mx, .001)); diffuseColor.rgb = mix(dk, vBoya * clamp(mx / vRen.r, .25, 1.12), vRen.r > .001 ? boyaPay : 1.); if (vRen.r < .001) diffuseColor.rgb = dk * vBoya; } else diffuseColor.rgb = vRen * vBoya; }
        else diffuseColor.rgb = vRen * dk;
        ${cam ? "float yz = 1. - abs(dot(normalize(vViewPosition), normalize(vNormal))); diffuseColor = vec4(vec3(.006, .009, .01), mix(.4, .9, yz * yz * yz));" : "if (!gl_FrontFacing) { diffuseColor.rgb = min(diffuseColor.rgb, vec3(.035)); boyaPay = 0.; }"}`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = boyali ? mix(.6, .38, boyaPay) : vMal.y;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = boyali ? .22 * boyaPay : vMal.z;")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n material.clearcoat *= boyali ? boyaPay * (1. - smoothstep(.25, .8, length(fwidth(vNormal)))) : tur == 3 || tur == 4 ? .8 : 0.; if (tur == 2) material.specularColor = vec3(.09);")
      .replace("#include <emissivemap_fragment>", "if (tur == 3) totalEmissiveRadiance += diffuseColor.rgb * (vFren > 0. ? 5. * vFren : .12); if (tur == 6) totalEmissiveRadiance += dk * 1.3;");
  };
  // Boyanın üstünde vernik katı; içeriden görünen arka yüzler koyu çizilir
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide }), matCam = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, depthWrite: false });
  mat.onBeforeCompile = hook(false); mat.customProgramCacheKey = () => "arac"; matCam.onBeforeCompile = hook(true); matCam.customProgramCacheKey = () => "arac-cam";
  const tip = {};
  for (const [ad, a] of Object.entries(j.araclar)) {
    const oz = [["position", a.pos, 3], ["normal", a.nor, 4, true], ["uv2x", a.uv, 2], ["mal", a.mal, 4], ["ren", a.ren, 4, true], ["tek", a.tek, 2]].map(([k, v, n, d]) => [k, new THREE.BufferAttribute(al(v), n, !!d)]);
    const kur = (ix, N, golge, m0 = mat, es) => {
      const g = new THREE.BufferGeometry(); for (const [k, v] of oz) g.setAttribute(k, v);
      g.setIndex(new THREE.BufferAttribute(al(ix), 1));
      for (const [k, n] of [["iBoya", 3], ["iHal", 4], ["iPlaka", 1]]) g.setAttribute(k, es ? es.geometry.attributes[k] : new THREE.InstancedBufferAttribute(new Float32Array(N * n), n));
      const m = new THREE.InstancedMesh(g, m0, N); if (es) m.instanceMatrix = es.instanceMatrix;
      m.castShadow = golge; m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
      scene.add(m);
      return m;
    };
    const y = kur(a.yakin, sinir.yakin, true); tip[ad] = { ...a, ad, y, c: kur(a.cam, sinir.yakin, false, matCam, y), u: kur(a.uzak, sinir.uzak, false) };
  }
  // Taksi levhası
  const lv = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.17, 0.2), new THREE.MeshStandardMaterial({ color: "#ffe27a", emissive: "#ffb700", emissiveIntensity: 0.35, roughness: 0.5 }), 60);
  lv.frustumCulled = false; lv.count = 0; scene.add(lv);
  // Araç altı temas gölgesi
  const gc = document.createElement("canvas"); gc.width = gc.height = 64; { const g = gc.getContext("2d"), d = g.createImageData(64, 64); for (let i = 0; i < 4096; i++) { const u = Math.abs((i % 64) - 31.5) / 32, v = Math.abs((i >> 6) - 31.5) / 32, s = (q) => Math.min(1, Math.max(0, (1 - q) / 0.28)); d.data[i * 4 + 3] = 190 * s(u) * s(v); } g.putImageData(d, 0, 0); }
  const temas = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 140);
  temas.frustumCulled = false; temas.count = 0; scene.add(temas); const GO = new THREE.Vector3();
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, "YXZ"), Q = new THREE.Quaternion(), V = new THREE.Vector3(), B = new THREE.Vector3(1, 1, 1);
  return {
    tip,
    /** Boyaya ve cama gökyüzü yansır */
    ortam(env) { for (const m of [mat, matCam]) { m.envMap = env; m.envMapIntensity = 0.95; m.envMapRotation.copy(scene.environmentRotation); } },
    basla() { for (const t of Object.values(tip)) t.y.count = t.u.count = 0; lv.count = temas.count = 0; },
    /** a: { tip, x, y, z, yon, egimX, egimZ, boya, yol, dum, fren, taksi } */
    ciz(a, uzaklik) {
      const t = tip[a.tip], yakin = uzaklik < 48 && t.y.count < sinir.yakin, m = yakin ? t.y : t.u, i = m.count;
      if (i >= (yakin ? sinir.yakin : sinir.uzak)) return;
      m.count++;
      M.compose(V.set(a.x, a.y, a.z), Q.setFromEuler(E.set(-(a.egimX || 0), a.yon, a.egimZ || 0)), B);
      m.setMatrixAt(i, M);
      m.geometry.attributes.iBoya.setXYZ(i, a.boya.r, a.boya.g, a.boya.b);
      m.geometry.attributes.iHal.setXYZW(i, a.yol || 0, a.dum || 0, t.en / 2 - 0.2, a.fren || 0); m.geometry.attributes.iPlaka.setX(i, (a.plaka ??= Math.random()));
      if (uzaklik < 110 && temas.count < 140) temas.setMatrixAt(temas.count++, M2.compose(V.set(a.x, a.y + 0.02, a.z), Q, GO.set(t.en * 1.22, 1, t.boy * 1.1)));
      if (a.taksi && uzaklik < 160 && lv.count < 60) lv.setMatrixAt(lv.count++, M2.makeTranslation(0, t.tavan + 0.075, -0.1).premultiply(M));
    },
    bitir() {
      for (const t of Object.values(tip)) for (const m of [t.y, t.u]) { m.visible = m.count > 0; if (m === t.y) (t.c.count = m.count), (t.c.visible = m.visible); if (!m.count) continue; for (const b of [m.instanceMatrix, m.geometry.attributes.iBoya, m.geometry.attributes.iHal, m.geometry.attributes.iPlaka]) { b.clearUpdateRanges(); b.addUpdateRange(0, m.count * b.itemSize); b.needsUpdate = true; } }
      temas.visible = temas.count > 0; temas.instanceMatrix.needsUpdate = true; lv.visible = lv.count > 0; lv.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------- İnsan modelleri
async function insanModelleri(scene) {
  const { j, al } = await paket("insan"), doku = await katmanlar("/varlik/insan.webp", j.katman, 512), N = 26;
  const kisi = j.insanlar.map((p) => {
    const K = p.kare, H = K * 2, ham = al(p.pos), yon = al(p.nor), P = new Uint16Array(p.n * H * 4), Y = new Uint8Array(p.n * H * 4), h = THREE.DataUtils.toHalfFloat;
    for (let i = 0; i < p.n * H; i++) for (let k = 0; k < 3; k++) { P[i * 4 + k] = h(ham[i * 3 + k] / 1e4); Y[i * 4 + k] = yon[i * 3 + k] + 128; }
    const tP = new THREE.DataTexture(P, p.n, H, THREE.RGBAFormat, THREE.HalfFloatType), tY = new THREE.DataTexture(Y, p.n, H);
    tP.needsUpdate = tY.needsUpdate = true;
    const hook = (golge) => (s) => {
      Object.assign(s.uniforms, { uPoz: { value: tP }, uYon: { value: tY }, uDizi: { value: doku } });
      s.vertexShader = `uniform highp sampler2D uPoz, uYon; attribute float kat; attribute vec2 uv2x; attribute vec2 iHal; varying float vKat; varying vec2 vDoku;
        void insan(out vec3 p, out vec3 n) { float f = fract(iHal.x) * ${K}.; int a = int(f) % ${K}, b = (a + 1) % ${K}, o = int(iHal.y + .5) * ${K}; float t = fract(f);
          p = mix(texelFetch(uPoz, ivec2(gl_VertexID, a + o), 0).xyz, texelFetch(uPoz, ivec2(gl_VertexID, b + o), 0).xyz, t);
          n = normalize(mix(texelFetch(uYon, ivec2(gl_VertexID, a + o), 0).xyz, texelFetch(uYon, ivec2(gl_VertexID, b + o), 0).xyz, t) * 255. - 128.); }\n` + s.vertexShader
        .replace("#include <beginnormal_vertex>", "vec3 ip, objectNormal; insan(ip, objectNormal);")
        .replace("#include <begin_vertex>", (golge ? "vec3 ip, inn; insan(ip, inn);" : "") + " vec3 transformed = ip; vKat = kat; vDoku = vec2(uv2x.x, 1. - uv2x.y);");
      s.fragmentShader = "precision highp sampler2DArray; uniform sampler2DArray uDizi; varying float vKat; varying vec2 vDoku;\n" + s.fragmentShader
        .replace("#include <map_fragment>", "vec4 dk = texture(uDizi, vec3(vDoku, floor(vKat + .5))); if (dk.a < .45) discard; diffuseColor.rgb *= dk.rgb;");
    };
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide }), der = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    mat.onBeforeCompile = hook(false); mat.customProgramCacheKey = () => "insan" + K;
    der.onBeforeCompile = hook(true); der.customProgramCacheKey = () => "insan-golge" + K;
    const kur = (ix, golge) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(ham.subarray(0, p.n * 3), (v) => v / 1e4), 3));
      g.setAttribute("normal", new THREE.BufferAttribute(yon.slice(0, p.n * 3), 3, true));
      g.setAttribute("uv2x", new THREE.BufferAttribute(al(p.uv), 2));
      g.setAttribute("kat", new THREE.BufferAttribute(al(p.kat), 1));
      g.setIndex(new THREE.BufferAttribute(al(ix), 1));
      g.setAttribute("iHal", new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2));
      const m = new THREE.InstancedMesh(g, mat, N);
      m.customDepthMaterial = der; m.castShadow = golge; m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
      scene.add(m);
      return m;
    };
    return { ad: p.ad, sure: p.sure, y: kur(p.yakin, true), u: kur(p.uzak, false) };
  });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), B = new THREE.Vector3();
  return {
    kisi,
    basla() { for (const k of kisi) k.y.count = k.u.count = 0; },
    ciz(a, uzaklik) {
      const k = kisi[a.kim], m = uzaklik < 28 ? k.y : k.u, i = m.count;
      if (i >= N) return;
      m.count++;
      m.setMatrixAt(i, M.compose(V.set(a.x, a.y, a.z), Q.setFromAxisAngle(U, a.yon), B.setScalar(a.boy || 1)));
      m.geometry.attributes.iHal.setXY(i, a.faz, a.dur ? 1 : 0);
    },
    bitir() { for (const k of kisi) for (const m of [k.y, k.u]) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.iHal.needsUpdate = true; } } },
  };
}

// ---------------------------------------------------------------- Şehrin hareketi
export async function canliKur(scene, sehir, { arac = 46, yaya = 90 } = {}) {
  const [AM, IM] = await Promise.all([aracModelleri(scene), insanModelleri(scene)]);
  const T = sehir.M.T, r = rng(77), dugum = new Map(), park = new Map(), trafik = [], insan = [];
  const ak = (x, z) => `${Math.round(x * 5)}_${Math.round(z * 5)}`;
  const nok = (y, i) => [y.p[i * 2] + y.X, y.p[i * 2 + 1] + y.Z];
  const AGIR = [["logan", 17], ["sedan", 15], ["punto", 10], ["hatch", 12], ["tucson", 12], ["suv", 11], ["felicia", 6], ["ducato", 7], ["minibus", 6], ["kamyonet", 4], ["otobus", 5]], TICARI = /ducato|minibus|kamyonet|otobus/;
  const sec = (R, l = AGIR) => { let v = R() * l.reduce((a, q) => a + q[1], 0); for (const [k, w] of l) if ((v -= w) <= 0) return k; return l[0][0]; };
  const giydir = (R, a) => { a.tip ||= sec(R); a.taksi = /^(sedan|logan)$/.test(a.tip) && R() < 0.2; a.plaka = R(); a.boya = a.taksi ? TAKSI : TICARI.test(a.tip) ? BOYA[a.tip === "ducato" ? (R() * 5) | 0 : 0] : BOYA[(R() * BOYA.length) | 0]; return a; };

  // ---- Yol ağı: harita parçaları geldikçe düğümler eklenir ----
  /** Kırmızı park bandı yolun içinde olan bulvar kesiti: park eden bandda, akan trafik kara tarafında */
  const bulvarda = (x) => (sehir.M.bulvar || []).some((b) => x > b.x[0] && x < b.x[1]);
  const bosta = (x) => (sehir.M.bulvar || []).some((b) => b.parkBos && x > b.parkBos[0] && x < b.parkBos[1]);
  /** Aracın kaldırım yanı refüj çimine (11) geliyor mu */
  const refujde = (a, t) => refujIci(a.x - Math.cos(a.yon) * 0.95, a.z + Math.sin(a.yon) * 0.95, t);
  const refujIci = (wx, wz, t) => { const x = wx - t.i * T, z = wz - t.j * T; return (t.veri?.p || []).some((p) => { if (p[0] !== 11 || Math.abs(p[1] - x) > 60 || Math.abs(p[2] - z) > 60) return false; let c = false; for (let i = 1, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }); };
  sehir.olay.kur = (t, key) => {
    const R = rng(t.i * 31 + t.j * 977 + 5), l = [];
    for (const y of t.veri.y) {
      if (y.k > 2) continue;
      y.X = t.i * T; y.Z = t.j * T; y.n2 = y.p.length / 2;
      for (let i = 0; i < y.n2; i++) { const k = ak(...nok(y, i)); (dugum.get(k) || dugum.set(k, []).get(k)).push([y, i]); }
      // Sokak kenarına park etmiş araçlar
      const sahil = y.k === 0 && /^Adnan Menderes/.test(sehir.M.adlar[y.n] || ""); // uyduda deniz tarafı boydan boya park etmiş araç
      if ((y.k === 1 && y.w >= 5.4 && y.w < 9) || sahil) {
        let s = 6 + R() * 10;
        for (let i = 1; i < y.n2; i++) {
          const [ax, az] = nok(y, i - 1), [bx, bz] = nok(y, i), L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
          for (; s < L - 5; s += 5.6 + (R() < (sahil ? 0.12 : 0.28) ? R() * 30 : R() * 1.3)) {
            if (R() < (sahil ? 0.12 : 0.22)) continue;
            if (sahil && bosta(ax + dx * s)) continue;
            const yan = y.o ? 1 : R() < 0.5 ? 1 : -1, o = sahil && bulvarda(ax + dx * s) ? sehir.M.bulvar.find((b) => ax + dx * s > b.x[0] && ax + dx * s < b.x[1]).parkD ?? 2.35 : y.w / 2 + (sahil ? 1.05 : 0.35), x = ax + dx * s - dz * o * yan, z = az + dz * s + dx * o * yan;
            if (sehir.carp(x, z, 1.1, t) || sehir.rayda(x, z, 3) || (sahil && t.veri.a.some((v, q) => q % 3 === 0 && Math.hypot(v + y.X - x, t.veri.a[q + 1] + y.Z - z) < 1.7))) continue;
            const a = giydir(R, { tip: sec(R, AGIR.slice(0, sahil && bulvarda(ax + dx * s) ? 8 : 10)), x, z, yon: Math.atan2(dx * yan, dz * yan), park: true });
            otur(a, 1); l.push(a);
          }
          s = Math.max(5, s - L);
        }
      }
    }
    // Yola açılı park cebi: burunları yola dönük
    for (const b of sehir.M.bulvar || []) for (const [x0, z0, x1, z1, bos = 0.12] of b.otopark || []) { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (let s = 1.5; s < L; s += 2.85) { const x = x0 + ux * s, z = z0 + uz * s; if (Math.floor(x / T) !== t.i || Math.floor(z / T) !== t.j || R() < bos) continue; const a = giydir(R, { tip: sec(R, AGIR.slice(0, 7)), x, z, park: true }); a.yon = Math.atan2(uz, -ux) + 0.3 + (R() - 0.5) * 0.06; otur(a, 1); l.push(a); } }
    // Refüje park edilmez; komşu parçadan taşan refüj de sayılır
    const komsu = [...sehir.parca.values()].filter((q) => q !== t && q.veri && Math.abs(q.i - t.i) < 2 && Math.abs(q.j - t.j) < 2);
    park.set(key, l.filter((a) => ![t, ...komsu].some((q) => refujde(a, q))));
    for (const q of komsu) { const k = `${q.i}_${q.j}`, e = park.get(k); if (e) park.set(k, e.filter((a) => a.bos || !refujde(a, t))); }
  };
  sehir.olay.sil = (t, key) => {
    park.delete(key);
    if (!t.veri) return;
    for (const y of t.veri.y) if (y.n2) for (let i = 0; i < y.n2; i++) { const k = ak(...nok(y, i)), l = dugum.get(k)?.filter((e) => e[0] !== y); l?.length ? dugum.set(k, l) : dugum.delete(k); }
  };
  function otur(a, k) {
    const s = Math.sin(a.yon), c = Math.cos(a.yon), t = AM.tip[a.tip], f = t.on, g = -t.arka;
    const on = sehir.yer(a.x + s * f, a.z + c * f), ar = sehir.yer(a.x - s * g, a.z - c * g), sg = sehir.yer(a.x + c * 0.8, a.z - s * 0.8), sl = sehir.yer(a.x - c * 0.8, a.z + s * 0.8);
    const y = (on * g + ar * f) / (f + g) + (a.park ? 0.18 : 0.115);
    a.y = a.y === undefined ? y : a.y + (y - a.y) * k;
    a.egimX = (a.egimX || 0) + (Math.atan2(on - ar, f + g) - (a.egimX || 0)) * k;
    a.egimZ = (a.egimZ || 0) + (Math.atan2(sg - sl, 1.6) - (a.park && !a.bos ? 0.09 : 0) - (a.egimZ || 0)) * k; // park eden araç sağ tekerlekleriyle kaldırımda
  }

  // ---- Yolda ilerleme ----
  /** Düğümden sonra gidilecek parça: düz gitmeye eğilimli, geri dönmez */
  function sonraki(y, i, d, kinds, R) {
    const [x, z] = nok(y, i), [px, pz] = nok(y, i - d), L = Math.hypot(x - px, z - pz) || 1, ux = (x - px) / L, uz = (z - pz) / L, l = [];
    for (const [q, k] of dugum.get(ak(x, z)) || []) {
      if (!kinds(q)) continue;
      for (const e of [1, -1]) {
        if (k + e < 0 || k + e >= q.n2 || (e < 0 && q.o && q.k < 2)) continue;
        const [a, b] = nok(q, k + e), M = Math.hypot(a - x, b - z) || 1, co = ((a - x) * ux + (b - z) * uz) / M;
        if (co < -0.75) continue;
        l.push([q, k, e, 0.12 + Math.max(0, co) ** 3 * 2.2 + (q === y ? 0.6 : 0), co]);
      }
    }
    if (!l.length) return null;
    let v = R() * l.reduce((a, q) => a + q[3], 0);
    for (const q of l) if ((v -= q[3]) <= 0) return q;
    return l[0];
  }
  function rastgeleYol(kinds, x, z, r0, r1) {
    for (let k = 0; k < 14; k++) {
      const a = r() * 6.283, R = r0 + r() * (r1 - r0), t = sehir.parca.get(`${Math.floor((x + Math.cos(a) * R) / T)}_${Math.floor((z + Math.sin(a) * R) / T)}`);
      if (!t?.veri || !t.veri.y.length) continue;
      const y = t.veri.y[(r() * t.veri.y.length) | 0];
      if (!y.n2 || !kinds(y)) continue;
      const i = 1 + ((r() * (y.n2 - 1)) | 0), [bx, bz] = nok(y, i), d = Math.hypot(bx - x, bz - z);
      if (d < r0 || d > r1) continue;
      return [y, i];
    }
    return null;
  }
  const aracYolu = (y) => y.k < 2 && y.w >= 5, genisYol = (y) => y.k < 2 && y.w >= 7, yayaYolu = (y) => y.k < 3;
  function ilerlet(a, ds, kinds) {
    a.s += ds;
    for (let g = 0; g < 6; g++) {
      const [x0, z0] = nok(a.y0, a.i - a.d), [x1, z1] = nok(a.y0, a.i), L = Math.hypot(x1 - x0, z1 - z0);
      if (a.s < L) { a.ux = (x1 - x0) / (L || 1); a.uz = (z1 - z0) / (L || 1); a.px = x0 + a.ux * a.s; a.pz = z0 + a.uz * a.s; a.kalan = L - a.s; return true; }
      a.s -= L;
      const n = a.plan || sonraki(a.y0, a.i, a.d, kinds, r); a.plan = null;
      if (!n) return false;
      [a.y0, a.i, a.d] = n; a.i += a.d;
      if (!a.y0.n2) return false;
    }
    return true;
  }

  // ---- Araç doğurma ve sürme ----
  function aracDogur(x, z, ilk) {
    const tip = sec(r), k = tip === "otobus" || tip === "kamyonet" ? genisYol : aracYolu, q = rastgeleYol((y) => k(y) && (y.k === 0 || r() < 0.4), x, z, ilk ? 25 : 190, 400);
    if (!q) return;
    const [y, i] = q, d = y.o || r() < 0.5 ? 1 : -1, a = giydir(r, { tip, y0: y, i: d > 0 ? i : i - 1, d, s: 0, k, hiz: 0, istek: 0.82 + r() * 0.4, serit: r(), yol: 0, dum: 0, bekle: 0 });
    if (!ilerlet(a, 0.1, k)) return;
    hedef(a);
    a.x = a.hx; a.z = a.hz; a.fx = a.hx; a.fz = a.hz; a.yon = Math.atan2(a.ux, a.uz);
    const w = AM.tip[tip]; a.ax = a.fx - a.ux * (w.on - w.arka); a.az = a.fz - a.uz * (w.on - w.arka);
    for (const b of trafik) if (Math.hypot(b.x - a.x, b.z - a.z) < 14) return;
    a.hiz = 6; konum(a); otur(a, 1); trafik.push(a);
  }
  /** Şerit: çift yönlüde sağ yarı, tek yönlüde şeritlerden biri */
  function hedef(a) {
    const w = a.y0.w; let o = a.y0.o ? (a.serit < 0.5 && w > 5.5 ? -w * 0.22 : w * 0.22) : w * 0.25;
    if (a.y0.o && sehir.M.bulvar?.length && /^Adnan Menderes/.test(sehir.M.adlar[a.y0.n] || "")) for (const b of sehir.M.bulvar) { const k = THREE.MathUtils.clamp(Math.min(a.px - b.x[0], b.x[1] - a.px) / 25 + 1, 0, 1); o += ((b.akis ?? -1.2) * Math.sign(-a.ux || 1) - o) * k; }
    a.hx = a.px - a.uz * o; a.hz = a.pz + a.ux * o;
  }
  function konum(a) { const t = AM.tip[a.tip], L = t.on - t.arka, k = -t.arka / L; a.yon = Math.atan2(a.fx - a.ax, a.fz - a.az); a.x = a.ax + (a.fx - a.ax) * k; a.z = a.az + (a.fz - a.az) * k; }
  function engel(a, liste, on) {
    // Önündeki araca göre hız sınırı
    const s = Math.sin(a.yon), c = Math.cos(a.yon), B = AM.tip[a.tip].boy / 2; let v = 99;
    for (const b of liste) {
      if (b === a) continue;
      const dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > 34 || Math.abs(dz) > 34) continue;
      const ile = dx * s + dz * c, yan = dx * c - dz * s; if (ile < 0) continue;
      const ayni = Math.cos((b.yon || 0) - a.yon), bosluk = ile - B - (b.yb ?? 2.2);
      const genis = ayni < -0.6 ? 1.3 : ayni < 0.75 ? 2.7 : 1.75;
      if (Math.abs(yan) > genis || bosluk > 24) continue;
      if (ayni < 0.75 && ayni > -0.6 && (bosluk > 7 || a.bekle > 3 + a.serit * 2)) continue; // kavşakta kilitlenmesin
      const vb = Math.max(0, (b.hiz || 0) * ayni);
      v = Math.min(v, bosluk < 1.6 ? 0 : vb + (bosluk - 1.6) * 0.55);
    }
    return v;
  }
  function sur(a, dt, oyuncu) {
    const t = AM.tip[a.tip];
    if (a.sersem > 0) { a.sersem -= dt; a.hiz *= Math.exp(-dt * 3); a.fren = 1; a.vx = (a.vx || 0) * Math.exp(-dt * 3); a.vz = (a.vz || 0) * Math.exp(-dt * 3); for (const k of ["f", "a"]) { a[k + "x"] += a.vx * dt; a[k + "z"] += a.vz * dt; } konum(a); otur(a, 0.3); return true; }
    const sinir = a.y0.k === 0 ? (a.y0.w > 9 ? 17 : 13.5) : 8.5; let ist = sinir * a.istek * (t.boy > 6 ? 0.8 : 1);
    // Dönüş öncesi yavaşla
    if (a.kalan < 26) { a.plan ||= sonraki(a.y0, a.i, a.d, a.k, r); if (!a.plan) ist = Math.min(ist, 3); else if (a.plan[4] < 0.93) ist = Math.min(ist, 3.4 + Math.max(0, a.plan[4]) * 5 + a.kalan * 0.32); }
    const oy = engel(a, oyuncu), v = Math.min(engel(a, trafik), oy);
    a.korna = oy < 0.5 && a.bekle > 1.5;
    ist = Math.min(ist, v);
    a.bekle = a.hiz < 0.6 ? a.bekle + dt : Math.max(0, a.bekle - dt * 2);
    const iv = THREE.MathUtils.clamp((ist - a.hiz) * 1.6, -9, 2.4);
    a.hiz = Math.max(0, a.hiz + iv * dt); a.fren = iv < -1 || (a.hiz < 0.4 && ist < 0.5) ? 1 : 0;
    const ds = a.hiz * dt;
    // Yol noktası, ön dingilin en çok bir boy önünde gider
    const ileri = (a.hx - a.fx) * a.ux + (a.hz - a.fz) * a.uz;
    if (!ilerlet(a, ds * THREE.MathUtils.clamp(1 + (3.2 - ileri) * 0.35, 0.2, 2), a.k)) return false;
    hedef(a);
    const dx = a.hx - a.fx, dz = a.hz - a.fz, D = Math.hypot(dx, dz) || 1;
    if (D > 16) return false;
    // Ön teker hedefe en çok 0,6 radyan kırılır, arka dingil peşinden gelir
    let f = Math.atan2(dx, dz) - a.yon; f = Math.atan2(Math.sin(f), Math.cos(f)); const dum = THREE.MathUtils.clamp(f, -0.62, 0.62);
    a.dum += (dum - a.dum) * (1 - Math.exp(-dt * 8));
    a.fx += Math.sin(a.yon + a.dum) * ds; a.fz += Math.cos(a.yon + a.dum) * ds;
    const L = t.on - t.arka, ex = a.fx - a.ax, ez = a.fz - a.az, E = Math.hypot(ex, ez) || 1;
    a.ax = a.fx - (ex / E) * L; a.az = a.fz - (ez / E) * L;
    a.yol += ds; konum(a); otur(a, 1 - Math.exp(-dt * 12));
    return true;
  }

  // ---- Yayalar ----
  function yayaDogur(x, z, ilk) {
    const q = rastgeleYol(yayaYolu, x, z, ilk ? 6 : 70, 150); if (!q) return;
    const [y, i] = q, d = r() < 0.5 ? 1 : -1;
    const a = { kim: (r() * IM.kisi.length) | 0, y0: y, i: d > 0 ? i : i - 1, d, s: 0, hiz: 1.15 + r() * 0.45, faz: r(), yan: r() < 0.5 ? 1 : -1, pay: 0.7 + r() * 1.1, boy: 0.95 + r() * 0.09, dur: r() < 0.12, sure: 4 + r() * 12, yon: r() * 6.28 };
    if (!ilerlet(a, r() * 5, yayaYolu)) return;
    yayaYer(a); if (!kaldirimda(a)) return; a.x = a.hx; a.z = a.hz;
    if (sehir.carp(a.x, a.z, 0.3)) return;
    a.y = sehir.yer(a.x, a.z) + 0.12; if (a.y < 0.5) return;
    insan.push(a);
  }
  const refujYaya = (a) => { for (const t of sehir.parca.values()) if (t.veri && a.hx > t.i * T - 40 && a.hx < t.i * T + T + 40 && a.hz > t.j * T - 40 && a.hz < t.j * T + T + 40 && refujIci(a.hx, a.hz, t)) return true; return false; };
  /** Çitli refüjde yürünmez: yaya yolun öbür yanındaki kaldırıma geçer; orası da refüjse yürüyüş biter */
  const kaldirimda = (a) => { if (!refujYaya(a)) return true; a.yan = -a.yan; yayaYer(a); return !refujYaya(a); };
  function yayaYer(a) { const w = a.y0.w, o = (a.y0.k === 2 ? w * 0.28 : w / 2 + a.pay) * a.yan; a.hx = a.px - a.uz * o; a.hz = a.pz + a.ux * o; }
  function yuru(a, dt, oy) {
    a.sure -= dt; if (a.sure < 0) { a.dur = !a.dur && r() < 0.25; a.sure = a.dur ? 4 + r() * 9 : 10 + r() * 25; }
    // Üstüne hızla gelen araçtan kaçar
    let kac = null;
    for (const o of oy) { const dx = a.x - o.x, dz = a.z - o.z, D = Math.hypot(dx, dz); if (o.yaya || D > 11 || Math.abs(o.hiz) < 2.2) continue; const s = Math.sin(o.yon) * Math.sign(o.hiz), c = Math.cos(o.yon) * Math.sign(o.hiz); if (dx * s + dz * c > -1) kac = [dx * c - dz * s > 0 ? [c, -s] : [-c, s], D]; }
    if (kac) { const h = kac[1] < 6 ? 5.2 : 3.4, [u] = kac; const nx = a.x + u[0] * h * dt, nz = a.z + u[1] * h * dt; if (!sehir.carp(nx, nz, 0.25)) { a.x = nx; a.z = nz; } a.yon = Math.atan2(u[0], u[1]); a.faz = (a.faz + dt * 2) % 1; a.kosu = 0.6; a.y = sehir.yer(a.x, a.z) + 0.12; return true; }
    a.kosu = 0;
    if (a.dur) { a.faz = (a.faz + dt / 4) % 1; return !sehir.carp(a.x, a.z, 0.12); } // sonradan yüklenen bina üstüne geldiyse kalkar
    const ileri = (a.hx - a.x) * a.ux + (a.hz - a.z) * a.uz;
    if (ileri < 1.4 && !ilerlet(a, (a.hiz + 0.4) * dt, yayaYolu)) return false;
    yayaYer(a); if ((a.say || 0) % 16 === 0 && !kaldirimda(a)) return false;
    const dx = a.hx - a.x, dz = a.hz - a.z, D = Math.hypot(dx, dz) || 1; if (D > 26) return false;
    let nx = a.x + (dx / D) * a.hiz * dt, nz = a.z + (dz / D) * a.hiz * dt;
    a.say = (a.say || 0) + 1; { const k = sehir.carp(nx, nz, 0.35); if (k) { if (k.it > 1.5) return false; nx += k.nx * k.it; nz += k.nz * k.it; } }
    a.x = nx; a.z = nz;
    let f = Math.atan2(dx, dz) - a.yon; f = Math.atan2(Math.sin(f), Math.cos(f)); a.yon += f * (1 - Math.exp(-dt * 6));
    a.faz = (a.faz + (dt * a.hiz) / 1.45 / 1.2) % 1;
    a.y = sehir.yer(a.x, a.z) + (a.y0.k === 2 ? 0.08 : a.y0.w > 5 ? 0.26 : 0.1);
    return true;
  }

  const kon = new THREE.Frustum(), pv = new THREE.Matrix4(), kure = new THREE.Sphere();
  let isindi = false;
  /** oyuncu: { x, z, yon, hiz } listesi (araba ve/veya yürüyen) */
  function guncelle(dt, x, z, oyuncu, camera, benim, ben) {
    oyuncu = oyuncu.concat(ek);
    if (!isindi && dugum.size) { for (let i = 0; i < arac * 6 && trafik.length < arac; i++) aracDogur(x, z, true); for (let i = 0; i < yaya * 5 && insan.length < yaya; i++) yayaDogur(x, z, true); isindi = true; }
    if (trafik.length < arac) for (let i = 0; i < 3; i++) aracDogur(x, z, false);
    if (insan.length < yaya) for (let i = 0; i < 3; i++) yayaDogur(x, z, false);
    const n = Math.max(1, Math.ceil(dt / 0.034));
    for (let k = 0; k < n; k++) for (let i = trafik.length - 1; i >= 0; i--) { const a = trafik[i]; if (!sur(a, dt / n, oyuncu) || Math.hypot(a.x - x, a.z - z) > 430 || (a.bekle > 25 && Math.hypot(a.x - x, a.z - z) > 60)) trafik.splice(i, 1); }
    for (let i = insan.length - 1; i >= 0; i--) if (!yuru(insan[i], dt, oyuncu) || Math.hypot(insan[i].x - x, insan[i].z - z) > 175) insan.splice(i, 1);
    // Çizim: görüş dışındakiler elenir, gölgesi görünebilecek yakınlar kalır
    kon.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const C = camera.position, gor = (a, R) => { const D = Math.hypot(a.x - C.x, a.z - C.z); kure.center.set(a.x, a.y + 1, a.z); kure.radius = R; return D < 14 || kon.intersectsSphere(kure) ? D : -1; };
    AM.basla(); IM.basla();
    if (benim) AM.ciz(benim, 0);
    for (const a of trafik) { const D = gor(a, 6); if (D >= 0) AM.ciz(a, D); }
    for (const l of park.values()) for (const a of l) { if (Math.abs(a.x - C.x) > 330 || Math.abs(a.z - C.z) > 330) continue; const D = gor(a, 3.5); if (D >= 0) AM.ciz(a, D); }
    if (ben) IM.ciz(ben, 0);
    for (const a of insan) { const D = gor(a, 1.6); if (D >= 0) IM.ciz(a, D); }
    for (const a of duran) { if (Math.abs(a.x - C.x) > 150 || Math.abs(a.z - C.z) > 150) continue; a.faz = (a.faz + dt / 5) % 1; const D = gor(a, 1.6); if (D >= 0) IM.ciz(a, D); }
    AM.bitir(); IM.bitir();
  }
  const duran = []; // yerinde duran insanlar: iskeledeki balıkçılar
  const ek = []; // tramvay bölümleri
  function* yakinlar(x, z, R) { for (const a of ek) if (Math.abs(a.x - x) < R && Math.abs(a.z - z) < R) yield a; for (const a of trafik) if (Math.abs(a.x - x) < R && Math.abs(a.z - z) < R) yield a; for (const [k, l] of park) { const [i, j] = k.split("_"); if (x < i * T - R || x > i * T + T + R || z < j * T - R || z > j * T + T + R) continue; for (const a of l) if (Math.abs(a.x - x) < R && Math.abs(a.z - z) < R) yield a; } }
  /** Daireyi araçlardan dışarı iter */
  function carp(x, z, R, vx = 0, vz = 0) {
    let s = null;
    for (const a of yakinlar(x, z, 8)) {
      const t = a.olcu || AM.tip[a.tip], S = Math.sin(a.yon), C = Math.cos(a.yon), dx = x - a.x, dz = z - a.z, f = dx * S + dz * C, y = dx * C - dz * S, hf = t.boy / 2, hy = t.en / 2 - 0.08;
      const cf = Math.max(-hf, Math.min(hf, f)), cy = Math.max(-hy, Math.min(hy, y)); let ef = f - cf, ey = y - cy, D = Math.hypot(ef, ey), it;
      if (D > R) continue;
      if (D < 1e-4) { const df = hf - Math.abs(f), dy = hy - Math.abs(y); if (dy < df) { ef = 0; ey = Math.sign(y) || 1; it = dy + R; } else { ey = 0; ef = Math.sign(f) || 1; it = df + R; } } else { ef /= D; ey /= D; it = R - D; }
      if (!s || it > s.it) s = { it, nx: ef * S + ey * C, nz: ef * C - ey * S, a };
    }
    if (s && !s.a.park) { const g = vx * s.nx + vz * s.nz; if (g < -1.5) Object.assign(s.a, { sersem: 2.5, vx: -s.nx * -g * 0.5, vz: -s.nz * -g * 0.5 }); }
    return s;
  }
  /** Yakındaki araca binilir: şehirden alınır, oyuncunun olur */
  function bin(x, z) {
    let e = null; for (const a of yakinlar(x, z, 6)) { if (a.tram) continue; const d = Math.hypot(a.x - x, a.z - z); if (d < AM.tip[a.tip].boy / 2 + 1.6 && (!e || d < e.d)) e = { d, a }; }
    if (!e) return null;
    const i = trafik.indexOf(e.a); if (i >= 0) trafik.splice(i, 1); else for (const l of park.values()) { const k = l.indexOf(e.a); if (k >= 0) l.splice(k, 1); }
    return e.a;
  }
  const birak = (a) => { const k = `${Math.floor(a.x / T)}_${Math.floor(a.z / T)}`; park.get(k)?.push({ ...a, park: true, bos: true, fren: 0 }); };
  const bosalt = () => { trafik.length = insan.length = 0; isindi = false; };
  return { AM, IM, ek, duran, trafik, insan, park, guncelle, carp, bin, birak, bosalt, dugum };
}
