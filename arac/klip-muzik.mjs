// Klibin özgün müziği ve deniz sesi: kodla üretilir, dışarıdan ses alınmaz. -> .indir/klip/ses/{muzik,deniz,motor}.wav
import fs from "fs"; const R = 48000, SN = 21.2, N = Math.round(SN * R), D = "E:/askergame/samsuncity/.indir/klip/ses/";
let t0 = 9; const ras = () => ((t0 = (t0 * 16807) % 2147483647) / 2147483647) * 2 - 1;
const yaz = (ad, L, S) => { const b = Buffer.alloc(44 + L.length * 4); b.write("RIFF", 0); b.writeUInt32LE(36 + L.length * 4, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(R, 24); b.writeUInt32LE(R * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(L.length * 4, 40); let m = 0; for (let i = 0; i < L.length; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(S[i])); for (let i = 0; i < L.length; i++) { b.writeInt16LE((Math.tanh((L[i] / m) * 1.3) * 30000) | 0, 44 + i * 4); b.writeInt16LE((Math.tanh((S[i] / m) * 1.3) * 30000) | 0, 46 + i * 4); } fs.writeFileSync(D + ad + ".wav", b); };
const L = new Float32Array(N), S = new Float32Array(N), ekle = (t, sn, f, pan = 0) => { const a = Math.round(t * R), n = Math.round(sn * R); for (let i = 0; i < n && a + i < N; i++) if (a + i >= 0) { const v = f(i / R, i); L[a + i] += v * (1 - Math.max(0, pan)); S[a + i] += v * (1 + Math.min(0, pan)); } };
const hz = (n) => 440 * 2 ** ((n - 69) / 12), V = 0.5, DUS = 3.2, SON = 15.9; // vuruş, ritmin girdiği an, kapanış sahnesi
const davul = (t, g = 1) => ekle(t, 0.35, (x) => Math.sin(6.2832 * (48 * x + 9 * (1 - Math.exp(-x * 26)))) * Math.exp(-x * 9) * g * 0.95), cubuk = (t, g) => { let y = 0; ekle(t, 0.07, (x) => { const r = ras(), v = r - y; y = r; return v * Math.exp(-x * 75) * g; }, 0.25); }, el = (t, g) => { let y = 0; ekle(t, 0.22, (x) => { y += (ras() - y) * 0.5; return y * (Math.exp(-x * 22) + 0.5 * Math.exp(-Math.abs(x - 0.012) * 300)) * g; }, -0.1); };
// Çekilmiş tel (Karplus-Strong): bağlama tınısına yakın
const tel = (t, n, g, sn = 0.7, pan = 0) => { const P = Math.round(R / hz(n)), b = Float32Array.from({ length: P }, ras); for (let k = 0; k < 2; k++) for (let i = 0; i < P; i++) b[i] = (b[i] + b[(i + 1) % P]) / 2; let i = 0; ekle(t, sn, () => { const j = i % P, v = b[j]; b[j] = (b[j] + b[(j + 1) % P]) * 0.4985; i++; return v * g * Math.min(1, (sn * R - i) / 900); }, pan); };
const bas = (t, n, sn, g) => { let y = 0, f = 0; ekle(t, sn, (x) => { f = (f + hz(n) / R) % 1; y += (f * 2 - 1 - y) * 0.06; return y * g * Math.min(1, x * 200) * Math.min(1, (sn - x) * 40); }); };
const yay = (t, l, sn, g) => l.forEach((n, k) => { const F = [0, 0, 0]; let y = 0; ekle(t, sn, (x) => { let v = 0; for (let q = 0; q < 3; q++) { F[q] = (F[q] + (hz(n) * (1 + (q - 1) * 0.004)) / R) % 1; v += F[q] * 2 - 1; } y += (v - y) * (0.03 + 0.05 * (x / sn)); return y * g * Math.min(1, x / 0.35) * Math.min(1, (sn - x) / 0.4); }, (k - 1) * 0.4); });
// Re minör: Dm Bb C Dm | Dm Gm A Dm
const AK = [[50, 57, 62, 65], [46, 53, 58, 65], [48, 55, 60, 64], [50, 57, 62, 65], [43, 55, 58, 62], [45, 57, 61, 64]], SIRA = [0, 1, 2, 3, 4, 5];
yay(0, [50, 57, 62], 3.3, 0.07); for (let i = 0; i < 12; i++) cubuk(1.2 + i * (2 / 12), 0.05 + i * 0.018); ekle(1.7, 1.5, (x) => ras() * 0.22 * (x / 1.5) ** 3); [62, 65, 69, 74].forEach((n, i) => tel(0.1 + i * 0.25, n, 0.4, 1.4, 0.2)); davul(0.05, 0.8);
for (let b = 0; DUS + b * V < SN; b++) {
  const t = DUS + b * V, A = AK[SIRA[(b >> 2) % 6]], son = t >= SON - 0.05 && t < SON + 1.4, bitis = t > 20.1; if (bitis) break;
  davul(t, son ? 0.5 : 0.9); if (b % 4 === 3) davul(t + V * 0.5, 0.6); if (b % 2) el(t, 0.5); for (let k = 0; k < 4; k++) cubuk(t + (k * V) / 4, k === 2 ? 0.28 : 0.13);
  bas(t, A[0] - 12, V * 0.45, 0.55); bas(t + V / 2, A[0] - 12 + (b % 4 === 2 ? 7 : 0), V * 0.42, 0.5);
  if (b % 4 === 0) yay(t, A.slice(1), Math.min(4 * V, 20.6 - t), 0.06);
  const E = [[62, 65, 64, 62], [60, 62, 65, 69], [67, 65, 64, 65], [69, 67, 65, 64]][b % 4]; E.forEach((n, k) => tel(t + (k * V) / 4, n + (A[0] === 46 || A[0] === 43 ? 0 : 0) + (b % 16 > 11 ? 12 : 0), k ? 0.2 : 0.34, 0.45, k % 2 ? 0.35 : -0.35));
}
for (const t of [DUS, 9.9, SON]) { let y = 0; ekle(t, 1.6, (x) => { const r = ras(), v = r - y * 0.6; y = r; return v * Math.exp(-x * 3) * 0.22; }); davul(t, 1); } // zil
[50, 62, 69, 74].forEach((n) => tel(20.15, n, 0.4, 1)); davul(20.15, 1); yaz("muzik", L, S);
{ const a = new Float32Array(N), b = new Float32Array(N); let y = 0, z = 0; for (let i = 0; i < N; i++) { const x = i / R, d = 0.45 + 0.55 * Math.sin(x * 1.5 - 1) ** 2; y += (ras() - y) * 0.09; z += (ras() - z) * 0.07; a[i] = y * d; b[i] = z * (0.45 + 0.55 * Math.sin(x * 1.5 - 0.6) ** 2); } yaz("deniz", a, b); }
{ const M = Math.round(3.6 * R), a = new Float32Array(M); let f = 0, y = 0; for (let i = 0; i < M; i++) { const x = i / R, dv = x < 1.5 ? 38 + x * 34 : 52 + (x - 1.5) * 26; f = (f + dv / R) % 1; const s = (f * 2 - 1) + 0.6 * Math.sin(12.566 * f) + 0.3 * ras(); y += (s - y) * 0.05; a[i] = y * Math.min(1, x * 6) * Math.min(1, (3.6 - x) * 5); } yaz("motor", a, a); }
console.log("müzik hazır");
