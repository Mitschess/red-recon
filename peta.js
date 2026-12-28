// Pembuat peta. Peta simetris terhadap putaran 90 derajat, jadi semua posisi awal sama adilnya.
export const TANAH = 0, JALAN = 1, BATU = 2, AIR = 3, HUTAN = 4, JEMBATAN = 5; // jembatan: tank lewat di atas, kapal lewat di bawah
export const TEMA = { gurun: 'Desert', tropis: 'Jungle', salju: 'Snowfield', stepa: 'Steppe' };
export const UKURAN = { kecil: [96, 'Small'], sedang: [128, 'Medium'], besar: [160, 'Large'], raksasa: [200, 'Huge'], kolosal: [240, 'Colossal'] }, MAKS_PETA = [2, 4, 8, 12, 14];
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
  samudra: { isi: (X, Z, w, d) => d > 16 + w * 9 && jari(X, Z) > .17 + w * .12 ? AIR : undefined, resep: { air: 0 } },
  benteng: { isi: (X, Z, w, d) => d > 16.5 + w * 3 && d < 20 + w * 3 ? BATU : undefined, resep: { batu: .7 } },
};
// Peta pilihan. maks: jumlah tempat awal.
export const PETA = {
  selat2: { nama: 'Coral Strait', maks: 2, tema: 'tropis', ukuran: 'kecil', benih: 41, bentuk: 'selat', laut: true, ket: 'Four islands split by a strait. The bridges are contested, and ships can fire from the middle.' },
  armada2: { nama: 'Twin Fleets', maks: 2, tema: 'tropis', ukuran: 'sedang', benih: 29, bentuk: 'samudra', laut: true, ket: 'Two small islands in a wide open sea, with oil platforms in between. Whoever rules the water wins.' },
  danau2: { nama: 'Frozen Lake', maks: 2, tema: 'salju', ukuran: 'sedang', benih: 12, bentuk: 'danau', laut: false, ket: 'A big lake in the middle with one ore-rich island.' },
  baja2: { nama: 'Steel Plains', maks: 2, tema: 'stepa', ukuran: 'kecil', benih: 7, bentuk: 'terbuka', laut: false, ket: 'Open ground with nothing in the way. Made for fast tank battles.' },
  ngarai2: { nama: 'Red Canyon', maks: 2, tema: 'gurun', ukuran: 'kecil', benih: 23, bentuk: 'ngarai', laut: false, ket: 'Curved rock walls. Narrow roads that are easy to hold.' },
  penjuru4: { nama: 'Four Corners', maks: 4, tema: 'stepa', ukuran: 'sedang', benih: 18, bentuk: 'selat', laut: true, ket: 'Every base has its own island, linked by bridges.' },
  pusaran4: { nama: 'Maelstrom', maks: 4, tema: 'tropis', ukuran: 'sedang', benih: 55, bentuk: 'pusaran', laut: true, ket: 'Four curved bays reach almost to the center of the map.' },
  cincin4: { nama: 'Ring of Fire', maks: 4, tema: 'tropis', ukuran: 'sedang', benih: 31, bentuk: 'cincin', laut: true, ket: 'A central island surrounded by water. Whoever holds it holds the ore.' },
  benteng4: { nama: 'Desert Fortress', maks: 4, tema: 'gurun', ukuran: 'sedang', benih: 9, bentuk: 'benteng', laut: false, ket: 'Cliffs protect every base. Attack through the road gaps or by air.' },
  rempah4: { nama: 'Spice Islands', maks: 4, tema: 'tropis', ukuran: 'sedang', benih: 64, bentuk: 'gugus', laut: true, ket: 'Many islands and bridges. Fleets decide the battle.' },
  samudra4: { nama: 'Blue Horizon', maks: 4, tema: 'stepa', ukuran: 'besar', benih: 52, bentuk: 'samudra', laut: true, ket: 'Four island bases far apart. Long bridges for tanks, and an ocean full of oil for the fleets.' },
  salju4: { nama: 'Snow Valley', maks: 4, tema: 'salju', ukuran: 'sedang', benih: 27, bentuk: 'benteng', laut: true, ket: 'A valley closed in by cliffs, with a coast behind every base.' },
  dunia8: { nama: 'World War', maks: 8, tema: 'stepa', ukuran: 'besar', benih: 3, bentuk: 'benua', laut: true, ket: 'One large continent surrounded by sea, for eight nations.' },
  tengah8: { nama: 'Middle Sea', maks: 8, tema: 'tropis', ukuran: 'besar', benih: 14, bentuk: 'danau', laut: false, ket: 'Eight nations around the same sea.' },
  raya8: { nama: 'Great Desert', maks: 8, tema: 'gurun', ukuran: 'besar', benih: 36, bentuk: 'terbuka', laut: false, ket: 'A wide desert with nothing in the way. Land and air only.' },
  es8: { nama: 'Iceberg Alley', maks: 8, tema: 'salju', ukuran: 'raksasa', benih: 17, bentuk: 'samudra', laut: true, ket: 'Eight frozen islands in a cold ocean. Bring battleships, and watch out for mines.' },
  kutub8: { nama: 'North Pole', maks: 8, tema: 'salju', ukuran: 'besar', benih: 72, bentuk: 'benua', laut: true, ket: 'Ice mountains, frozen lakes, and sea all around.' },
  arktik12: { nama: 'Arctic Circle', maks: 12, tema: 'salju', ukuran: 'raksasa', benih: 5, bentuk: 'cincin', laut: true, ket: 'Twelve bases around a frozen ring of water. The central island is rich and exposed.' },
  sutra12: { nama: 'Silk Road', maks: 12, tema: 'gurun', ukuran: 'raksasa', benih: 88, bentuk: 'terbuka', laut: false, ket: 'Twelve nations on one endless desert. Cities and oil along the roads.' },
  dunia14: { nama: 'Total War', maks: 14, tema: 'stepa', ukuran: 'kolosal', benih: 21, bentuk: 'benua', laut: true, ket: 'The largest continent. Fourteen nations, a sea on every side.' },
  samudra14: { nama: 'Shattered Ocean', maks: 14, tema: 'tropis', ukuran: 'kolosal', benih: 47, bentuk: 'gugus', laut: true, ket: 'Hundreds of islands and bridges for fourteen nations. Carriers rule here.' },
  adidaya14: { nama: 'Superpowers', maks: 14, tema: 'salju', ukuran: 'kolosal', benih: 63, bentuk: 'danau', laut: true, ket: 'Fourteen bases between an outer ocean and a huge inner sea.' },
};
// Peta yang sedang dipilih di lobi.
export const maksPeta = a => a.peta === 'buatan' ? a.buatan?.mulai.length || 2 : PETA[a.peta]?.maks || a.maks, namaPeta = a => a.peta === 'buatan' ? a.buatan?.nama || 'Custom map' : PETA[a.peta]?.nama || 'Random map', rakitPeta = a => { if (a.peta === 'buatan') return petaBuatan(a.buatan); const q = PETA[a.peta] || a; return buatPeta({ tema: q.tema, ukuran: q.ukuran, benih: q.benih, pemain: q.maks, laut: q.laut, bentuk: q.bentuk }); };

// Rute termurah antara dua petak untuk dijadikan jalan. Boleh menembus batu dan air, tapi mahal.
// Di peta otomatis jembatan yang sudah ada tidak dilewati lagi (biaya kosong); pembuat peta memberi biayanya sendiri.
const BIAYA = [1, .55, 9, 11, 2.2]; export function ruteMurah(jenis, n, A, B, f2 = derau(5), biaya = BIAYA) {
  const N2 = n * n, d = new Float64Array(N2).fill(1e9), dari = new Int32Array(N2).fill(-1), buka = [[0, A[1] * n + A[0]]], akhir = B[1] * n + B[0]; d[buka[0][1]] = 0;
  const naik = i => { while (i) { const q = i - 1 >> 1; if (buka[q][0] <= buka[i][0]) break; [buka[q], buka[i]] = [buka[i], buka[q]]; i = q; } }, turun = () => { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= buka.length) break; if (k + 1 < buka.length && buka[k + 1][0] < buka[k][0]) k++; if (buka[i][0] <= buka[k][0]) break; [buka[i], buka[k]] = [buka[k], buka[i]]; i = k; } };
  while (buka.length) { const [c, i] = buka[0], u = buka.pop(); if (buka.length) { buka[0] = u; turun(); } if (i === akhir) break; if (c > d[i]) continue; const x = i % n, z = i / n | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + a, Z = z + b; if (X < 3 || Z < 3 || X >= n - 3 || Z >= n - 3) continue; const k = Z * n + X, e = c + biaya[jenis[k]] * (a && b ? 1.414 : 1) * (1 + f2(X / 6, Z / 6) * .8); if (e < d[k]) { d[k] = e; dari[k] = i; buka.push([e, k]); naik(buka.length - 1); } } }
  const j = []; for (let i = akhir; i >= 0; i = dari[i]) j.push([i % n, i / n | 0]); return j;
}

export function buatPeta({ tema = 'gurun', ukuran = 'sedang', benih = 1, pemain = 2, laut = true, bentuk = 'benua' }) {
  if (pemain > 12) ukuran = 'kolosal'; else if (pemain > 8 && UKURAN[ukuran][0] < 200) ukuran = 'raksasa';
  const bt = BENTUK[bentuk] || BENTUK.benua, isi = bt.isi, n = UKURAN[ukuran][0], N2 = n * n, r = { ...RESEP[tema], ...bt.resep }, jenis = new Uint8Array(N2), tinggi = new Uint8Array(N2), mineral = new Uint8Array(N2), rnd = acak(benih), f = derau(benih), f2 = derau(benih + 77);
  const putar = (x, z, k) => { for (; k--;) [x, z] = [n - 1 - z, x]; return [x, z]; }, simetri = (g, x, z, s) => { let a = 0; for (let k = 0; k < 4; k++) { const [p, q] = putar(x, z, k); a += g(p / s, q / s); } return a / 4; };
  const pantai = laut ? Math.round(n * .085) : 0, ramai = pemain > 8, p = ramai ? pantai + (laut ? 18 : 24) : Math.round(n * (laut ? .19 : .15)), t = n >> 1, sudut = [], tepi = []; for (let k = 0; k < 4; k++) { sudut.push(putar(p, p, k)); tepi.push(putar(t, Math.round(n * (laut ? .185 : .11)), k)); }
  // Lebih dari delapan pemain: markas berjajar di sepanjang keempat sisi, 3 atau 4 per sisi. dasar: satu wakil tiap kelompok yang berputar 90 derajat.
  const sisi = pemain > 12 ? 4 : 3, jajar = Array.from({ length: sisi }, (_, i) => [Math.round(p + i / sisi * (n - 1 - 2 * p)), p]), dasar = ramai ? jajar : pemain <= 4 ? [sudut[0]] : [sudut[0], tepi[0]], semua = ramai ? [0, 1, 2, 3].flatMap(k => jajar.map(([a, b]) => putar(a, b, k))) : pemain <= 4 ? sudut : [...sudut, ...tepi];
  const mulai = pemain <= 2 ? [sudut[0], sudut[2]] : ramai && pemain > 12 ? semua.filter((_, i) => i !== 2 && i !== 10) : semua;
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
  const rute = (A, B) => ruteMurah(jenis, n, A, B, f2);
  const ukir = jalur => { for (const [x, z] of jalur) for (let k = 0; k < 4; k++) { const [a, b] = putar(x, z, k); for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) { const X = a + w, Z = b + q; if (X < 2 || Z < 2 || X >= n - 2 || Z >= n - 2) continue; const i = Z * n + X; if (jenis[i] === AIR || jenis[i] === JEMBATAN) jenis[i] = JEMBATAN; else if (jenis[i] !== TANAH || !(w || q)) { jenis[i] = JALAN; tinggi[i] = 62; } } } };
  const pusat = [t, t]; ukir(rute(sudut[0], pusat)); ukir(rute(sudut[0], sudut[1])); if (ramai) for (let i = 1; i < sisi; i++) { ukir(rute(jajar[i], pusat)); } else if (semua.length > 4) ukir(rute(tepi[0], pusat));
  // Mineral: dua ladang per markas dan beberapa ladang rebutan di tengah.
  const ladang = (cx, cz, R, isi, dasar) => { for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) for (let k = 0; k < 4; k++) { const X = Math.round(cx + x), Z = Math.round(cz + z), v = Math.hypot(x, z) + f2(X / 2, Z / 2) * 2 - 1; if (v > R) continue; const [a, b] = putar(X, Z, k), i = b * n + a; if (a < 3 || b < 3 || a >= n - 3 || b >= n - 3 || jenis[i] === JALAN || jenis[i] === JEMBATAN || jenis[i] === AIR && !dasar) continue; jenis[i] = TANAH; tinggi[i] = 60; mineral[i] = Math.max(mineral[i], Math.round(isi * (1.15 - v / R * .5))); } };
  const arah = (s, sudut2, jarak) => { const a = Math.atan2(t - s[1], t - s[0]) + sudut2; return [s[0] + Math.cos(a) * jarak, s[1] + Math.sin(a) * jarak]; };
  for (const s of dasar) { const [a, b] = arah(s, .62, 12.5), [c, d] = arah(s, -.75, 15); ladang(a, b, 4, 16, 1); ladang(c, d, 3, 14, 1); }
  // Ladang tengah digeser ke darat terdekat kalau tempatnya kena air.
  const kering = (a, b) => { for (let R = 0; R < n * .2; R += 1.5) for (let q = 0; q < 12; q++) { const X = Math.round(a + Math.cos(q * .5236) * R), Z = Math.round(b + Math.sin(q * .5236) * R); let ok = X > 6 && Z > 6 && X < n - 6 && Z < n - 6; for (let i = -3; ok && i <= 3; i += 3) for (let j = -3; j <= 3; j += 3) if (jenis[(Z + i) * n + X + j] === AIR) ok = false; if (ok) return [X, Z]; } return [a, b]; };
  ladang(...kering(...arah(sudut[0], .12, n * .33)), 4, 20); if (n > 110) ladang(...kering(...putar(t, Math.round(n * .3), 0)), 3.5, 18); if (n > 170) for (const [a, q] of [[.2, .3], [.72, .24]]) ladang(...kering(...arah(sudut[0], a - .4, n * q)), 4, 22); if (bentuk === 'danau' || bentuk === 'cincin') ladang(t + n * .045, t + n * .045, 3, 22);
  // Ladang minyak netral, bebas dari jalan dan mineral.
  const minyak = [], coba = (x, z) => { for (let R = 0; R < 9; R++) for (let q = 0; q < 14; q++) { const a = rnd() * 6.283, X = Math.round(x + Math.cos(a) * R), Z = Math.round(z + Math.sin(a) * R); let ok = X > 4 && Z > 4 && X < n - 6 && Z < n - 6; for (let i = -1; ok && i < 3; i++) for (let j = -1; j < 3; j++) { const c = (Z + i) * n + X + j; if (jenis[c] === JALAN || jenis[c] === JEMBATAN || laut && jenis[c] === AIR || mineral[c]) ok = false; } if (!ok) continue; for (let k = 0; k < 4; k++) { let [a, b] = putar(X, Z, k), [c, d] = putar(X + 1, Z + 1, k); a = Math.min(a, c); b = Math.min(b, d); for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) { jenis[(b + i) * n + a + j] = TANAH; tinggi[(b + i) * n + a + j] = 60; } minyak.push([a, b]); } return; } };
  coba(...arah(sudut[0], -.15, n * .24)); if (n > 110) coba(...arah(sudut[0], .5, n * .36)); if (n > 170) { coba(...arah(sudut[0], -.6, n * .3)); coba(t, Math.round(n * .36)); }
  // Kota kecil netral di pinggir jalan. Gedungnya bisa diisi infanteri. Tiap gedung disisakan satu petak jalan di sekelilingnya.
  const sipil = [], rs = acak(benih + 991), penuh = new Uint8Array(N2); for (const [a, b] of minyak) for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) penuh[(b + i) * n + a + j] = 1;
  const pojok = (x, z, w, k) => { const [a, b] = putar(x, z, k), [c, d] = putar(x + w - 1, z + w - 1, k); return [Math.min(a, c), Math.min(b, d)]; };
  const gedung = (t, w, x, z) => { const l = [0, 1, 2, 3].map(k => pojok(x, z, w, k)), pakai = new Set(); for (const [a, b] of l) { if (a < 5 || b < 5 || a + w > n - 5 || b + w > n - 5 || semua.some(s => Math.hypot(s[0] - a - w / 2, s[1] - b - w / 2) < 14)) return false; for (let i = -1; i <= w; i++) for (let j = -1; j <= w; j++) { const c = (b + i) * n + a + j, dl = i >= 0 && j >= 0 && i < w && j < w; if (mineral[c] || jenis[c] === AIR || jenis[c] === BATU || jenis[c] === JEMBATAN || dl && (penuh[c] || jenis[c] === JALAN || pakai.has(c))) return false; } for (let i = -1; i <= w; i++) for (let j = -1; j <= w; j++) pakai.add((b + i) * n + a + j); }
    for (const [a, b] of l) { for (let i = -1; i <= w; i++) for (let j = -1; j <= w; j++) { const c = (b + i) * n + a + j; penuh[c] = 1; if (jenis[c] === HUTAN) jenis[c] = TANAH; tinggi[c] = 60; } sipil.push([t, a, b]); } return true; };
  const tepiJalan = []; for (let z = 6; z < n - 6; z++) for (let x = 6; x < n - 6; x++) if (jenis[z * n + x] === JALAN) tepiJalan.push([x, z]);
  // Titik wilayah: balai kota dan stasiun radio di pinggir jalan, jauh dari semua markas.
  if (tepiJalan.length) for (const [t2, w, jauh] of n < 110 ? [['balai', 3, 24]] : n < 170 ? [['balai', 3, 26], ['stasiun', 2, 24]] : [['balai', 3, 30], ['stasiun', 2, 28], ['balai', 3, 30], ['stasiun', 2, 28]]) for (let ulang = 0, ok = 0; ulang < 1400 && !ok; ulang++) { const [px, pz] = tepiJalan[rs() * tepiJalan.length | 0], L = ulang > 500 ? n * .6 : 9, X = px + Math.round((rs() - .5) * L), Z = pz + Math.round((rs() - .5) * L); if (semua.some(s => Math.hypot(s[0] - X, s[1] - Z) < jauh * (1 - ulang / 620)) || sipil.some(q => /balai|stasiun/.test(q[0]) && Math.hypot(q[1] - X, q[2] - Z) < 14)) continue; ok = gedung(t2, w, X, Z) ? 1 : 0; }
  for (let kota = 0; kota < (n < 110 ? 1 : n < 140 ? 2 : n < 170 ? 3 : 5) && tepiJalan.length; kota++) { let isiKota = 0; for (let ulang = 0; ulang < 60 && isiKota < 2; ulang++) { const [px, pz] = tepiJalan[rs() * tepiJalan.length | 0], rencana = [['kantor', 3], ['ruko', 2], ['apartemen', 3], ['ruko', 2]]; for (const [t, w] of kota % 2 ? rencana.reverse() : rencana) for (let i = 0; i < 26; i++) if (gedung(t, w, px + Math.round((rs() - .5) * 13), pz + Math.round((rs() - .5) * 13))) { isiKota++; break; } } }
  // Kantong tertutup diratakan dengan sekitarnya: petak yang tidak bisa dicapai dari markas ditutup batu.
  const sampai = new Uint8Array(N2), antre = [mulai[0][1] * n + mulai[0][0]]; sampai[antre[0]] = 1; while (antre.length) { const i = antre.pop(); for (const k of [i + 1, i - 1, i + n, i - n]) if (!sampai[k] && (jenis[k] <= JALAN || jenis[k] === JEMBATAN)) { sampai[k] = 1; antre.push(k); } }
  for (let i = 0; i < N2; i++) if (jenis[i] <= JALAN && !sampai[i]) { jenis[i] = tema === 'gurun' ? BATU : HUTAN; mineral[i] = 0; }
  // Pulau kecil berisi ladang minyak di laut lepas. Tidak tersambung jembatan, jadi hanya kapal pendarat, heli, dan amfibi yang bisa ke sana.
  const pulau = [], rl = acak(benih + 313), pilihLaut = (peta, jarak, aman, lain) => { const d = jarakDarat(jenis, n), l = []; for (let z = 4; z < n >> 1; z++) for (let x = 4; x < n - 4; x++) { const i = z * n + x; if (!peta[i] || d[i] < jarak || semua.some(s => Math.hypot(s[0] - x, s[1] - z) < aman)) continue; const k = [0, 1, 2, 3].map(q => putar(x, z, q)); if (Math.hypot(k[0][0] - k[1][0], k[0][1] - k[1][1]) < lain || pulau.some(p => k.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < lain))) continue; l.push(k); } return l.length ? l[rl() * l.length | 0] : null; };
  for (let g = 0; g < (n < 110 ? 0 : n < 170 ? 1 : 2); g++) { const k = pilihLaut(lautUtama(jenis, n), 9, 24, 17); if (!k) break; const bentuk2 = Array.from({ length: 121 }, () => rl()); k.forEach(([cx, cz], q) => { pulau.push([cx, cz]); for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { if (Math.hypot(i, j) > 3.5 + bentuk2[(j + 5) * 11 + i + 5] * 1.2) continue; const [a, b] = [[i, j], [-j, i], [-i, -j], [j, -i]][q], c = (cz + b) * n + cx + a; jenis[c] = Math.hypot(i, j) > 2.4 && bentuk2[(j + 5) * 11 + i + 5] > .72 ? HUTAN : TANAH; tinggi[c] = 60; } const [a, b] = [[-1, -1], [0, -1], [0, 0], [-1, 0]][q]; for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) jenis[(cz + b + i) * n + cx + a + j] = TANAH; minyak.push([cx + a, cz + b]); }); }
  // Anjungan minyak lepas pantai, direbut dengan kapal.
  for (let g = 0; g < (n < 170 ? 1 : 2); g++) { const k = pilihLaut(lautUtama(jenis, n), n < 110 ? 3 : 4.5, 19, 11); if (!k) break; for (const [x, z] of k) { sipil.push(['anjungan', x - 1, z - 1]); pulau.push([x, z, 1]); } }
  // Tinggi dihaluskan supaya lereng mulus. Petak yang bisa dilewati tetap landai.
  for (let ulang = 0; ulang < 2; ulang++) { const s = tinggi.slice(); for (let z = 1; z < n - 1; z++) for (let x = 1; x < n - 1; x++) { const i = z * n + x; let a = 0; for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) a += s[i + q * n + w]; if (jenis[i] !== BATU || ulang === 0) tinggi[i] = jenis[i] <= JALAN || jenis[i] === HUTAN ? Math.max(54, Math.min(66, a / 9)) : a / 9; } }
  const laut1 = lautUtama(jenis, n); return { n, tema, laut: laut1, jenis, tinggi, mineral, mulai, minyak, sipil, pulau: pulau.filter(p => !p[2]), sampai: mulai.every(s => sampai[s[1] * n + s[0]]) };
}

// Laut utama: genangan terbesar. Hanya itu yang bisa dilayari, dan kapal tidak merapat sampai menyentuh pantai. Dihitung sama di server dan klien.
export function lautUtama(jenis, n) {
  const N2 = n * n, air = i => jenis[i] === AIR || jenis[i] === JEMBATAN, laut1 = new Uint8Array(N2), lihat = new Uint8Array(N2); let utama = [];
  for (let s = 0; s < N2; s++) if (air(s) && !lihat[s]) { const g = [s]; lihat[s] = 1; for (let q = 0; q < g.length; q++) { const i = g[q], x = i % n; for (const k of [x ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) if (k >= 0 && k < N2 && !lihat[k] && air(k)) { lihat[k] = 1; g.push(k); } } if (g.length > utama.length) utama = g; }
  if (utama.length > n * 5) for (const i of utama) { const x = i % n, z = i / n | 0; if (x > 0 && z > 0 && x < n - 1 && z < n - 1 && air(i - 1) && air(i + 1) && air(i - n) && air(i + n)) laut1[i] = 1; }
  return laut1;
}
// Jarak tiap petak air ke darat atau tepi peta terdekat, kira-kira dalam petak (langkah lurus 1, miring 1,4).
function jarakDarat(jenis, n, k0 = AIR) {
  const d = new Float32Array(n * n).fill(1e9); for (let i = 0; i < n * n; i++) if (jenis[i] !== k0 || i % n < 1 || i % n > n - 2 || i < n || i >= n * n - n) d[i] = 0;
  const lihat = (i, k, b) => { if (d[k] + b < d[i]) d[i] = d[k] + b; }; for (let z = 1; z < n - 1; z++) for (let x = 1; x < n - 1; x++) { const i = z * n + x; lihat(i, i - 1, 1); lihat(i, i - n, 1); lihat(i, i - n - 1, 1.41); lihat(i, i - n + 1, 1.41); }
  for (let z = n - 2; z > 0; z--) for (let x = n - 2; x > 0; x--) { const i = z * n + x; lihat(i, i + 1, 1); lihat(i, i + n, 1); lihat(i, i + n + 1, 1.41); lihat(i, i + n - 1, 1.41); } return d;
}

// Ruas jembatan: petak jembatan yang bersambung di dalam kotak 12 petak. Runtuh dan dibangun lagi per ruas. Dihitung sama di server dan klien.
export function ruasJembatan(jenis, n) {
  const g = [], di = new Map(), K = i => (i % n / 12 | 0) + ((i / n | 0) / 12 | 0) * 64, tetangga = i => [i + 1, i - 1, i + n, i - n];
  for (let s = 0; s < n * n; s++) { if (jenis[s] !== JEMBATAN || di.has(s)) continue; const sel = [s], k = K(s); di.set(s, g.length); for (let q = 0; q < sel.length; q++) for (const i of tetangga(sel[q])) if (jenis[i] === JEMBATAN && !di.has(i) && K(i) === k) { di.set(i, g.length); sel.push(i); } g.push(sel); }
  // Potongan kecil di tepi kotak ikut ruas sebelahnya.
  for (let k = 0; k < g.length; k++) { if (!g[k].length || g[k].length >= 9) continue; const m = g[k].flatMap(tetangga).map(i => di.get(i)).find(v => v !== undefined && v !== k); if (m === undefined) continue; for (const i of g[k]) { di.set(i, m); g[m].push(i); } g[k] = []; }
  const l = [], no = new Map(); g.forEach((sel, k) => { if (!sel.length) return; no.set(k, l.length); const mx = sel.reduce((a, i) => a + i % n + .5, 0) / sel.length, mz = sel.reduce((a, i) => a + (i / n | 0) + .5, 0) / sel.length; let b = 0, bn = 1e9; for (const i of sel) { const d = Math.hypot(i % n + .5 - mx, (i / n | 0) + .5 - mz); if (d < bn) { bn = d; b = i; } } l.push({ sel, x: b % n + .5, z: (b / n | 0) + .5 }); }); for (const [i, k] of di) di.set(i, no.get(k)); return { l, di };
}

// ---------- peta buatan pemain ----------
// Isi peta ditulis sebagai deretan "huruf + banyaknya": a-f jenis medan 0-5, g mineral, h mineral kaya. Banyaknya basis 36 huruf besar, kosong berarti satu.
export const SEL_BIJIH = 6, SEL_KAYA = 7, GEDUNG_NETRAL = { kantor: 3, ruko: 2, apartemen: 3, balai: 3, stasiun: 2, anjungan: 3 };
export function padatkan(sel) { let s = ''; for (let i = 0; i < sel.length;) { let k = i; while (k < sel.length && sel[k] === sel[i]) k++; s += 'abcdefgh'[sel[i]] + (k - i > 1 ? (k - i).toString(36).toUpperCase() : ''); i = k; } return s; }
export function bukaPadat(s, N2) { const v = new Uint8Array(N2); let k = 0; for (const m of s.matchAll(/([a-h])([0-9A-Z]*)/g)) { const c = m[2] ? parseInt(m[2], 36) : 1; if (!(c > 0) || k + c > N2) return null; v.fill(m[1].charCodeAt(0) - 97, k, k += c); } return k === N2 ? v : null; }
export const idPeta = q => { let a = 0x811c9dc5, b = 0x1b873593; for (const c of JSON.stringify([q.nama, q.tema, q.ukuran, q.d, q.mulai, q.minyak, q.sipil])) { const k = c.charCodeAt(0); a = Math.imul(a ^ k, 16777619); b = Math.imul(b ^ k, 2246822519) + 7 | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
// Peta dari pemain lain tidak dipercaya begitu saja: hanya isian yang dikenal yang disalin, dan yang aneh membuat hasilnya null.
export function rapikanPeta(q) {
  if (!q || typeof q !== 'object' || typeof q.nama !== 'string' || typeof q.d !== 'string' || q.d.length > 48000 || !/^([a-h][0-9A-Z]{0,4})+$/.test(q.d) || !Object.hasOwn(UKURAN, q.ukuran ?? '') || !Object.hasOwn(TEMA, q.tema ?? '')) return null;
  const n = UKURAN[q.ukuran][0], di = (v, w) => Number.isInteger(v) && v >= 4 && v + w <= n - 4, titik = (l, maks, w) => Array.isArray(l) && l.length <= maks && l.every(p => Array.isArray(p) && di(p[0], w) && di(p[1], w)) ? l.map(p => [p[0], p[1]]) : null, mulai = titik(q.mulai, 14, 1), minyak = titik(q.minyak, 60, 2);
  if (!mulai || !minyak || !Array.isArray(q.sipil) || q.sipil.length > 120 || !q.sipil.every(p => Array.isArray(p) && typeof p[0] === 'string' && Object.hasOwn(GEDUNG_NETRAL, p[0]) && di(p[1], GEDUNG_NETRAL[p[0]]) && di(p[2], GEDUNG_NETRAL[p[0]])) || !bukaPadat(q.d, n * n)) return null;
  const r = { nama: q.nama.replace(/[\p{C}<>]/gu, '').trim().slice(0, 24) || 'Custom map', ukuran: q.ukuran, tema: q.tema, d: q.d, mulai, minyak, sipil: q.sipil.map(p => [p[0], p[1], p[2]]) }; r.id = idPeta(r); return r;
}
export function petaBuatan(q) {
  const n = UKURAN[q.ukuran][0], N2 = n * n, sel = bukaPadat(q.d, N2), jenis = new Uint8Array(N2), mineral = new Uint8Array(N2), tinggi = new Uint8Array(N2), f = derau(7), sipil = q.sipil.map(p => [...p]), minyak = q.minyak.map(p => [...p]), mulai = q.mulai.map(p => [...p]);
  for (let i = 0; i < N2; i++) { const x = i % n, z = i / n | 0; if (sel[i] >= SEL_BIJIH) mineral[i] = (sel[i] === SEL_KAYA ? 22 : 14) + f(x / 2, z / 2) * 4; else jenis[i] = sel[i]; if (Math.min(x, z, n - 1 - x, n - 1 - z) < 2 && jenis[i] !== AIR) { jenis[i] = BATU; mineral[i] = 0; } }
  // Tempat awal dan sekeliling bangunan netral diratakan.
  const rata = (x, z) => { const i = z * n + x; if (x < 2 || z < 2 || x >= n - 2 || z >= n - 2) return; if (jenis[i] !== JALAN) jenis[i] = TANAH; mineral[i] = 0; };
  for (const [x, z] of mulai) for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (Math.hypot(i, j) < 4.6) rata(x + i, z + j);
  for (const [t, x, z] of [...sipil, ...minyak.map(p => ['', ...p])]) if (t !== 'anjungan') { const w = GEDUNG_NETRAL[t] || 2; for (let j = -1; j <= w; j++) for (let i = -1; i <= w; i++) { const dl = i >= 0 && j >= 0 && i < w && j < w, c = (z + j) * n + x + i; if (dl) { jenis[c] = TANAH; mineral[c] = 0; } else if (jenis[c] === HUTAN || jenis[c] === BATU || jenis[c] === AIR) rata(x + i, z + j); } }
  const dA = jarakDarat(jenis, n), dB = jarakDarat(jenis, n, BATU); for (let i = 0; i < N2; i++) { const x = i % n, z = i / n | 0, g = f(x / 13, z / 13), pinggir = Math.min(x, z, n - 1 - x, n - 1 - z); tinggi[i] = jenis[i] === AIR || jenis[i] === JEMBATAN ? 36 - Math.min(8, dA[i] * 1.6) : jenis[i] === BATU ? pinggir < 2 ? 104 + g * 22 : 80 + Math.min(6, dB[i]) * 13 + f(x / 3, z / 3) * 44 : 60 + (g - .5) * 26; }
  for (let ulang = 0; ulang < 2; ulang++) { const s = tinggi.slice(); for (let z = 1; z < n - 1; z++) for (let x = 1; x < n - 1; x++) { const i = z * n + x; let a = 0; for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) a += s[i + q * n + w]; if (jenis[i] !== BATU || ulang === 0) tinggi[i] = jenis[i] <= JALAN || jenis[i] === HUTAN ? Math.max(54, Math.min(66, a / 9)) : a / 9; } }
  const sampai = new Uint8Array(N2), sebar = i => { const antre = [i]; sampai[i] = 1; while (antre.length) { const i = antre.pop(); for (const k of [i + 1, i - 1, i + n, i - n]) if (!sampai[k] && (jenis[k] <= JALAN || jenis[k] === JEMBATAN)) { sampai[k] = 1; antre.push(k); } } }; if (mulai.length) sebar(mulai[0][1] * n + mulai[0][0]); const putus = mulai.map((s, i) => sampai[s[1] * n + s[0]] ? -1 : i).filter(i => i >= 0);
  return { n, tema: q.tema, laut: lautUtama(jenis, n), jenis, tinggi, mineral, mulai, minyak, sipil, pulau: minyak.filter(([x, z]) => !sampai[z * n + x]).map(([x, z]) => [x + 1, z + 1]), sampai: !putus.length, putus };
}
// Yang membuat sebuah peta belum bisa dimainkan (salah) dan yang hanya perlu diketahui pembuatnya (saran).
export function periksaPeta(q, p = petaBuatan(q)) {
  const salah = [], saran = [], n = p.n, L = p.mulai, dekat = (a, b, j) => Math.hypot(a[0] - b[0], a[1] - b[1]) < j; if (L.length < 2) salah.push('Place at least two starting positions.');
  L.forEach((a, i) => { for (let k = 0; k < i; k++) if (dekat(a, L[k], 16)) salah.push(`Starts ${k + 1} and ${i + 1} are too close together.`); if (p.minyak.some(b => dekat(a, [b[0] + 1, b[1] + 1], 6.5)) || p.sipil.some(([t, x, z]) => dekat(a, [x + 1, z + 1], 6.5))) salah.push(`Start ${i + 1} has a building too close to it.`); let m = 0; for (let z = Math.max(0, a[1] - 24); z < Math.min(n, a[1] + 25); z++) for (let x = Math.max(0, a[0] - 24); x < Math.min(n, a[0] + 25); x++) if (p.mineral[z * n + x]) m++; if (m < 25) saran.push(`Start ${i + 1} has little ore nearby.`); });
  if (p.putus.length) salah.push(`Start ${p.putus.map(i => i + 1).join(', ')} cannot be reached by land from start 1. Add a road or a bridge.`);
  const pakai = new Uint8Array(n * n); let tumpuk = 0, kering = 0; for (const [t, x, z] of [...p.sipil, ...p.minyak.map(b => ['', ...b])]) { const w = GEDUNG_NETRAL[t] || 2; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const c = (z + j) * n + x + i; if (pakai[c]++) tumpuk = 1; if (t === 'anjungan' && !p.laut[c]) kering = 1; } } if (tumpuk) salah.push('Some buildings overlap.'); if (kering) salah.push('Oil platforms must stand in open sea, away from the shore.'); return { salah, saran };
}
