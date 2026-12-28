// Kemampuan barang khusus tiap negara (daftarnya di public/khas.js). Ditempel ke Sim, jadi semuanya ikut hitungan yang sama di semua komputer.
import { SENJATA, kali, gabung } from './public/data.js'; import { HUTAN } from './peta.js';
const { hypot, min, max, abs, floor, sin, cos } = Math;
// Kerusakan zona terhadap infanteri, ringan, berat, bangunan, kapal.
const ZONA = { api: { inf: 1, ringan: .6, berat: .3, bangunan: .7, kapal: .3 }, racun: { inf: 1, ringan: .4, berat: .15, bangunan: 0, kapal: 0 }, radiasi: { inf: 1, ringan: .6, berat: .4, bangunan: .15, kapal: .3 } };
export const Istimewa = {
  // Pengaruh sementara pada satu unit: nilai pengalinya, atau 1 kalau sudah lewat.
  au(e, k) { const q = e.au?.[k]; return q && q[0] > this.t ? q[1] : 1; },
  beriAu(e, k, l, v, kuat = v < 1 ? min : max) { const m = e.au ||= {}, q = m[k]; m[k] = q && q[0] > this.t ? [max(q[0], this.t + l), kuat(q[1], v)] : [this.t + l, v]; },
  // Bangunan khusus bekerja selama punya listrik dan tidak lumpuh.
  mati(e) { return !e.u && !e.S.mandiri && this.kurang(e.o) && !(this.au(e, 'listrik') > 1); },
  jalan(e) { return !(e.emp > this.t) && (e.u || e.S.listrik >= 0 || !this.kurang(e.o)); },
  lajuKhas(e) { const S = e.S, n = this.p[e.o].negeri; return this.au(e, 'laju') * this.au(e, 'lambat') * (n?.laju && S.tab === 'veh' && !S.udara ? n.laju : 1) * (S.amuk ? 1 + S.amuk * .45 * (1 - e.hp / e.maks) : 1) * (S.terjang && (e.p.k === 'kejar' || e.p.k === 'serang' || e.p.k === 'sapu' && e.sas) ? S.terjang : 1); },
  jedaKhas(e, s) { const S = e.S; return this.au(e, 'tembak') * this.au(e, 'macet') / (S.amuk ? 1 + S.amuk * (1 - e.hp / e.maks) : 1); },
  // Pengali kerusakan yang diterima s.
  tahanKhas(s) { return this.au(s, 'tahan') * this.au(s, 'tanda') * (s.S.tutup && this.t - (s.nembak ?? -9) > 1.6 ? s.S.tutup : 1); },
  // Tak terlihat: siluman (jarak ketahuan), rimba (harus dekat pohon). Menembak atau kena tembak membukanya sebentar.
  samarKhas(s, tim) { const S = s.S; if (s.au?.bayang && this.au(s, 'bayang') === 2) return this.p[s.o]?.tim !== tim; if (!S.siluman && !(S.rimba && s.dekatPohon) || this.t - (s.nembak ?? -9) < 3 || this.t - (s.kena ?? -9) < 1.5) return false; return this.p[s.o]?.tim !== tim && !(s.ketahuan >> tim & 1); },
  cekSamar() {
    const l = [], alat = []; for (const e of this.e.values()) { if (e.o < 0) continue; if (e.S.siluman || e.S.rimba) l.push(e); if (e.S.bongkar && this.jalan(e)) alat.push(e); }
    for (const s of l) { s.ketahuan = 0; const r = s.S.siluman || 2.2, X = floor(s.x), Z = floor(s.z), n = this.n; if (s.S.rimba) { s.dekatPohon = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = X + i, b = Z + j; if (a >= 0 && b >= 0 && a < n && b < n && this.peta.jenis[b * n + a] === HUTAN) s.dekatPohon = true; } }
      for (const e of this.e.values()) if (e.o >= 0 && !e.S.remeh && this.musuh(e.o, s.o) && abs(e.x - s.x) < r + 4 && this.jarakKe(s, e) < r) s.ketahuan |= 1 << this.p[e.o].tim; for (const e of alat) if (this.musuh(e.o, s.o) && hypot(e.x - s.x, e.z - s.z) < e.S.bongkar) s.ketahuan |= 1 << this.p[e.o].tim; }
    if (alat.length) for (const id of this.ranjau.values()) { const m = this.e.get(id); if (m) for (const e of alat) if (this.musuh(e.o, m.o) && hypot(e.x - m.x, e.z - m.z) < e.S.bongkar) m.ketahuan |= 1 << this.p[e.o].tim; }
  },
  // Melumpuhkan sebentar. Setelah pulih sasaran kebal beberapa saat, jadi tidak bisa dikunci selamanya.
  lumpuh(s, l, k) { if (s.kejutLagi > this.t || s.S.udara === 'jet' || !s.u && !s.S.senj || !this.e.has(s.id)) return false; if (s.S.raksasa) l *= .4; s.kejutLagi = this.t + l + 2.5; s.emp = max(s.emp || 0, this.t + l); s.jalur = null; this.kejadian.push({ j: 'lumpuh', id: [s.id], x: s.x, z: s.z, l, k }); return true; },
  geser(s, x, z, v) { if (!s.u || s.S.laut || s.S.udara === 'jet' || s.tanam) return; const d = hypot(s.x - x, s.z - z) || 1, m = (s.S.tab === 'inf' ? 1 : (s.S.ruang || 0) > 9 ? .15 : s.S.zirah === 'berat' ? .5 : .8) * v, j = m < 0 ? max(m, -max(0, d - 1.6)) : m; for (let i = 0; i < 4; i++) this.dorong(s, (s.x - x) / d * j / 4, (s.z - z) / d * j / 4); },
  // Yang terjadi pada sasaran s setelah kena tembakan q berefek E. n: kerusakan yang baru diterimanya.
  efekKena(E, s, q, n) {
    const a = this.e.get(q.dari), t = this.t; switch (E.k) {
      case 'emp': if (s.S.tab !== 'inf') this.lumpuh(s, E.l, 'emp'); break;
      case 'beku': if (s.u) { this.beriAu(s, 'lambat', E.l, E.v); if (s.bekuT > t) s.bekuN++; else s.bekuN = 1; s.bekuT = t + 2; if (s.bekuN >= E.n && this.lumpuh(s, E.beku, 'beku')) s.bekuN = 0; } break;
      case 'jerat': if (s.u && !s.S.udara && !(s.jeratLagi > t) && this.e.has(s.id)) { s.jeratLagi = t + E.l + 2.5; s.kemas = max(s.kemas || 0, t + E.l); this.kejadian.push({ j: 'lumpuh', id: [s.id], x: s.x, z: s.z, l: E.l, k: 'jerat' }); } break;
      case 'tanda': this.beriAu(s, 'tanda', E.l, E.v); this.kejadian.push({ j: 'lumpuh', id: [s.id], x: s.x, z: s.z, l: E.l, k: 'tanda' }); break;
      case 'sedot': if (a && a.hp < a.maks) { a.hp = min(a.maks, a.hp + n * E.v); a.dirawat = t; } break;
      case 'dorong': this.geser(s, E.pusat ? q.x : q.dariX, E.pusat ? q.z : q.dariZ, E.v); if (s.u) this.beriAu(s, 'lambat', E.l, .55); break;
      case 'tarik': this.geser(s, a?.x ?? q.x, a?.z ?? q.z, -E.v); if (s.u) this.beriAu(s, 'lambat', E.l, .6); break;
      case 'usir': if (!s.u && s.huni?.length && this.e.has(s.id)) { this.kejadian.push({ j: 'dobrak', x: s.x, z: s.z }); this.usir(s, .6); } break;
      case 'serpih': case 'rantai': case 'tembus': this[E.k](E, s, q); break;
    }
  },
  serpih(E, s, q) { for (const u of [...this.e.values()]) if (u !== s && u.o >= 0 && this.musuh(q.o, u.o) && !!u.terbang === !!s.terbang && this.jarakKe(s, u) < E.r) this.sakiti(u, q.dmg * E.v * kali(q.w, this.zirah(u)), q.dari, q.o); },
  rantai(E, s, q) {
    const kena = new Set([s.id]), l = [[s.x, s.z]]; let c = s, d = q.dmg; for (let i = 0; i < E.n; i++) { d *= E.v; let b = null, bn = E.r; for (const u of this.e.values()) { if (kena.has(u.id) || u.o < 0 || u.terbang || u.S.remeh || !this.musuh(q.o, u.o)) continue; const j = this.jarakKe(c, u); if (j < bn) { bn = j; b = u; } } if (!b) break; kena.add(b.id); l.push([b.x, b.z]); this.sakiti(b, d * kali(q.w, this.zirah(b)), q.dari, q.o); c = b; }
    if (l.length > 1) this.kejadian.push({ j: 'rantai', x: s.x, z: s.z, p: l.map(p => p.map(v => Math.round(v * 100) / 100)) });
  },
  tembus(E, s, q) {
    const X = q.dariX, Z = q.dariZ, d = hypot(s.x - X, s.z - Z) || 1, ux = (s.x - X) / d, uz = (s.z - Z) / d;
    for (const u of [...this.e.values()]) { if (u === s || u.o < 0 || u.terbang || u.S.remeh || !this.musuh(q.o, u.o)) continue; const a = (u.x - X) * ux + (u.z - Z) * uz, b = abs((u.x - X) * uz - (u.z - Z) * ux); if (a > .3 && a < q.jauh && b < (u.u ? u.S.rad + .3 : min(u.S.w, u.S.h) / 2)) this.sakiti(u, q.dmg * E.v * kali(q.w, this.zirah(u)), q.dari, q.o); }
  },
  // Beberapa sasaran sekaligus, yang pertama s, lalu yang terdekat.
  banyakSasaran(e, s, n) { const l = []; for (const u of this.e.values()) if (u !== s && u.o >= 0 && !u.S.remeh && this.musuh(e.o, u.o) && this.bisa(e, u) && this.terlihat(e.o, u)) { const d = this.jarakKe(e, u); if (d <= e.S.jarak && d >= (e.S.min || 0)) l.push([d + (u.u || u.S.senj ? 0 : 6), u]); } l.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id); return [s, ...l.slice(0, n - 1).map(q => q[1])]; },
  // Tanah yang terbakar, beracun, atau memancarkan radiasi. semua: pemiliknya juga kena.
  tambahZona(k, x, z, r, l, dmg, o, semua = 0) {
    const ada = this.zona.find(q => q.k === k && q.o === o && q.semua === semua && q.r === r && hypot(q.x - x, q.z - z) < r * .55); if (ada) { const lama = ada.sampai - this.t; ada.sampai = this.t + l; if (lama > l * .6) return; x = ada.x; z = ada.z; } else { if (this.zona.length > 160) this.zona.shift(); this.zona.push({ k, x, z, r, sampai: this.t + l, dmg, o, semua }); } this.kejadian.push({ j: 'zona', k, x, z, r, l });
  },
  // Dipanggil dua kali per detik. Zona sejenis yang bertumpuk tidak dijumlahkan.
  langkahZona() {
    this.zona = this.zona.filter(q => q.sampai > this.t); if (!this.zona.length) return;
    // Yang lama diumumkan ulang, supaya terlihat juga oleh yang baru sampai di sana.
    if (this.tik % 100 === 5) for (const q of this.zona) if (q.sampai - this.t > 3) this.kejadian.push({ j: 'zona', k: q.k, x: q.x, z: q.z, r: q.r, l: q.sampai - this.t });
    for (const e of [...this.e.values()]) { if (e.o < 0 || e.terbang || e.S.remeh) continue; const n = {}; for (const q of this.zona) { if (!q.semua && !this.musuh(q.o, e.o)) continue; if (this.jarakKe(q, e) < q.r + (e.u ? e.S.rad * .5 : 0) && !(n[q.k]?.dmg >= q.dmg)) n[q.k] = q; } for (const k in n) { const v = n[k].dmg * .5 * (ZONA[k][this.zirah(e)] ?? 0); if (v > 0) this.sakiti(e, v, 0, n[k].o); } }
  },
  // Pabrik gratisan: satu unit tiap sekian detik selama anaknya yang hidup belum penuh.
  lahirkan(e) {
    const L = e.S.lahir; e.anak = (e.anak || []).filter(i => { const u = this.e.get(i); return u && u.o === e.o; }); if (e.lahirT === undefined) e.lahirT = this.t + L.tiap * .5; if (e.anak.length >= L.maks) { e.lahirT = max(e.lahirT, this.t + 4); return; } if (e.lahirT > this.t) return; e.lahirT = this.t + L.tiap;
    const Z = e.u ? e.z + 1.6 : e.cz + e.S.h, c = this.petakKosong(e.x, Z, 7); if (!c) return; const u = this.tambahUnit(L.t, e.o, c[0] + .5, c[1] + .5, 0, e.n); if (u.S.udara) { u.x = e.x; u.z = e.z; } e.anak.push(u.id); this.perintahGerak([u], e.x + (this.rnd() - .5) * 4, Z + 2 + this.rnd() * 2, 'sapu'); this.kejadian.push({ j: 'lahir', x: u.x, z: u.z, t: L.t }); this.lapor(e.o, { j: 'jadi', t: gabung(L.t, e.n, this.p[e.o].negara) });
  },
  teror(e) { const T = e.S.teror; if (e.terorT > this.t) return; const l = []; for (const u of this.e.values()) if (u.u && u.o >= 0 && !u.S.kebal && u.S.udara !== 'jet' && !(u.kejutLagi > this.t) && this.musuh(e.o, u.o)) { const d = hypot(u.x - e.x, u.z - e.z); if (d < T.r && this.terlihat(e.o, u)) l.push([d, u]); } if (!l.length) return; e.terorT = this.t + T.tiap; l.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id); const p = []; for (const [, u] of l.slice(0, T.n)) { this.lumpuh(u, T.l, 'teror'); p.push([Math.round(u.x * 100) / 100, Math.round(u.z * 100) / 100]); } e.nembak = this.t; this.kejadian.push({ j: 'teror', a: e.id, x: e.x, z: e.z, p }); },
  // Menebar ranjau di belakang kendaraan, tapi tidak di dalam markas sendiri supaya lahannya tetap bisa dibangun.
  tebar(e) {
    const T = e.S.sebar; e.stok ??= T.maks; if (e.stok < T.maks) { if (!e.stokT) e.stokT = this.t + T.isi; else if (e.stokT <= this.t) { e.stok++; e.stokT = e.stok < T.maks ? this.t + T.isi : 0; } } if (!e.jln || e.stok < 1 || T.total && (this.p[e.o].milik[T.t] || 0) >= T.total) return; const x = floor(e.x - sin(e.r) * .9), z = floor(e.z - cos(e.r) * .9), n = this.n, i = z * n + x; if (e.tebarX !== undefined && hypot(e.tebarX - x, e.tebarZ - z) < T.jarak || !this.dalam(x, z) || !this.lewat(i, T.t ? 1 : 0) || this.min[i] || this.ranjau.has(i) || this.jbtDi.has(i)) return;
    for (const b of this.e.values()) if (!b.u && !b.S.remeh && b.o >= 0 && this.sekutu(b.o, e.o) && this.jarakKe(e, b) < 6) return; e.stok--; if (!e.stokT) e.stokT = this.t + T.isi; e.tebarX = x; e.tebarZ = z; this.tambahBangunan(T.t || 'ranjau', e.o, x, z); this.kejadian.push({ j: 'tebar', x: x + .5, z: z + .5 });
  },
  // Mayat infanteri yang dibunuh gembala bangkit jadi milik pembunuhnya.
  bangkitkan(a, s) { a.anak = (a.anak || []).filter(i => { const u = this.e.get(i); return u && u.o === a.o; }); if (a.anak.length >= a.S.bangkit) return; const u = this.tambahUnit('inf', a.o, s.x, s.z, s.r, a.n); u.hp = u.maks * .7; a.anak.push(u.id); this.kejadian.push({ j: 'bangkit', x: s.x, z: s.z }); },
  // Ledakan saat hancur. Tidak berlaku kalau pemiliknya kalah, karena semua bangunannya hancur bersamaan.
  meledak(e) { const M = e.S.meledak, { x, z, o } = e; if (this.p[o]?.kalah) return; this.nanti.push({ t: this.t + (M.r > 3 ? .5 : .1), f: () => { this.kejadian.push({ j: 'ledak', x, z, r: M.r, ...(M.r > 3 && { k: 'reaktor' }) }); this.ledakan(x, z, M.r, M.dmg, null, o, 0, !!M.semua); if (M.zona) this.tambahZona(M.zona.z, x, z, M.zona.r, M.zona.l, M.zona.dmg, o, M.semua); } }); },
  // Sekali per detik: pengaruh seluruh negeri, aura, uang, dan kelahiran.
  detikKhas() {
    const t = this.t, dekat = (e, r, f) => { for (const u of this.e.values()) if (u.o >= 0 && !u.S.remeh && abs(u.x - e.x) < r + 3 && abs(u.z - e.z) < r + 3 && this.jarakKe(e, u) < r) f(u); }, pulih = new Map(), obat = (u, v) => { if (u.hp < u.maks && !(pulih.get(u) >= v)) pulih.set(u, v); };
    for (const p of this.p) p.negeri = null; const macet = []; let negeri = 0;
    for (const e of [...this.e.values()]) {
      const S = e.S; if (!S.khas && !S.sapu && !S.sakti || e.o < 0 || !this.e.has(e.id)) continue; const p = this.p[e.o]; if (S.regen && t - (e.kena ?? -9) > 2) obat(e, S.regen); if (!this.jalan(e)) continue;
      if (S.negeri) { const n = p.negeri ||= { cepat: {}, murah: {} }; negeri = 1; for (const k in S.negeri) if (typeof S.negeri[k] === 'object') for (const j in S.negeri[k]) n[k][j] = max(n[k][j] || 0, S.negeri[k][j]); else n[k] = max(n[k] || 0, S.negeri[k]); }
      if (S.dana) p.uang += S.dana * (p.mod.uang || 1); if (S.lahir) this.lahirkan(e); if (S.teror) this.teror(e); if (S.sebar) this.tebar(e);
      if (S.panen) { e.panenT ??= t + S.panen[0]; if (e.panenT <= t) { e.panenT = t + S.panen[0]; p.uang += S.panen[1]; this.lapor(p.no, { j: 'untung', x: e.x, z: e.z, u: S.panen[1] }); } }
      if (S.pindai) { e.pindaiT ??= t + 8; if (e.pindaiT <= t) { e.pindaiT = t + S.pindai[0]; const x = this.n / 2, r = this.n; this.sorot.push({ tim: p.tim, x, z: x, r, sampai: t + S.pindai[1] }); for (const q of this.p) if (q.tim === p.tim) this.lapor(q.no, { j: 'pindai', x, z: x, r, l: S.pindai[1], s: 1 }); } }
      if (S.sapu) for (const [c, id] of [...this.ranjau]) { const m = this.e.get(id); if (m && this.musuh(e.o, m.o) && hypot(m.x - e.x, m.z - e.z) < S.sapu) { this.kejadian.push({ j: 'jinak', x: m.x, z: m.z }); this.hancur(m, e.o); this.ranjau.delete(c); } }
      const A = S.aura; if (!A) continue; if (A.k === 'macet') macet.push([e, A]);
      dekat(e, A.r, u => { const kawan = this.sekutu(e.o, u.o); switch (A.k) {
        case 'laju': if (kawan && u.u) this.beriAu(u, 'laju', 1.4, A.v); break; case 'tembak': if (kawan) this.beriAu(u, 'tembak', 1.4, A.v); break; case 'tahan': if (kawan && u !== e) this.beriAu(u, 'tahan', 1.4, A.v); break; case 'listrik': if (kawan && !u.u) this.beriAu(u, 'listrik', 1.4, 2); break;
        case 'pulih': if (kawan && u.u && u !== e && u.S.tab === A.utk && !u.terbang) obat(u, A.v); break;
        case 'lambat': if (!kawan && u.u && !u.terbang) this.beriAu(u, 'lambat', 1.4, A.v); break; case 'racun': if (!kawan && u.u && !u.terbang) this.sakiti(u, A.v * (u.S.tab === 'inf' ? 1 : .6), e.id, e.o); break;
        case 'macet': if (!kawan) { this.beriAu(u, 'macet', 1.4, A.v); if (u.t === 'uav') this.sakiti(u, A.dron, e.id, e.o); } break;
      } });
    }
    this.macetan = macet; if (negeri) for (const e of this.e.values()) if (e.u && e.o >= 0) { const n = this.p[e.o].negeri; if (n && (e.S.tab === 'inf' ? n.pulihInf : n.pulihVeh)) obat(e, e.S.tab === 'inf' ? n.pulihInf : n.pulihVeh); }
    for (const [u, v] of pulih) if (this.e.has(u.id)) { u.hp = min(u.maks, u.hp + u.maks * v); if (v >= .02) u.dirawat = t; }
  },
  // Drone bunuh diri yang masuk ke wilayah pengacau jatuh sebelum sampai.
  dronMacet(q) { const s = this.e.get(q.ke), x = s ? s.x : q.x, z = s ? s.z : q.z; for (const [e, A] of this.macetan || []) if (this.e.has(e.id) && this.musuh(e.o, q.o) && this.jalan(e) && hypot(e.x - x, e.z - z) < A.r) { this.kejadian.push({ j: 'macet', x, z }); return true; } return false; },
};
