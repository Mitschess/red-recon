// Kemampuan pahlawan dan senjata gravitasi (datanya di public/sakti.js). Ditempel ke Sim seperti istimewa.js.
import { kali } from './public/data.js';
const { hypot, min, max, round, floor } = Math, dua = v => round(v * 100) / 100;
export const Jagoan = {
  // Dipanggil saat pemain menekan D di suatu tempat. Tempat yang terlalu jauh ditarik ke batas lemparannya.
  jago(e, x, z) {
    const J = e.S.jago, t = this.t; if (!J || e.jagoSiap > t || e.tuan || e.lompat || e.emp > t) return false;
    if (J.ke) { const d = hypot(x - e.x, z - e.z); if (d > J.jauh) { x = e.x + (x - e.x) / d * J.jauh; z = e.z + (z - e.z) / d * J.jauh; } } else { x = e.x; z = e.z; }
    if (this['jago_' + J.k](e, J, x, z) === false) { this.lapor(e.o, { j: 'jagoGagal', k: J.k }); return false; }
    e.jagoSiap = t + J.jeda; if (J.k !== 'bayang') e.nembak = t; this.kejadian.push({ j: 'jago', a: e.id, k: J.k, x: dua(x), z: dua(z), r: J.r || 0, l: J.l || 0 }); return true;
  },
  // Semua yang ada di lingkaran, terdekat dulu. Yang di udara dilewati.
  sekitar(x, z, r, f) { const l = []; for (const u of this.e.values()) if (u.o >= 0 && !u.terbang && !u.S.remeh && !u.tuan) { const d = this.jarakKe({ x, z }, u); if (d < r && f(u)) l.push([d, u]); } return l.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).map(q => q[1]); },
  jago_seru(e, J, x, z) { for (const u of this.sekitar(x, z, J.r, u => this.sekutu(e.o, u.o))) { if (u.u) this.beriAu(u, 'laju', J.l, 1.4); this.beriAu(u, 'tembak', J.l, .65); this.beriAu(u, 'tahan', J.l, .6); } },
  jago_lompat(e, J, x, z) { const c = this.petakKosong(x, z, 3); if (!c) return false; e.lompat = { x: e.x, z: e.z, X: c[0] + .5, Z: c[1] + .5, t: this.t, l: .55 + hypot(c[0] - e.x, c[1] - e.z) * .055 }; e.jalur = null; },
  // Pahlawan yang sedang melayang di udara: posisinya mengikuti busur, lalu menghantam tanah.
  langkahLompat(e) {
    const L = e.lompat, u = min(1, (this.t - L.t) / L.l), J = e.S.jago; e.x = L.x + (L.X - L.x) * u; e.z = L.z + (L.Z - L.z) * u; e.r = e.tr = Math.atan2(L.X - L.x, L.Z - L.z); e.jln = false; if (u < 1) return;
    e.lompat = null; this.ledakan(e.x, e.z, J.r, J.dmg, 'hentak', e.o, e.id); for (const s of this.sekitar(e.x, e.z, J.r + .6, s => s.u && this.musuh(e.o, s.o))) { this.geser(s, e.x, e.z, 1.1); this.beriAu(s, 'lambat', 2, .5); } this.kejadian.push({ j: 'ledak', x: e.x, z: e.z, r: J.r, k: 'hantam' }); e.p = { k: 'diam' }; e.q = [];
  },
  jago_orbit(e, J, x, z) { const { o, id } = e; this.nanti.push({ t: this.t + 1.5, f: () => { this.kejadian.push({ j: 'ledak', x, z, r: J.r, k: 'orbit' }); this.ledakan(x, z, J.r, J.dmg, null, o, id); this.tambahZona('api', x, z, J.r * .7, 4, 26, o); } }); },
  jago_bekap(e, J, x, z) { for (const u of this.sekitar(x, z, J.r, u => this.musuh(e.o, u.o))) { this.lumpuh(u, J.l, 'beku'); if (u.u) this.beriAu(u, 'lambat', J.l + 2, .5); } },
  jago_panggil(e, J, x, z) {
    e.anak = (e.anak || []).filter(i => this.e.get(i)?.o === e.o); const n = min(J.n, J.maks - e.anak.length); if (n < 1) return false; let ada = 0;
    for (let i = 0; i < n; i++) { const c = this.petakKosong(x + (this.rnd() - .5) * 3, z + (this.rnd() - .5) * 3, 5); if (!c) continue; const u = this.tambahUnit(i % 4 === 3 ? 'at' : 'inf', e.o, c[0] + .5, c[1] + .5, e.r, e.n); u.vet = 1; u.xp = u.S.harga * 2.6; e.anak.push(u.id); ada++; this.kejadian.push({ j: 'lahir', x: u.x, z: u.z, t: u.t }); } return ada > 0;
  },
  jago_badai(e, J, x, z) {
    const s = this.sekitar(x, z, 3, u => this.musuh(e.o, u.o) && this.terlihat(e.o, u))[0]; if (!s) return false; const q = { dmg: J.dmg, w: 'setrum', dari: e.id, o: e.o }, p = [[dua(e.x), dua(e.z)], [dua(s.x), dua(s.z)]];
    this.kejadian.push({ j: 'rantai', x: s.x, z: s.z, p }); this.rantai({ n: J.n - 1, r: J.r, v: .9 }, s, q); this.sakiti(s, J.dmg * kali('setrum', this.zirah(s)), e.id, e.o);
  },
  jago_pulih(e, J, x, z) { for (const u of this.sekitar(x, z, J.r, u => this.sekutu(e.o, u.o) && u.S.tab !== 'inf')) { u.hp = min(u.maks, u.hp + u.maks * J.v); u.dirawat = this.t; if (u.emp > this.t) u.emp = this.t; } },
  jago_bayang(e, J) { this.beriAu(e, 'bayang', J.l, 2); this.beriAu(e, 'laju', J.l, 1.35); this.beriAu(e, 'tembak', J.l, .7); },
  jago_rasuk(e, J, x, z) { const l = this.sekitar(x, z, J.r, u => this.musuh(e.o, u.o) && this.rentan(u) && !u.S.raksasa && this.terlihat(e.o, u)).slice(0, J.n); if (!l.length) return false; const id = []; for (const u of l) { this.putusKendali(u); this.pindah(u, e.o); id.push(u.id); } this.kejadian.push({ j: 'dominasi', x, z, r: J.r, id }); },
  jago_kawah(e, J, x, z) { const { o, id } = e; this.nanti.push({ t: this.t + .5, f: () => { this.kejadian.push({ j: 'ledak', x, z, r: J.r * .7 }); this.ledakan(x, z, J.r, J.dmg, 'asam', o, id); this.tambahZona('racun', x, z, J.r, J.l, J.zona, o); } }); },
  // Lubang hitam kecil: lawan di sekitarnya terseret ke titik jatuhnya, lalu lambat sebentar.
  lubang(q) {
    const E = q.ef, { x, z } = q; this.kejadian.push({ j: 'lubang', x: dua(x), z: dua(z), r: E.r });
    for (const s of this.sekitar(x, z, E.r, u => u.u && this.musuh(q.o, u.o) && !u.S.laut && !u.tanam && !u.lompat)) { const d = hypot(s.x - x, s.z - z); if (d > .35) { const m = min(d - .3, E.v * (s.S.tab === 'inf' ? 1.6 : (s.S.ruang || 0) > 9 ? .15 : 1)); for (let i = 0; i < 4; i++) this.dorong(s, (x - s.x) / d * m / 4, (z - s.z) / d * m / 4); } this.beriAu(s, 'lambat', E.l, .4); }
  },
  // Sisa detik kemampuan setiap pahlawan milik o, untuk panelnya.
  sisaJago(o) { const l = []; if (this.p[o].milik.pahlawan) for (const e of this.e.values()) if (e.o === o && e.S.jago) l.push([e.id, max(0, Math.ceil((e.jagoSiap || 0) - this.t))]); return l; },
};
