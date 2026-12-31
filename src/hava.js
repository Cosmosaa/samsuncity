// Hava: gökyüzü fotoğrafı, güneş, gölge, sis ve ortam ışığı. Ayarı ilce/varsayilan.json "hava" bölümünden gelir; yeni gökyüzü: node arac/gok.mjs
import * as THREE from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { SIKISTIR } from "./goruntu.js";

const YARI = 165, UZAK = 330; // gölge kutusunun yarı genişliği ve ışığın uzaklığı, m
export function havaKur(scene, renderer, A) {
  const yuk = THREE.MathUtils.degToRad(A.gunesYukseklik), yat = new THREE.Vector2(...A.gunesYon).normalize(), gunYon = new THREE.Vector3(yat.x * Math.cos(yuk), Math.sin(yuk), yat.y * Math.cos(yuk));
  renderer.toneMappingExposure = A.poz;
  const SIS = new THREE.Color("#b4c3d4"); scene.fog = new THREE.Fog(SIS, ...A.sis);
  const u = { gunes: { value: gunYon }, sis: { value: SIS }, foto: { value: null }, don: { value: 0 }, var_: { value: 0 } };
  const gok = new THREE.Mesh(new THREE.SphereGeometry(15000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: "varying vec3 y; void main(){ y = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 y; uniform vec3 gunes, sis; uniform sampler2D foto; uniform float don, var_;
      void main(){ vec3 d = normalize(y); vec3 c = mix(sis, vec3(.13,.29,.53), pow(smoothstep(0., .62, max(d.y, 0.)), .62));
        if (var_ > .5) { vec2 q = vec2(fract(atan(d.z, d.x) * .15915494 + .5 + don), 1. - acos(clamp(d.y, 0., 1.)) * .63661977); // yalnız üst yarıküre
          vec3 f = textureLod(foto, q, 0.).rgb; f = f / max(1. - f, vec3(.05)); c = mix(sis, f, smoothstep(-.004, .045, d.y)); }
        float g = max(dot(d, gunes), 0.); c += vec3(1., .86, .62) * (pow(g, 1400.) * 5. + pow(g, 24.) * .16);
        gl_FragColor = vec4(c, 1.);${SIKISTIR}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  gok.frustumCulled = false; gok.renderOrder = 4; scene.add(gok);

  const gunes = new THREE.DirectionalLight(A.gunesRenk, A.gunesGuc); gunes.castShadow = true; gunes.shadow.mapSize.set(4096, 4096);
  Object.assign(gunes.shadow.camera, { left: -YARI, right: YARI, top: YARI, bottom: -YARI, near: 10, far: 760 });
  gunes.shadow.bias = -0.00012; gunes.shadow.normalBias = 0.05; // 8 cm: gölge nesnenin dibinden başlar
  scene.add(gunes, gunes.target, new THREE.HemisphereLight(A.gokRenk, A.yerRenk, A.yerGuc));

  const yol = `/varlik/gok_${A.gok}`;
  fetch(yol + ".json").then((r) => r.json()).then((j) => {
    SIS.setRGB(...j.ufuk).multiplyScalar(A.sisParlak ?? 1);
    // Fotoğraftaki güneş, oyundaki güneşin yönüne döndürülür
    const don = j.gunesU - (Math.atan2(gunYon.z, gunYon.x) / (2 * Math.PI) + 0.5);
    new THREE.TextureLoader().load(yol + ".webp", (t) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; u.foto.value = t; u.don.value = don; u.var_.value = 1; });
    new HDRLoader().load(yol + ".hdr", (t) => { t.mapping = THREE.EquirectangularReflectionMapping; const p = new THREE.PMREMGenerator(renderer); scene.environmentRotation.y = 2 * Math.PI * don; scene.environment = p.fromEquirectangular(t).texture; scene.environmentIntensity = A.ortam; p.dispose(); t.dispose(); });
  });

  // Gölge kutusu bakılan yöne kaydırılır (uzaktaki yapılar da gölge düşürür) ve ışığın kendi eksenlerinde dokuya oturtulur ki titremesin
  const sag = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), gunYon).normalize(), ust = new THREE.Vector3().crossVectors(gunYon, sag), bak = new THREE.Vector3(), m = new THREE.Vector3(), Q = (2 * YARI) / 4096;
  return { gok, gunes, gunYon, guncelle(kam, x, y, z, kus) {
    gok.visible = !kus; scene.fog.near = kus ? 5000 : A.sis[0]; gok.position.copy(kam.position);
    kam.getWorldDirection(bak); const L = Math.hypot(bak.x, bak.z) || 1, k = kus ? 0 : YARI * 0.55; m.set(x + (bak.x / L) * k, y, z + (bak.z / L) * k);
    const a = m.dot(sag), b = m.dot(ust); m.addScaledVector(sag, Math.round(a / Q) * Q - a).addScaledVector(ust, Math.round(b / Q) * Q - b);
    gunes.target.position.copy(m); gunes.position.copy(m).addScaledVector(gunYon, UZAK);
  } };
}
