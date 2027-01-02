// Geliştirici modu (yalnız localhost): F1 kuş bakışı, F2 uydu, F3 ham OSM yolları, F4 ham bina izleri, F5 yükseklik, F6 konum, F7 uydu + oyun bindirme, F8 aynı noktanın Google Street View'ı (ayrı pencere), F9 yol boyunca 30 m ilerle ve aç.
// Street View Google'ın kendi sitesinde açılır: görüntü indirilmez, oyuna konmaz, oyunun haritasıyla aynı ekranda gösterilmez (Google Maps şartları 3.2.3).
// Uydu görüntüsü yalnız ekrana akar (Esri World Imagery); dosyaya yazılmaz, oyun paketine girmez.
import * as THREE from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";

import { SEHIR, LAT0, LON0, KX, KZ } from "./ilce.js";
const MER = 20037508.342789244;
export const xz = (la, lo) => [(lo - LON0) * KX, (LAT0 - la) * KZ], ll = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];
/** WGS84 elipsoidinde iki nokta arası [doğu, kuzey] metre: oyun ölçeğinden bağımsız */
export function gercekMetre([a, b], [c, d]) { const f = (((a + c) / 2) * Math.PI) / 180; return [(d - b) * (111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f)), (c - a) * (111132.92 - 559.82 * Math.cos(2 * f) + 1.175 * Math.cos(4 * f))]; }
const el = (tag, ozel = {}, ...ic) => { const e = Object.assign(document.createElement(tag), ozel); e.append(...ic); return e; };

/** Google Maps bağlantısı; oyunda yon 0 güneye bakar, Google'da 0 kuzeydir */
export function sokakAdres(x, z, yon) { const [la, lo] = ll(x, z), h = (((180 - (yon * 180) / Math.PI) % 360) + 360) % 360; return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la.toFixed(6)},${lo.toFixed(6)}&heading=${h.toFixed(0)}&pitch=0&fov=80`; }

export function gelistiriciKur({ scene, renderer, sehir, sahil, oyuncu, duyur }) {
  const D = { kus: false, uydu: false, yol: false, bina: false, yukseklik: false, bilgi: false, saydam: 1, tahmin: false, olc: false };
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000), mrk = { x: 0, z: 0, en: 420 };
  const kok = new THREE.Group(); kok.renderOrder = 50; scene.add(kok);
  let veri = null, veriIs = null; const duz = { yol: {}, bina: {} };

  // ---- Panel ----
  const TUS = [["F1", "kus", "Kuş bakışı"], ["F2", "uydu", "Uydu görüntüsü"], ["F3", "yol", "Gerçek yol verisi (OSM)"], ["F4", "bina", "Gerçek bina sınırları"], ["F5", "yukseklik", "Arazi yükseklikleri"], ["F6", "bilgi", "Enlem, boylam"], ["F7", "bindir", "Uydu + oyun bindirme"]];
  const dgm = {}, liste = el("div", { className: "gelTus" });
  for (const [t, ad, yazi] of TUS) { dgm[ad] = el("button", { type: "button", onclick: () => cevir(ad) }, el("kbd", { textContent: t }), yazi); liste.append(dgm[ad]); }
  const surgu = el("input", { type: "range", min: 0, max: 100, value: 100, oninput: () => { D.saydam = surgu.value / 100; yaz(); } }), yuzde = el("output"), bilgi = el("pre"), lejant = el("div", { className: "gelLej" });
  const olcB = el("button", { type: "button", onclick: () => { D.olc = !D.olc; olcum.length = 0; olcCiz(); yaz(); } }, "Mesafe ölç"), olcY = el("pre"), tahB = el("button", { type: "button", onclick: () => { D.tahmin = !D.tahmin; sahil.tahmin(D.tahmin); yaz(); } }, "Tahmini donatıyı göster"), form = el("form", { hidden: true });
  const kap = el("p", { className: "gelKap" });
  const panel = el("aside", { id: "gel", hidden: true }, el("h2", { textContent: "Geliştirici modu" }), liste, el("label", {}, "Uydu saydamlığı ", surgu, yuzde), el("div", { className: "gelTus" }, olcB, tahB), olcY, lejant, form, bilgi, kap);
  document.body.append(panel);
  const cizgi = el("div", { id: "gelOlcek", hidden: true }, el("i"), el("span")); document.body.append(cizgi);
  panel.addEventListener("keydown", (e) => { if (!/^F\d/.test(e.code)) e.stopPropagation(); });

  function yaz() {
    for (const [, ad] of TUS) dgm[ad].setAttribute("aria-pressed", ad === "bindir" ? D.kus && D.uydu && D.yol && D.bina && D.saydam < 1 : !!D[ad]);
    olcB.setAttribute("aria-pressed", D.olc); tahB.setAttribute("aria-pressed", D.tahmin); surgu.value = D.saydam * 100; yuzde.textContent = `%${Math.round(D.saydam * 100)}`;
    panel.hidden = !(D.kus || D.uydu || D.yol || D.bina || D.yukseklik || D.bilgi); cizgi.hidden = !D.kus; document.body.classList.toggle("kusbakisi", D.kus);
    lejant.replaceChildren(...[...(D.yol ? [["#34e07a", "Yol: şerit sayısı biliniyor"], ["#d6ff3d", "Yol: şerit uydudan okundu"], ["#ffa11f", "Yol: şerit sayısı bilinmiyor"], ["#35c8ff", "Yaya, bisiklet yolu"], ["#ff4df0", "Tramvay"], ["#ffffff", "Kıyı çizgisi, iskele"]] : []), ...(D.bina ? [["#34e07a", "Bina: kat sayısı biliniyor"], ["#ffe14a", "Bina: OSM izi, kat sayısı tahmini"], ["#ff5a45", "Bina: Microsoft izi, kat sayısı tahmini"]] : [])].map(([r, y]) => el("span", {}, Object.assign(el("i"), { style: `background:${r}` }), y)));
    kap.textContent = D.uydu ? `Uydu: Esri, Vantor, Earthstar Geographics ve GIS kullanıcıları. ${SEHIR.uyduBilgi || "Çekim tarihi bu şehir için okunmadı."} Yalnız doğrulama içindir.` : D.yol || D.bina ? "Yol ve bina: © OpenStreetMap katkıcıları (ODbL), Microsoft Building Footprints (ODbL)." : "";
    for (const m of [cizgiYol, cizgiBina]) if (m) m.visible = m === cizgiYol ? D.yol : D.bina;
    uyduK.visible = D.uydu; yukM.visible = D.yukseklik;
    const ustte = !D.kus; for (const m of [matYol, matBina]) m.depthTest = ustte;
    karoMat.forEach((m) => { m.opacity = D.saydam; m.depthTest = ustte; });
  }
  function cevir(ad) {
    const once = D.kus;
    if (ad === "bindir") { const ac = dgm.bindir.getAttribute("aria-pressed") !== "true"; Object.assign(D, { kus: ac, uydu: ac, yol: ac, bina: ac, saydam: ac ? 0.5 : 1 }); }
    else { D[ad] = !D[ad]; if (ad === "uydu" && D.uydu) D.saydam = 1; }
    if (D.kus && !once) { const o = oyuncu(); mrk.x = o.x; mrk.z = o.z; }
    if (!D.kus) { D.olc = false; form.hidden = true; }
    if (D.yol || D.bina) yukle();
    yaz();
  }

  // ---- Uydu karoları: araziye serilir ----
  const uyduK = new THREE.Group(); kok.add(uyduK); const karo = new Map(), karoMat = new Set(), yukleyici = new THREE.TextureLoader(); let hata = 0;
  const merX = (x) => ((ll(x, 0)[1] + 180) / 360), merY = (z) => { const r = (ll(0, z)[0] * Math.PI) / 180; return (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2; };
  const tersX = (u) => xz(0, u * 360 - 180)[0], tersZ = (v) => xz((Math.atan(Math.sinh(Math.PI * (1 - 2 * v))) * 180) / Math.PI, 0)[1];
  function uyduGuncelle(x, z, en) {
    const Z = en < 1000 ? 18 : en < 2200 ? 17 : 16, n = 2 ** Z, i0 = Math.floor(merX(x) * n), j0 = Math.floor(merY(z) * n), m = 40075016 / n * Math.cos((41.34 * Math.PI) / 180), R = Math.min(8, Math.ceil(en / 2 / m) + 1), Rz = Math.min(R, Math.ceil((en / 2) * (innerHeight / innerWidth) / m) + 1), ister = new Set();
    for (let b = -Rz; b <= Rz; b++) for (let a = -R; a <= R; a++) ister.add(`${Z}/${j0 + b}/${i0 + a}`);
    for (const [k, t] of karo) if (!ister.has(k)) { t.geometry.dispose(); t.material.map?.dispose(); t.material.dispose(); karoMat.delete(t.material); uyduK.remove(t); karo.delete(k); }
    for (const k of ister) {
      if (karo.has(k)) continue; const [, j, i] = k.split("/").map(Number), S = 6, p = [], uv = [], ix = [];
      for (let b = 0; b <= S; b++) for (let a = 0; a <= S; a++) { const X = tersX((i + a / S) / n), Y = tersZ((j + b / S) / n); p.push(X, Math.max(0, sehir.yer(X, Y)) + 0.45, Y); uv.push(a / S, 1 - b / S); if (a < S && b < S) { const q = b * (S + 1) + a; ix.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      const mt = new THREE.MeshBasicMaterial({ transparent: true, opacity: D.saydam, depthTest: !D.kus, depthWrite: false, fog: false, toneMapped: false }), t = new THREE.Mesh(g, mt); t.renderOrder = 60; t.visible = false; karo.set(k, t); karoMat.add(mt); uyduK.add(t);
      yukleyici.load(`https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/${k}`, (d) => { if (karo.get(k) !== t) return d.dispose(); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 4; mt.map = d; mt.needsUpdate = true; t.visible = true; }, undefined, () => { if (!hata++) duyur("Uydu görüntüsü gelmedi, internet bağlantısını kontrol et"); });
    }
  }

  // ---- Ham veri çizgileri ----
  const cm = () => new LineMaterial({ vertexColors: true, linewidth: 2.4, fog: false, toneMapped: false, transparent: true }), matYol = cm(), matBina = cm(); matBina.linewidth = 2;
  let cizgiYol = null, cizgiBina = null;
  const renkYol = (y) => (y.tur === "tram" ? "#ff4df0" : /foot|cycle|path|steps|pedestrian/.test(y.tur) ? "#35c8ff" : y.serit || duz.yol[y.id]?.serit ? "#34e07a" : y.oku ? "#d6ff3d" : "#ffa11f"), renkBina = (b) => (b.kat || b.boy || b.duz ? "#34e07a" : b.k === "osm" ? "#ffe14a" : "#ff5a45");
  function cizgiler(l, renk, mat) { const p = [], c = [], C = new THREE.Color(); for (const q of l) { C.set(renk(q)); for (let i = 2; i < q.w.length; i += 2) { const [a, b, d, e] = [q.w[i - 2], q.w[i - 1], q.w[i], q.w[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(d - a, e - b) / 15)); for (let s = 0; s < n; s++) for (const t of [s / n, (s + 1) / n]) { const x = a + (d - a) * t, z = b + (e - b) * t; p.push(x, Math.max(0, sehir.yer(x, z)) + 0.6, z); c.push(C.r, C.g, C.b); } } }
    const g = new LineSegmentsGeometry(); g.setPositions(p); g.setColors(c); const m = new LineSegments2(g, mat); m.renderOrder = 70; m.frustumCulled = false; kok.add(m); return m; }
  function ciz() { for (const m of [cizgiYol, cizgiBina]) if (m) { m.geometry.dispose(); kok.remove(m); } for (const b of veri.bina) b.duz = Object.keys(duz.bina).some((k) => { const [x, z] = xz(...k.split(",").map(Number)); return icinde(b.w, x, z); }); cizgiYol = cizgiler([...veri.yol, ...veri.kiyi], (y) => (y.tur ? renkYol(y) : "#ffffff"), matYol); cizgiBina = cizgiler(veri.bina, renkBina, matBina); yaz(); }
  const yukle = () => (veriIs ||= Promise.all([fetch("/gel/sehir.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }), fetch("/gel/duzeltme").then((r) => r.json())]).then(([v, d]) => { for (const q of [...v.yol, ...v.bina, ...v.kiyi]) { q.w = []; for (let i = 0; i < q.p.length; i += 2) q.w.push(...xz(q.p[i], q.p[i + 1])); } veri = v; Object.assign(duz, d); ciz(); }).catch((e) => { veriIs = null; duyur("Karşılaştırma verisi okunamadı: " + e.message); }));

  // ---- Yükseklik katmanı: renk + 1 m ve 5 m eş yükselti eğrileri ----
  const yukM = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: "varying float y; attribute float ger; void main(){ y = ger; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying float y; void main(){ float f = fwidth(y); vec3 c = y < 0. ? mix(vec3(.3,.65,1.), vec3(.02,.1,.4), clamp(-y / 8., 0., 1.)) : mix(mix(vec3(.1,.55,.25), vec3(.95,.85,.3), clamp(y / 20., 0., 1.)), vec3(.75,.2,.1), clamp((y - 20.) / 80., 0., 1.));
      float a = .5, e1 = 1. - smoothstep(0., 1.4, abs(fract(y + .5) - .5) / f), e5 = 1. - smoothstep(0., 2.2, abs(fract(y / 5. + .5) - .5) * 5. / f), e0 = 1. - smoothstep(0., 3., abs(y) / f); if (f > .45) e1 = 0.;
      c = mix(c, vec3(0.), max(e1 * .45, e5 * .9)); c = mix(c, vec3(1.), e0); gl_FragColor = vec4(c, max(a, max(e0, max(e1 * .6, e5)))); gl_FragColor.rgb /= 1. + max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); }` })); yukM.renderOrder = 65; yukM.frustumCulled = false; yukM.visible = false; kok.add(yukM); let yk = "";
  function yukGuncelle(x, z, en) { const G = sehir.M.G, n = Math.min(100, Math.ceil(Math.max(700, en) / G / 2) + 3), i0 = Math.round((x - sehir.M.GX) / G), j0 = Math.round((z - sehir.M.GZ) / G), k = `${i0 >> 2}_${j0 >> 2}_${n}_${D.kus}`; yukM.material.depthTest = !D.kus; if (k === yk) return; yk = k; const p = [], v = [], ix = [], N = 2 * n + 1; for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const X = sehir.M.GX + (i0 + a) * G, Z = sehir.M.GZ + (j0 + b) * G, y = sehir.yer(X, Z); p.push(X, Math.max(0.05, y) + 0.5, Z); v.push(y); if (a < n && b < n) { const q = (b + n) * N + a + n; ix.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); } }
    yukM.geometry.dispose(); const g = (yukM.geometry = new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("ger", new THREE.Float32BufferAttribute(v, 1)); g.setIndex(ix); }

  // ---- İmleç, kaydırma, ölçüm, seçim ----
  const fare = { px: 0, py: 0, x: 0, z: 0, var: false }, olcum = [], tuval = renderer.domElement, isin = new THREE.Raycaster(), nd = new THREE.Vector2();
  const yerBul = (kamera) => { nd.set((fare.px / innerWidth) * 2 - 1, 1 - (fare.py / innerHeight) * 2); isin.setFromCamera(nd, kamera); const { origin: o, direction: d } = isin.ray; if (D.kus) { fare.x = o.x; fare.z = o.z; fare.var = true; return; } fare.var = false; for (let s = 1; s < 1500; s += Math.max(0.5, s * 0.01)) { const x = o.x + d.x * s, z = o.z + d.z * s; if (o.y + d.y * s <= Math.max(0, sehir.yer(x, z))) { Object.assign(fare, { x, z, var: true }); return; } } };
  let tut = null;
  tuval.addEventListener("pointermove", (e) => { fare.px = e.clientX; fare.py = e.clientY; if (tut && D.kus) { const m = mrk.en / innerWidth; mrk.x = tut.x - (e.clientX - tut.px) * m; mrk.z = tut.z - (e.clientY - tut.py) * m; if (Math.hypot(e.clientX - tut.px, e.clientY - tut.py) > 4) tut.kay = true; } });
  tuval.addEventListener("pointerdown", (e) => { fare.px = e.clientX; fare.py = e.clientY; if (D.kus && e.button === 0) { tut = { px: e.clientX, py: e.clientY, x: mrk.x, z: mrk.z }; tuval.setPointerCapture(e.pointerId); } });
  tuval.addEventListener("pointerup", () => { const t = tut; tut = null; if (!t || t.kay || !D.kus) return; yerBul(cam); D.olc ? olcEkle(fare.x, fare.z) : sec(fare.x, fare.z); });
  tuval.addEventListener("pointercancel", () => (tut = null));
  tuval.addEventListener("wheel", (e) => { if (!D.kus) return; e.preventDefault(); const o = mrk.en; mrk.en = Math.max(40, Math.min(1500, o * Math.exp(e.deltaY * 0.0012))); const k = (mrk.en - o) / innerWidth; mrk.x -= (e.clientX - innerWidth / 2) * k; mrk.z -= (e.clientY - innerHeight / 2) * k; }, { passive: false });
  const olcG = new THREE.Group(); kok.add(olcG); const olcMat = new LineMaterial({ color: "#ff2bd6", linewidth: 3, depthTest: false, transparent: true, fog: false, toneMapped: false });
  const olcEkle = (x, z) => { if (olcum.length >= 2) olcum.length = 0; olcum.push([x, z]); olcCiz(); return olcum.length === 2 ? olcSonuc() : null; };
  function olcSonuc() { const [a, b] = olcum, [d, k] = gercekMetre(ll(...a), ll(...b)); return { oyun: Math.hypot(b[0] - a[0], b[1] - a[1]), gercek: Math.hypot(d, k), dogu: d, kuzey: k }; }
  function olcCiz() {
    olcG.children.slice().forEach((m) => { m.geometry.dispose(); olcG.remove(m); }); const p = [], Y = 900, s = mrk.en * 0.008, ek = (x, z) => p.push(x - s, Y, z, x + s, Y, z, x, Y, z - s, x, Y, z + s);
    if (olcum.length) { olcum.forEach((q) => ek(...q)); if (olcum[1]) p.push(olcum[0][0], Y, olcum[0][1], olcum[1][0], Y, olcum[1][1]); const g = new LineSegmentsGeometry(); g.setPositions(p); const m = new LineSegments2(g, olcMat); m.renderOrder = 90; m.frustumCulled = false; olcG.add(m); }
    if (!D.olc) olcY.textContent = ""; else if (olcum.length < 2) olcY.textContent = olcum.length ? "İkinci noktaya tıkla" : "İlk noktaya tıkla"; else { const r = olcSonuc(); olcY.textContent = `Mesafe ${r.gercek.toFixed(2)} m (oyunda ${r.oyun.toFixed(2)} m)\n${Math.abs(r.dogu).toFixed(2)} m ${r.dogu < 0 ? "batı" : "doğu"}, ${Math.abs(r.kuzey).toFixed(2)} m ${r.kuzey < 0 ? "güney" : "kuzey"}`; }
  }
  const icinde = (w, x, z) => { let c = false; for (let i = 0, j = w.length - 2; i < w.length; j = i, i += 2) if (w[i + 1] > z !== w[j + 1] > z && x < ((w[j] - w[i]) * (z - w[i + 1])) / (w[j + 1] - w[i + 1]) + w[i]) c = !c; return c; };
  function bul(x, z) {
    if (!veri) return null; if (D.bina) { const b = veri.bina.find((q) => icinde(q.w, x, z)); if (b) return { b }; }
    if (!D.yol) return null; let en = [Math.max(4, mrk.en / 90)], y = null; for (const q of veri.yol) if (q.tur !== "tram") for (let i = 2; i < q.w.length; i += 2) { const ax = q.w[i - 2], az = q.w[i - 1], dx = q.w[i] - ax, dz = q.w[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < en[0]) { en = [d]; y = q; } } return y && { y };
  }
  // Seçilen yol ya da binanın yerinde doğrulanmış bilgisi kaydedilir; harita yeniden üretilince oyuna girer
  function sec(x, z) {
    const s = bul(x, z); form.hidden = !s; if (!s) return; form.replaceChildren();
    const sayi = (ad, v, max, adim = 1) => el("input", { type: "number", name: ad, min: 0, max, step: adim, value: v || "" }), sat = (y, i) => el("label", {}, y + " ", i);
    if (s.y) { const y = s.y, d = duz.yol[y.id] || {}, tek = el("input", { type: "checkbox", name: "tekyon", checked: d.tekyon ?? y.tekyon }); form.append(el("b", { textContent: y.ad || "Adsız yol" }), el("small", { textContent: `${y.tur}, OSM ${y.id}. Şerit: ${d.serit || y.serit || (y.oku > 0 ? y.oku + " (uydudan)" : y.oku < 0 ? "uyduda çizgi görünmüyor" : "bilinmiyor")}` }), sat("Toplam şerit", sayi("serit", d.serit || y.serit, 8)), sat("Genişlik (m)", sayi("en", d.en || y.en, 40, 0.1)), sat("Tek yön", tek)); }
    else { const b = s.b, [la, lo] = ll(x, z), k = Object.keys(duz.bina).find((q) => icinde(b.w, ...xz(...q.split(",").map(Number)))) || `${la.toFixed(6)},${lo.toFixed(6)}`; s.k = k; form.append(el("b", { textContent: b.ad || "Bina" }), el("small", { textContent: `${b.k === "osm" ? "OSM " + b.id : "Microsoft izi"}. Kat: ${duz.bina[k]?.kat || b.kat || "bilinmiyor"}` }), sat("Kat sayısı", sayi("kat", duz.bina[k]?.kat || b.kat, 40))); }
    form.append(el("button", { type: "submit" }, "Kaydet"));
    form.onsubmit = async (e) => { e.preventDefault(); const f = new FormData(form), n = (a) => +f.get(a) || undefined; const g = s.y ? { tur: "yol", id: String(s.y.id), veri: { serit: n("serit"), en: n("en"), tekyon: f.has("tekyon") } } : { tur: "bina", id: s.k, veri: { kat: n("kat") } };
      try { const r = await fetch("/gel/duzeltme", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(g) }); if (!r.ok) throw new Error(await r.text()); Object.assign(duz, await r.json()); ciz(); duyur("Kaydedildi. Harita yeniden üretilince oyuna girer"); } catch (h) { duyur("Kaydedilemedi: " + h.message); } };
  }

  function sokakAc() { const o = oyuncu(), u = sokakAdres(o.x, o.z, o.yon); if (!window.open(u, "sokakGorunumu", `popup,width=${Math.round(screen.availWidth / 2)},height=${screen.availHeight},left=${Math.round(screen.availWidth / 2)},top=0`)) duyur("Tarayıcı pencereyi engelledi; bu site için açılır pencereye izin ver"); return u; }
  /** Yol boyunca m metre ilerler; yol ekseninden uzaklığını korur */
  function ilerle(m = 30) {
    const o = oyuncu(); let y = sehir.yol(o.x, o.z, 40, true); if (!y) { duyur("Yakında yol yok"); return false; }
    const yx = Math.cos(y.yon), yz = -Math.sin(y.yon), yan = (o.x - y.x) * yx + (o.z - y.z) * yz; let ters = Math.cos(o.yon - y.yon) < 0, x = y.x, z = y.z, yon = y.yon + (ters ? Math.PI : 0), ad = y.ad;
    for (let i = 0; i < m; i += 2) { const q = sehir.yol(x + Math.sin(yon) * 2, z + Math.cos(yon) * 2, 12, true); if (!q || (ad && q.ad && q.ad !== ad)) { x += Math.sin(yon) * 2; z += Math.cos(yon) * 2; continue; } x = q.x; z = q.z; yon = q.yon + (Math.cos(yon - q.yon) < 0 ? Math.PI : 0); }
    const s = ters ? -yan : yan, X = x + Math.cos(yon) * s, Z = z - Math.sin(yon) * s; Object.assign(o, { x: X, z: Z, yon, vx: 0, vz: 0, hiz: 0, y: sehir.yer(X, Z) }); return true;
  }
  for (const [t, yazi, is] of [["F8", "Gerçek sokak görünümü (Google, ayrı pencere)", sokakAc], ["F9", "Yolda 30 m ilerle ve göster", () => ilerle() && sokakAc()]]) {
    liste.append(el("button", { type: "button", onclick: is }, el("kbd", { textContent: t }), yazi));
    addEventListener("keydown", (e) => { if (e.code !== t || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); if (!e.repeat) is(); });
  }
  addEventListener("keydown", (e) => { const t = TUS.find((q) => q[0] === e.code); if (!t || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); if (!e.repeat) cevir(t[1]); });
  yaz();
  let bilgiAt = 0;
  const f6 = (v) => v.toFixed(6).replace(".", ",");
  return {
    D, cevir, mrk, ilerle, sokakAc, olcEkle, olcSonuc, ll, xz, bul, karo, get veri() { return veri; }, yukle,
    get kus() { return D.kus; },
    /** Kuş bakışında tuşlar haritayı kaydırır; sahne merkezi harita merkezidir */
    guncelle(dt, tus, kamera, o) {
      if (D.kus) {
        const v = mrk.en * dt * 0.7; if (tus.has("KeyW")) mrk.z -= v; if (tus.has("KeyS")) mrk.z += v; if (tus.has("KeyA")) mrk.x -= v; if (tus.has("KeyD")) mrk.x += v;
        const h = mrk.en / 2, y = Math.max(0, sehir.yer(mrk.x, mrk.z)); Object.assign(cam, { left: -h, right: h, top: (h * innerHeight) / innerWidth, bottom: (-h * innerHeight) / innerWidth }); cam.up.set(0, 0, -1); cam.position.set(mrk.x, y + 950, mrk.z); cam.lookAt(mrk.x, y, mrk.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        const adim = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((q) => (q / mrk.en) * innerWidth > 90) || 500; cizgi.firstChild.style.width = `${(adim / mrk.en) * innerWidth}px`; cizgi.lastChild.textContent = `${adim} m, kuzey yukarıda`;
      }
      const m = D.kus ? mrk : o, en = D.kus ? mrk.en : 700; if (D.uydu) uyduGuncelle(m.x, m.z, en); if (D.yukseklik) yukGuncelle(m.x, m.z, en);
      const t = performance.now(); if (D.bilgi && t > bilgiAt) { bilgiAt = t + 120; yerBul(D.kus ? cam : kamera); const [a, b] = ll(o.x, o.z), [c, d] = ll(fare.x, fare.z), T = sehir.M.T; bilgi.textContent = `Oyuncu  ${f6(a)}, ${f6(b)}\n        zemin ${sehir.yer(o.x, o.z).toFixed(1)} m, parça ${Math.floor(o.x / T)}_${Math.floor(o.z / T)}\n` + (fare.var ? `İmleç   ${f6(c)}, ${f6(d)}\n        zemin ${sehir.yer(fare.x, fare.z).toFixed(1)} m` : "İmleç   gökyüzünde"); } else if (!D.bilgi) bilgi.textContent = "";
    },
    kamera: cam,
  };
}
