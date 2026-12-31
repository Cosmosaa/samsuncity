// Son görüntü: sahne önce yüksek duyarlıklı (HDR) hedefe çizilir, sonra köşe ve temas gölgesi eklenip ekrana renk eşlemesiyle basılır
import * as THREE from "three";

// Kenar yumuşatma parlaklığı sıkıştırılmış renkte yapılır (c / (1 + en parlak kanal)), son geçişte geri açılır.
// Yoksa güneş alan incecik kenarların tek örneği ortalamayı ezer, araç ve balkon kenarında beyaz noktalar çıkar
export const SIKISTIR = " gl_FragColor.rgb = max(gl_FragColor.rgb, vec3(0.)); gl_FragColor.rgb /= 1. + max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));\n";
THREE.ShaderChunk.dithering_fragment += "\n" + SIKISTIR;

export function goruntuKur(renderer, A = {}) {
  const boy = renderer.getDrawingBufferSize(new THREE.Vector2());
  const derin = new THREE.DepthTexture(boy.x, boy.y, THREE.FloatType);
  const ana = new THREE.WebGLRenderTarget(boy.x, boy.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: derin });
  const ao = new THREE.WebGLRenderTarget(boy.x, boy.y, { type: THREE.UnsignedByteType, depthBuffer: false });
  const u = { tRenk: { value: ana.texture }, tDerin: { value: derin }, tAo: { value: ao.texture }, uTers: { value: new THREE.Matrix4() }, uIz: { value: new THREE.Matrix4() }, uBoy: { value: new THREE.Vector2() }, uYakin: { value: 0.4 }, uUzak: { value: 16000 }, uDoy: { value: A.doygunluk ?? 1 } };
  const vs = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
  const ortak = `varying vec2 vUv; uniform sampler2D tDerin; uniform mat4 uTers, uIz; uniform vec2 uBoy; uniform float uYakin, uUzak;
    float uzak(float d) { return uYakin * uUzak / (uUzak - d * (uUzak - uYakin)); }`;
  const mAo = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: ortak + `
    vec3 yer(vec2 v) { vec4 p = uTers * vec4(vec3(v, textureLod(tDerin, v, 0.).r) * 2. - 1., 1.); return p.xyz / p.w; }
    void main() {
      float d = textureLod(tDerin, vUv, 0.).r; if (d >= 1.) { gl_FragColor = vec4(1.); return; }
      vec3 P = yer(vUv); float z = -P.z; if (z > 260.) { gl_FragColor = vec4(1.); return; }
      // Yüzey yönü derinlikten: her eksende daha yakın komşu seçilir ki kenarlarda bozulmasın
      vec2 e = 1. / uBoy; vec3 a = yer(vUv + vec2(e.x, 0.)) - P, b = P - yer(vUv - vec2(e.x, 0.)), c = yer(vUv + vec2(0., e.y)) - P, f = P - yer(vUv - vec2(0., e.y));
      vec3 N = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(f.z) ? c : f));
      float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) , top = 0.;
      // İki ölçek: 0,5 m temas gölgesi, 2,6 m balkon altı ve bina dibi
      for (int k = 0; k < 2; k++) { float R = k == 0 ? .5 : 2.6, s = min(R * uIz[1][1] * .5 / z, .22), t = 0.; if (s * uBoy.y < 2.) continue;
        for (int i = 0; i < 12; i++) { float q = (float(i) + g) / 12., w = 6.2831853 * (float(i) * .618034 + g); vec2 o = vec2(cos(w) * uBoy.y / uBoy.x, sin(w)) * s * sqrt(q); vec3 v = yer(vUv + o) - P; float L2 = dot(v, v); t += max(dot(v, N) - .012 * z * .12 - .01, 0.) / sqrt(L2 + 1e-5) * max(0., 1. - L2 / (R * R)); }
        top += t / 12. * (k == 0 ? 1.7 : 2.1); }
      gl_FragColor = vec4(vec3(mix(clamp(1. - top, .18, 1.), 1., smoothstep(120., 260., z))), 1.);
    }` });
  const mSon = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: ortak + `
    uniform sampler2D tRenk, tAo; uniform float uDoy;
    void main() {
      vec2 e = 1. / uBoy; float z = uzak(textureLod(tDerin, vUv, 0.).r), t = 0., w = 0.;
      for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { vec2 v = vUv + vec2(float(i), float(j)) * e; float k = max(.001, 1. - abs(uzak(textureLod(tDerin, v, 0.).r) - z) / (.02 * z + .12)); t += texture2D(tAo, v).r * k; w += k; }
      vec3 c = texture2D(tRenk, vUv).rgb; c /= max(.004, 1. - max(c.r, max(c.g, c.b))); float a = t / w, isik = dot(c, vec3(.3, .55, .15));
      c *= mix(vec3(a), vec3(1.), .35 * smoothstep(.3, 1.4, isik)) * mix(vec3(1.), vec3(1.03, 1., .96), 1. - a); // güneş alan yüzde gölge hafifler
      c = max(mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, uDoy), 0.);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const sah = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), kare = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mAo); kare.frustumCulled = false; sah.add(kare);
  const y = new THREE.Vector2();
  return {
    hedef: ana,
    ciz(scene, camera) {
      renderer.getDrawingBufferSize(y); if (y.x !== ana.width || y.y !== ana.height) { ana.setSize(y.x, y.y); ao.setSize(y.x, y.y); }
      u.uBoy.value.copy(y); u.uTers.value.copy(camera.projectionMatrixInverse); u.uIz.value.copy(camera.projectionMatrix); u.uYakin.value = camera.near; u.uUzak.value = camera.far;
      renderer.setRenderTarget(ana); renderer.render(scene, camera);
      const oto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      kare.material = mAo; renderer.setRenderTarget(ao); renderer.render(sah, kam);
      kare.material = mSon; renderer.setRenderTarget(null); renderer.render(sah, kam); renderer.shadowMap.autoUpdate = oto;
    },
  };
}
