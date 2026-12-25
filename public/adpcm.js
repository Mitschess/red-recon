// Suara 16 kHz dipadatkan jadi 4 bit per sampel (IMA ADPCM). Tiap paket membawa keadaan awalnya sendiri, jadi paket yang hilang tidak merusak sisanya.
const L = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const G = [-1, -1, -1, -1, 2, 4, 6, 8], jepit = (v, a, b) => v < a ? a : v > b ? b : v;
const maju = (s, k) => { const l = L[s.i]; let d = l >> 3; if (k & 4) d += l; if (k & 2) d += l >> 1; if (k & 1) d += l >> 2; s.p = jepit(k & 8 ? s.p - d : s.p + d, -32768, 32767); s.i = jepit(s.i + G[k & 7], 0, 88); return s.p; };
export const awal = () => ({ p: 0, i: 0 });
// pcm: Int16Array dengan jumlah genap. Hasil: 3 byte keadaan awal, lalu dua sampel per byte.
export function padatkan(pcm, s, depan = 0) {
  const o = new Uint8Array(depan + 3 + (pcm.length >> 1)); new DataView(o.buffer).setInt16(depan, s.p, true); o[depan + 2] = s.i;
  for (let n = 0; n < pcm.length; n++) {
    let d = pcm[n] - s.p, k = 0, l = L[s.i]; if (d < 0) { k = 8; d = -d; }
    if (d >= l) { k |= 4; d -= l; } l >>= 1; if (d >= l) { k |= 2; d -= l; } l >>= 1; if (d >= l) k |= 1;
    maju(s, k); o[depan + 3 + (n >> 1)] |= n & 1 ? k << 4 : k;
  }
  return o;
}
export function buka(b) {
  const s = { p: b[0] | b[1] << 8, i: Math.min(88, b[2]) }, o = new Float32Array((b.length - 3) * 2); if (s.p > 32767) s.p -= 65536;
  for (let n = 0; n < o.length; n++) o[n] = maju(s, n & 1 ? b[3 + (n >> 1)] >> 4 : b[3 + (n >> 1)] & 15) / 32768;
  return o;
}
