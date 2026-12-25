// Setelan pemain, disimpan di komputer masing-masing.
// Tingkat grafik. Tiap tingkat mengisi semua pilihan di bawahnya; mengubah satu pilihan saja membuat tingkatnya jadi "Khusus".
export const GRAFIK = {
  ringan: ['Low', { skala: .75, bayang: 0, ao: 0, rumput: 0, halus: 1, air: 0, awan: false, efek: 0, detil: 0 }],
  sedang: ['Medium', { skala: 1, bayang: 1, ao: 1, rumput: 1, halus: 1, air: 0, awan: true, efek: 1, detil: 1 }],
  tinggi: ['High', { skala: 1, bayang: 2, ao: 1, rumput: 2, halus: 2, air: 1, awan: true, efek: 1, detil: 2 }],
  sangat: ['Very high', { skala: 1.25, bayang: 2, ao: 2, rumput: 3, halus: 2, air: 2, awan: true, efek: 2, detil: 2 }],
  ultra: ['Ultra realistic', { skala: 1.5, bayang: 3, ao: 2, rumput: 3, halus: 2, air: 2, awan: true, efek: 2, detil: 3 }],
};
const awal = { mutu: 'tinggi', ...GRAFIK.tinggi[1], fps: false, suara: .8, musik: .45, ucapan: .9, acakLagu: true, ulangLagu: false, petunjuk: true, bilah: true, geser: 1, tepi: true, goyang: true, bar: false, intro: true, voice: .8, mikMode: 'tahan', mikNama: '', peka: .55 }; export const opt = { ...awal };
try { const s = JSON.parse(localStorage.getItem('rr-setelan') || '{}'); for (const k in awal) if (typeof s[k] === typeof awal[k]) opt[k] = s[k]; } catch {}
export const simpan = () => { try { localStorage.setItem('rr-setelan', JSON.stringify(opt)); } catch {} };
export const ingat = { baca(k) { try { return localStorage.getItem('rr-' + k) || ''; } catch { return ''; } }, tulis(k, v) { try { localStorage.setItem('rr-' + k, v); } catch {} } };
