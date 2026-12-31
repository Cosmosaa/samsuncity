// Ağaç kurucusunun ortak parçaları
import * as THREE from "three";
export const wind = { value: 0 };
export const rng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
const loader = new THREE.TextureLoader();
export function doku(ad, renk = true) {
  const t = loader.load(`/varlik/${ad}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (renk) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
let bark;
export function material(name, repeat, extra) {
  bark ||= [doku(name + "_renk"), doku(name + "_normal", false)];
  return new THREE.MeshStandardMaterial({ map: bark[0], normalMap: bark[1], roughness: 0.95, ...extra });
}
