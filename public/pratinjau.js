// Gambar kecil peta untuk layar Skirmish dan pilih peta: seperti radar, dengan nomor tempat awal.
import { rakitPeta, PETA } from '/peta.js'; import { RUPA } from './medan.js'; import { WARNA } from './data.js';
const simpan = new Map(), hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
export const kunciPeta = a => a.peta === 'buatan' ? 'b-' + a.buatan?.id : PETA[a.peta] ? a.peta : ['acak', a.tema, a.ukuran, a.maks, a.benih, a.laut].join();
// Warna tiap jenis medan 0-5 di peta kecil.
export const warnaMedan = tema => { const R = RUPA[tema]; return [hex(R.r[0]), hex(R.j), hex(R.b[0]), hex(R.a[0]), hex(R.r[1]).map(v => v * .72), [176, 176, 170]]; };
function dasar(a) {
  const k = kunciPeta(a); let q = simpan.get(k); if (q) return q; const p = rakitPeta(a), n = p.n, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), w = warnaMedan(p.tema);
  for (let i = 0; i < n * n; i++) { const j = p.jenis[i], s = j === 2 ? .62 + Math.min(.55, (p.tinggi[i] - 60) * .006) : j === 3 ? .75 : .92 + ((i * 7919) % 13) / 110, v = p.mineral[i] ? [255, 150, 56] : w[j]; for (let b = 0; b < 3; b++) im.data[i * 4 + b] = v[b] * (p.mineral[i] ? 1 : s); im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); x.fillStyle = '#efe6c8'; for (const [X, Z] of p.minyak) x.fillRect(X, Z, 2, 2); x.fillStyle = '#b9c4c9'; for (const [t, X, Z] of p.sipil || []) x.fillRect(X, Z, t === 'ruko' || t === 'stasiun' ? 2 : 3, t === 'ruko' || t === 'stasiun' ? 2 : 3); if (simpan.size > 40) simpan.clear(); simpan.set(k, q = { c, n, mulai: p.mulai, laut: p.laut.some(v => v) }); return q;
}
export const adaLaut = a => dasar(a).laut;
// pemain: daftar { tempat, warna }. Mengembalikan posisi tiap tempat awal di kanvas supaya bisa diklik.
export function pratinjau(cv, a, pemain = []) {
  const q = dasar(a), D = cv.width / 2, K = D * 2 / (q.n * Math.SQRT2), x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, D * 2, D * 2); x.translate(D, D); x.scale(K, K); x.rotate(Math.PI / 4); x.translate(-q.n / 2, -q.n / 2); x.drawImage(q.c, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${D * (q.mulai.length > 8 ? .075 : .1)}px Bahnschrift, sans-serif`;
  return q.mulai.filter((_, i) => !a.misi || !i).map(([X, Z], i) => { const u = X + .5 - q.n / 2, v = Z + .5 - q.n / 2, px = D + (u - v) / Math.SQRT2 * K, py = D + (u + v) / Math.SQRT2 * K, o = pemain.find(p => p.tempat === i); x.beginPath(); x.arc(px, py, D * (q.mulai.length > 8 ? .058 : .078), 0, 7); x.fillStyle = o ? WARNA[o.warna][1] : 'rgba(10,13,14,.82)'; x.fill(); x.lineWidth = D * .014; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.fillText(i + 1, px, py + 1); return [px / (D * 2), py / (D * 2)]; });
}
