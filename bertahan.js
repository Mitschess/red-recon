// Mode Bertahan: gelombang penyerang yang makin besar, dengan Behemoth tiap lima gelombang. Memakai angka acak milik sim supaya tayangan ulangnya sama persis.
import { unit, khasDari, BANGUNAN } from './public/data.js';
const { min, max, floor, hypot } = Math;
export const TINGKAT_B = { mudah: { kali: .7, awal: 200, sela: 95 }, sedang: { kali: 1, awal: 150, sela: 80 }, sulit: { kali: 1.4, awal: 110, sela: 65 } };
// Isi gelombang: [jenis, bobot, mulai gelombang ke-]. Kapal hanya kalau petanya punya laut.
const ISI = [['inf', 5, 1], ['at', 3, 1], ['ifv', 3, 1], ['mbt', 4, 2], ['bahu', 1.5, 3], ['amfibi', 1.5, 3], ['heli', 1.6, 4], ['uav', 1.2, 4], ['sph', 1.6, 5], ['sam', .8, 5], ['jitu', 1, 6], ['mlrs', 1.4, 7]];
export class Bertahan {
  constructor(sim, o, tingkat = 'sedang') { this.s = sim; this.o = o; this.T = TINGKAT_B[tingkat] || TINGKAT_B.sedang; this.n = 0; this.berikut = this.T.awal; this.cek = 0; this.antre = []; this.titik = null; this.manusia = sim.p.filter(p => !p.gelombang).length; }
  sisa() { const s = this.s, m = s.p[this.o].milik; let n = this.antre.length; for (const t in m) n += m[t]; return n; }
  langkah() {
    const s = this.s; if (s.selesai || s.t < this.cek) return; this.cek = s.t + .5; const sisa = this.sisa(); s.gel = this;
    // Gelombang habis lebih cepat: hadiah uang, dan yang berikutnya datang lebih dulu.
    if (this.n && !sisa && !this.habis) { this.habis = 1; for (const p of s.p) if (!p.gelombang && !p.kalah) { const u = 600 + this.n * 120; p.uang += u; s.lapor(p.no, { j: 'habis', n: this.n, u }); } this.berikut = min(this.berikut, s.t + 25); }
    if (s.t >= this.berikut && sisa < 140) this.mulai();
    if (this.antre.length && this.titik) { for (let i = 0; i < 5 && this.antre.length; i++) this.keluar(this.antre.shift()); }
    if (s.t > (this.suruh || 0)) { this.suruh = s.t + 6; const diam = []; for (const e of s.e.values()) if (e.u && e.o === this.o && e.p.k === 'diam' && !e.tuan) diam.push(e); this.serang(diam); }
  }
  mulai() {
    const s = this.s, n = ++this.n; this.habis = 0; this.berikut = s.t + this.T.sela + min(40, n * 2); const bos = n % 5 === 0, ganas = s.opsi.raksasa !== false, titan = bos && ganas && n % 10 === 0; this.titik = this.cariTitik(1 + (n > 3) + (n > 9)); if (!this.titik.length) return;
    let modal = (900 + 520 * n + 46 * n * n) * this.T.kali * (.55 + .45 * this.manusia); const N = s.p[this.o].negara, isi = [...ISI, ...khasDari(N).filter(t => !BANGUNAN[t] && !unit(N, t).batas).map(t => [t, 1.6, 6])].filter(q => n >= q[2] && !unit(N, q[0]).kosong), W = isi.reduce((a, q) => a + q[1], 0); if (bos) for (let i = 0; i < 1 + floor(n / 15); i++) this.antre.push(titan ? 'titan' : 'bos'); if (ganas && n > 6 && n % 3 === 0) for (let i = 0; i < 1 + floor(n / 12); i++) this.antre.push('buas');
    while (modal > 0 && this.antre.length < 110) { let r = s.rnd() * W, t = isi[0][0]; for (const q of isi) if ((r -= q[1]) < 0) { t = q[0]; break; } this.antre.push(t); modal -= unit(s.p[this.o].negara, t).harga; }
    const [x, z] = this.titik[0]; s.lapor(-1, { j: 'gelombang', n, b: bos ? 1 : 0, ...(titan && { nm: unit(N, 'titan').nama }), x, z });
  }
  keluar(t) {
    const s = this.s, [X, Z] = this.titik[floor(s.rnd() * this.titik.length)], c = s.petakKosong(X + (s.rnd() - .5) * 7, Z + (s.rnd() - .5) * 7, 10); if (!c) return; const e = s.tambahUnit(t, this.o, c[0] + .5, c[1] + .5); const k = min(3, floor(this.n / 7)); if (k && t !== 'bos' && !e.S.raksasa) { e.vet = min(2, k); e.xp = e.S.harga * (k > 1 ? 6.1 : 2.6); }
    if (t === 'bos' || t === 'titan') { e.maks = e.hp = e.S.hp * (.7 + this.n * .07) * (.6 + .4 * this.manusia); } this.serang([e]);
  }
  serang(l) {
    if (!l.length) return; const s = this.s, B = []; for (const e of s.e.values()) if (e.o >= 0 && e.o !== this.o && (e.u ? e.t === 'mcv' : !e.S.remeh)) B.push(e); if (!B.length) for (const e of s.e.values()) if (e.o >= 0 && e.o !== this.o) B.push(e); if (!B.length) return;
    const kel = new Map(); for (const e of l) { let k = null, d = 1e9; for (const b of B) { const j = hypot(b.x - e.x, b.z - e.z) * (.8 + s.rnd() * .4); if (j < d) { d = j; k = b; } } const g = kel.get(k) || []; g.push(e.id); kel.set(k, g); } for (const [k, id] of kel) s.perintah(this.o, { c: 'sapu', id, x: k.x, z: k.z });
  }
  // Tempat keluar: petak darat yang tersambung ke markas pemain, cukup jauh, dan tidak sedang terlihat.
  cariTitik(k) {
    const s = this.s, n = s.n, hidup = s.p.filter(p => !p.gelombang && !p.kalah), p = hidup[floor(s.rnd() * hidup.length)]; if (!p) return []; const pusat = [...s.e.values()].filter(e => e.o >= 0 && e.o !== this.o && (!e.u || e.t === 'mcv') && !e.S.remeh); s.jatahMedan = max(s.jatahMedan, 1); const d = s.medan(s.sel(...(c => [c[0] + .5, c[1] + .5])(s.petakKosong(p.asal[0], p.asal[1], 20) || p.asal))).d, v = s.vis.get(p.tim), out = [];
    for (const [jauh, lihat] of [[42, 1], [30, 1], [22, 0]]) { for (let i = 0; i < 1500 && out.length < k; i++) { const x = 3 + floor(s.rnd() * (n - 6)), z = 3 + floor(s.rnd() * (n - 6)), c = z * n + x; if (!s.lewat(c) || d[c] >= 60000 || lihat && v[c] && s.opsi.kabut || out.some(q => hypot(q[0] - x, q[1] - z) < 18)) continue; if (pusat.some(b => hypot(b.x - x, b.z - z) < jauh)) continue; const tepi = min(x, z, n - x, n - z); if (i < 700 && tepi > n * .2) continue; out.push([x, z]); } if (out.length) break; } return out;
  }
  hud() { return [this.n, this.antre.length || this.n && this.berikut <= this.s.t ? 0 : max(0, Math.ceil(this.berikut - this.s.t)), this.sisa()]; }
}
