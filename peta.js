// Pembuat peta. Peta simetris terhadap putaran 90 derajat, jadi semua posisi awal sama adilnya.
export const TANAH = 0, JALAN = 1, BATU = 2, AIR = 3, HUTAN = 4, JEMBATAN = 5; // jembatan: tank lewat di atas, kapal lewat di bawah
export const TEMA = { gurun: 'Gurun', tropis: 'Hutan tropis', salju: 'Padang salju', stepa: 'Stepa' };
export const UKURAN = { kecil: [96, 'Kecil'], sedang: [128, 'Sedang'], besar: [160, 'Besar'] };
export const acak = b => () => { b |= 0; b = b + 0x6D2B79F5 | 0; let t = Math.imul(b ^ b >>> 15, 1 | b); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function derau(benih) {
  const h = (x, z) => { let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(benih, 1442695041) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const s = t => t * t * (3 - 2 * t);
  const satu = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = s(x - i), v = s(z - j); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  return (x, z) => (satu(x, z) + satu(x * 2.1 + 7, z * 2.1 + 3) * .5 + satu(x * 4.3 + 1, z * 4.3 + 9) * .25) / 1.75;
}
const RESEP = { gurun: { batu: .63, air: .0, hutan: .80 }, tropis: { batu: .67, air: .33, hutan: .575 }, salju: { batu: .635, air: .31, hutan: .62 }, stepa: { batu: .66, air: .30, hutan: .66 } };

// Bentuk medan. X dan Z dari -1 sampai 1 dengan pusat peta di 0, w derau -0,5 sampai 0,5, d jarak ke markas terdekat dalam petak.
// Tiap bentuk harus sama kalau diputar 90 derajat. Hasil undefined berarti ikut derau biasa.
const jari = Math.hypot, lengan = (X, Z, k, s) => { const q = jari(X, Z); return q > .16 && Math.abs(Math.sin(2 * (Math.atan2(Z, X) + (q - .9) * k))) > 1 - Math.min(.9, (s / q) ** 2 * 2); };
const BENTUK = {
  benua: {}, terbuka: { resep: { batu: 2, air: 0, hutan: .74 } }, gugus: { resep: { batu: .82, air: .42, hutan: .7 } },
  danau: { isi: (X, Z, w) => { const q = jari(X, Z); return q < .47 + w * .14 && q > .17 + w * .06 ? AIR : undefined; }, resep: { air: 0 } },
  selat: { isi: (X, Z, w) => Math.min(Math.abs(X), Math.abs(Z)) < .115 + w * .06 ? AIR : undefined },
  pusaran: { isi: (X, Z, w) => lengan(X, Z, 1.5, (jari(X, Z) > .7 ? .24 : .13) + w * .05) ? AIR : undefined, resep: { air: 0 } },
  cincin: { isi: (X, Z, w) => { const q = jari(X, Z); return Math.abs(q - .47) < .085 + w * .05 || q > .47 && Math.min(Math.abs(X), Math.abs(Z)) < .09 + w * .05 ? AIR : undefined; }, resep: { air: 0 } },
  ngarai: { isi: (X, Z, w) => lengan(X, Z, 1.9, .1 + w * .05) ? BATU : undefined, resep: { batu: .72, air: 0 } },
  benteng: { isi: (X, Z, w, d) => d > 16.5 + w * 3 && d < 20 + w * 3 ? BATU : undefined, resep: { batu: .7 } },
};
// Peta pilihan. maks: jumlah tempat awal.
export const PETA = {
  selat2: { nama: 'Selat Karang', maks: 2, tema: 'tropis', ukuran: 'kecil', benih: 41, bentuk: 'selat', laut: true, ket: 'Empat pulau dipisah selat. Jembatan jadi rebutan, dan kapal bisa menembak dari tengah.' },
  danau2: { nama: 'Danau Beku', maks: 2, tema: 'salju', ukuran: 'sedang', benih: 12, bentuk: 'danau', laut: false, ket: 'Danau besar di tengah dengan satu pulau kaya mineral.' },
  baja2: { nama: 'Padang Baja', maks: 2, tema: 'stepa', ukuran: 'kecil', benih: 7, bentuk: 'terbuka', laut: false, ket: 'Tanah lapang tanpa penghalang. Cocok untuk perang tank cepat.' },
  ngarai2: { nama: 'Ngarai Merah', maks: 2, tema: 'gurun', ukuran: 'kecil', benih: 23, bentuk: 'ngarai', laut: false, ket: 'Dinding batu melingkar. Jalan sempit mudah dijaga.' },
  penjuru4: { nama: 'Empat Penjuru', maks: 4, tema: 'stepa', ukuran: 'sedang', benih: 18, bentuk: 'selat', laut: true, ket: 'Tiap markas punya pulau sendiri yang terhubung jembatan.' },
  pusaran4: { nama: 'Pusaran Arus', maks: 4, tema: 'tropis', ukuran: 'sedang', benih: 55, bentuk: 'pusaran', laut: true, ket: 'Empat teluk melengkung masuk sampai dekat pusat peta.' },
  cincin4: { nama: 'Cincin Api', maks: 4, tema: 'tropis', ukuran: 'sedang', benih: 31, bentuk: 'cincin', laut: true, ket: 'Pulau pusat dikelilingi air. Siapa memegangnya, memegang mineral.' },
  benteng4: { nama: 'Benteng Gurun', maks: 4, tema: 'gurun', ukuran: 'sedang', benih: 9, bentuk: 'benteng', laut: false, ket: 'Tiap markas dilindungi tebing. Serangan lewat celah jalan atau udara.' },
  rempah4: { nama: 'Kepulauan Rempah', maks: 4, tema: 'tropis', ukuran: 'sedang', benih: 64, bentuk: 'gugus', laut: true, ket: 'Banyak pulau dan jembatan. Armada sangat menentukan.' },
  salju4: { nama: 'Lembah Salju', maks: 4, tema: 'salju', ukuran: 'sedang', benih: 27, bentuk: 'benteng', laut: true, ket: 'Lembah tertutup tebing dengan pantai di belakang markas.' },
  dunia8: { nama: 'Perang Dunia', maks: 8, tema: 'stepa', ukuran: 'besar', benih: 3, bentuk: 'benua', laut: true, ket: 'Satu benua besar dikelilingi laut untuk delapan negara.' },
  tengah8: { nama: 'Laut Tengah', maks: 8, tema: 'tropis', ukuran: 'besar', benih: 14, bentuk: 'danau', laut: false, ket: 'Delapan negara mengelilingi satu laut yang sama.' },
  raya8: { nama: 'Gurun Raya', maks: 8, tema: 'gurun', ukuran: 'besar', benih: 36, bentuk: 'terbuka', laut: false, ket: 'Gurun luas tanpa penghalang, hanya darat dan udara.' },
  kutub8: { nama: 'Kutub Utara', maks: 8, tema: 'salju', ukuran: 'besar', benih: 72, bentuk: 'benua', laut: true, ket: 'Gunung es, danau beku, dan laut di sekelilingnya.' },
};
// Peta yang sedang dipilih di lobi.
export const maksPeta = a => PETA[a.peta]?.maks || a.maks, rakitPeta = a => { const q = PETA[a.peta] || a; return buatPeta({ tema: q.tema, ukuran: q.ukuran, benih: q.benih, pemain: q.maks, laut: q.laut, bentuk: q.bentuk }); };

export function buatPeta({ tema = 'gurun', ukuran = 'sedang', benih = 1, pemain = 2, laut = true, bentuk = 'benua' }) {
  const bt = BENTUK[bentuk] || BENTUK.benua, isi = bt.isi, n = UKURAN[ukuran][0], N2 = n * n, r = { ...RESEP[tema], ...bt.resep }, jenis = new Uint8Array(N2), tinggi = new Uint8Array(N2), mineral = new Uint8Array(N2), rnd = acak(benih), f = derau(benih), f2 = derau(benih + 77);
  const putar = (x, z, k) => { for (; k--;) [x, z] = [n - 1 - z, x]; return [x, z]; }, simetri = (g, x, z, s) => { let a = 0; for (let k = 0; k < 4; k++) { const [p, q] = putar(x, z, k); a += g(p / s, q / s); } return a / 4; };
  const pantai = laut ? Math.round(n * .085) : 0, p = Math.round(n * (laut ? .19 : .15)), t = n >> 1, sudut = [], tepi = []; for (let k = 0; k < 4; k++) { sudut.push(putar(p, p, k)); tepi.push(putar(t, Math.round(n * (laut ? .185 : .11)), k)); }
  const mulai = pemain <= 2 ? [sudut[0], sudut[2]] : pemain <= 4 ? sudut : [...sudut, ...tepi].slice(0, 8), semua = pemain <= 4 ? sudut : [...sudut, ...tepi];
  // Rata-rata empat derau menumpuk di sekitar 0,5. Direntangkan supaya gunung dan lembahnya jelas.
  const rentang = v => Math.min(1, Math.max(0, (v - .5) * 2.1 + .5));
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    const i = z * n + x, a = rentang(simetri(f, x, z, 15)), b = rentang(simetri(f2, x, z, 11)), dekat = Math.min(...semua.map(s => Math.hypot(s[0] - x, s[1] - z))), aman = Math.min(1, Math.max(0, (dekat - 11) / 6)), pinggir = Math.min(x, z, n - 1 - x, n - 1 - z);
    const g = .5 + (a - .5) * aman; let j = TANAH, h = 60 + (g - .5) * 26;
    if (g > r.batu) { j = BATU; h = 78 + (g - r.batu) * 420; } else if (r.air && g < r.air) { j = AIR; h = 34 - (r.air - g) * 60; } else if (b * aman > r.hutan) j = HUTAN;
    if (isi && dekat > 10) { const v = isi((x * 2 - n + 1) / n, (z * 2 - n + 1) / n, b - .5, dekat); if (v === AIR) { j = AIR; h = 36; } else if (v === BATU) { j = BATU; h = 88 + b * 40; } }
    const tepiLaut = pantai && pinggir < pantai * (.72 + b * .55); if (tepiLaut) { j = AIR; h = 36 - Math.min(8, (pantai * (.72 + b * .55) - pinggir) * 1.6); }
    else if (pinggir < 2) { j = BATU; h = 96 + rnd() * 30; }
    jenis[i] = j; tinggi[i] = Math.max(4, Math.min(250, h));
  }
  // Jalan: rute termurah dari tiap markas ke tengah dan ke tetangganya. Menembus batu dan air (jadi jembatan), jadi semua markas pasti terhubung.
  const biaya = [1, .55, 9, 11, 2.2], rute = (A, B) => {
    const d = new Float64Array(N2).fill(1e9), dari = new Int32Array(N2).fill(-1), buka = [[0, A[1] * n + A[0]]], akhir = B[1] * n + B[0]; d[buka[0][1]] = 0;
    const naik = i => { while (i) { const q = i - 1 >> 1; if (buka[q][0] <= buka[i][0]) break; [buka[q], buka[i]] = [buka[i], buka[q]]; i = q; } }, turun = () => { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= buka.length) break; if (k + 1 < buka.length && buka[k + 1][0] < buka[k][0]) k++; if (buka[i][0] <= buka[k][0]) break; [buka[i], buka[k]] = [buka[k], buka[i]]; i = k; } };
    while (buka.length) { const [c, i] = buka[0], u = buka.pop(); if (buka.length) { buka[0] = u; turun(); } if (i === akhir) break; if (c > d[i]) continue; const x = i % n, z = i / n | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + a, Z = z + b; if (X < 3 || Z < 3 || X >= n - 3 || Z >= n - 3) continue; const k = Z * n + X, e = c + biaya[jenis[k]] * (a && b ? 1.414 : 1) * (1 + f2(X / 6, Z / 6) * .8); if (e < d[k]) { d[k] = e; dari[k] = i; buka.push([e, k]); naik(buka.length - 1); } } }
    const j = []; for (let i = akhir; i >= 0; i = dari[i]) j.push([i % n, i / n | 0]); return j;
  };
  const ukir = jalur => { for (const [x, z] of jalur) for (let k = 0; k < 4; k++) { const [a, b] = putar(x, z, k); for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) { const X = a + w, Z = b + q; if (X < 2 || Z < 2 || X >= n - 2 || Z >= n - 2) continue; const i = Z * n + X; if (jenis[i] === AIR || jenis[i] === JEMBATAN) jenis[i] = JEMBATAN; else if (jenis[i] !== TANAH || !(w || q)) { jenis[i] = JALAN; tinggi[i] = 62; } } } };
  const pusat = [t, t]; ukir(rute(sudut[0], pusat)); ukir(rute(sudut[0], sudut[1])); if (semua.length > 4) ukir(rute(tepi[0], pusat));
  // Mineral: dua ladang per markas dan beberapa ladang rebutan di tengah.
  const ladang = (cx, cz, R, isi, dasar) => { for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) for (let k = 0; k < 4; k++) { const X = Math.round(cx + x), Z = Math.round(cz + z), v = Math.hypot(x, z) + f2(X / 2, Z / 2) * 2 - 1; if (v > R) continue; const [a, b] = putar(X, Z, k), i = b * n + a; if (a < 3 || b < 3 || a >= n - 3 || b >= n - 3 || jenis[i] === JALAN || jenis[i] === JEMBATAN || jenis[i] === AIR && !dasar) continue; jenis[i] = TANAH; tinggi[i] = 60; mineral[i] = Math.max(mineral[i], Math.round(isi * (1.15 - v / R * .5))); } };
  const arah = (s, sudut2, jarak) => { const a = Math.atan2(t - s[1], t - s[0]) + sudut2; return [s[0] + Math.cos(a) * jarak, s[1] + Math.sin(a) * jarak]; };
  for (const s of semua.length > 4 ? [sudut[0], tepi[0]] : [sudut[0]]) { const [a, b] = arah(s, .62, 12.5), [c, d] = arah(s, -.75, 15); ladang(a, b, 4, 16, 1); ladang(c, d, 3, 14, 1); }
  // Ladang tengah digeser ke darat terdekat kalau tempatnya kena air.
  const kering = (a, b) => { for (let R = 0; R < n * .2; R += 1.5) for (let q = 0; q < 12; q++) { const X = Math.round(a + Math.cos(q * .5236) * R), Z = Math.round(b + Math.sin(q * .5236) * R); let ok = X > 6 && Z > 6 && X < n - 6 && Z < n - 6; for (let i = -3; ok && i <= 3; i += 3) for (let j = -3; j <= 3; j += 3) if (jenis[(Z + i) * n + X + j] === AIR) ok = false; if (ok) return [X, Z]; } return [a, b]; };
  ladang(...kering(...arah(sudut[0], .12, n * .33)), 4, 20); if (n > 110) ladang(...kering(...putar(t, Math.round(n * .3), 0)), 3.5, 18); if (bentuk === 'danau' || bentuk === 'cincin') ladang(t + n * .045, t + n * .045, 3, 22);
  // Ladang minyak netral, bebas dari jalan dan mineral.
  const minyak = [], coba = (x, z) => { for (let R = 0; R < 9; R++) for (let q = 0; q < 14; q++) { const a = rnd() * 6.283, X = Math.round(x + Math.cos(a) * R), Z = Math.round(z + Math.sin(a) * R); let ok = X > 4 && Z > 4 && X < n - 6 && Z < n - 6; for (let i = -1; ok && i < 3; i++) for (let j = -1; j < 3; j++) { const c = (Z + i) * n + X + j; if (jenis[c] === JALAN || jenis[c] === JEMBATAN || laut && jenis[c] === AIR || mineral[c]) ok = false; } if (!ok) continue; for (let k = 0; k < 4; k++) { let [a, b] = putar(X, Z, k), [c, d] = putar(X + 1, Z + 1, k); a = Math.min(a, c); b = Math.min(b, d); for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) { jenis[(b + i) * n + a + j] = TANAH; tinggi[(b + i) * n + a + j] = 60; } minyak.push([a, b]); } return; } };
  coba(...arah(sudut[0], -.15, n * .24)); if (n > 110) coba(...arah(sudut[0], .5, n * .36));
  // Kantong tertutup diratakan dengan sekitarnya: petak yang tidak bisa dicapai dari markas ditutup batu.
  const sampai = new Uint8Array(N2), antre = [mulai[0][1] * n + mulai[0][0]]; sampai[antre[0]] = 1; while (antre.length) { const i = antre.pop(); for (const k of [i + 1, i - 1, i + n, i - n]) if (!sampai[k] && (jenis[k] <= JALAN || jenis[k] === JEMBATAN)) { sampai[k] = 1; antre.push(k); } }
  for (let i = 0; i < N2; i++) if (jenis[i] <= JALAN && !sampai[i]) { jenis[i] = tema === 'gurun' ? BATU : HUTAN; mineral[i] = 0; }
  // Tinggi dihaluskan supaya lereng mulus. Petak yang bisa dilewati tetap landai.
  for (let ulang = 0; ulang < 2; ulang++) { const s = tinggi.slice(); for (let z = 1; z < n - 1; z++) for (let x = 1; x < n - 1; x++) { const i = z * n + x; let a = 0; for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) a += s[i + q * n + w]; if (jenis[i] !== BATU || ulang === 0) tinggi[i] = jenis[i] <= JALAN || jenis[i] === HUTAN ? Math.max(54, Math.min(66, a / 9)) : a / 9; } }
  // Laut utama: genangan terbesar. Hanya itu yang bisa dilayari, dan kapal tidak merapat sampai menyentuh pantai.
  const air = i => jenis[i] === AIR || jenis[i] === JEMBATAN, laut1 = new Uint8Array(N2), lihat = new Uint8Array(N2); let utama = [];
  for (let s = 0; s < N2; s++) if (air(s) && !lihat[s]) { const g = [s]; lihat[s] = 1; for (let q = 0; q < g.length; q++) { const i = g[q], x = i % n; for (const k of [x ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) if (k >= 0 && k < N2 && !lihat[k] && air(k)) { lihat[k] = 1; g.push(k); } } if (g.length > utama.length) utama = g; }
  if (utama.length > n * 5) for (const i of utama) { const x = i % n, z = i / n | 0; if (x > 0 && z > 0 && x < n - 1 && z < n - 1 && air(i - 1) && air(i + 1) && air(i - n) && air(i + n)) laut1[i] = 1; }
  return { n, tema, laut: laut1, jenis, tinggi, mineral, mulai, minyak, sampai: mulai.every(s => sampai[s[1] * n + s[0]]) };
}
