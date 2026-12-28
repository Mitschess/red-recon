// Simulasi permainan. Seluruhnya berjalan di komputer host; klien hanya mengirim perintah dan menampilkan hasilnya.
import { TICK, SENJATA, kali, unit, bangunan, apa, PERAN, BANGUNAN, NEGARA, JURUS, SUPER, jurusDari, URUT_INF, URUT_VEH, URUT_LAUT, bertahan, dariGedung, pabrikDari, jalurBencana, SAMBUNG, celah, JENDERAL, ruang, terisi, pecah, gabung, TEKNO, golTekno, DAFTAR_NEGARA, PABRIK } from './public/data.js'; import { Jagoan } from './jagoan.js'; import { Sistem } from './sistem.js'; import { Istimewa } from './istimewa.js'; import { Bantuan } from './bantuan.js';
import { acak, TANAH, JALAN, AIR, HUTAN, JEMBATAN, ruasJembatan } from './peta.js';
const JAUH = 65535, { hypot, atan2, cos, sin, abs, min, max, floor, round, PI } = Math;
const beda = (a, b) => { let d = (a - b) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
const putarKe = (a, b, s) => { const d = beda(b, a); return abs(d) <= s ? b : a + Math.sign(d) * s; };
const BAL = 35, MUATAN = 20, POHON = 130;                       // harga satu bal mineral, isi penuh satu truk

const AWAL = [['ifv', -3, 1], ['ifv', 3, 1], ['inf', -2, 3], ['inf', -1, 3], ['inf', 1, 3], ['inf', 2, 3], ['mbt', -3, -2], ['mbt', 3, -2], ['at', 0, 3], ['at', 0, 4]]; // unit awal, diambil dari depan
const TEPIS = new Set(['atgm', 'hellfire', 'asm', 'roket', 'jelajah', 'antikapal', 'howitzer', 'migrain', 'meteor', 'dron', 'termo', 'hwacha', 'mortir', 'balis', 'raksasa']);   // yang bisa ditembak jatuh pertahanan titik
export class Sim {
  constructor(peta, pemain, opsi = {}) {
    Object.assign(this, { peta, n: peta.n, opsi: { uang: 10000, super: true, unitAwal: 6, singkat: true, lipat: true, peti: false, sekutuBangun: true, kabut: false, cuaca: false, ...opsi }, peti: new Map(), idPeti: 0, t: 0, tik: 0, e: new Map(), idBaru: 1, pel: [], zona: [], nanti: [], permintaan: new Map(), idMinta: 0, sorot: [], kejadian: [], selesai: null, rnd: acak(opsi.benih || 7), versi: 1, medanCache: new Map(), jatahMedan: 0 });
    const N2 = this.n * this.n; this.darat = new Uint8Array(N2); for (let i = 0; i < N2; i++) this.darat[i] = peta.jenis[i] <= JALAN || peta.jenis[i] === JEMBATAN ? 1 : 0; this.laut = peta.laut; this.basah = new Uint8Array(N2); for (let i = 0; i < N2; i++) { const x = i % this.n, z = i / this.n | 0; this.basah[i] = this.darat[i] || peta.laut[i] || peta.jenis[i] === AIR && x > 1 && z > 1 && x < this.n - 2 && z < this.n - 2 ? 1 : 0; } this.adaLaut = this.laut.some(v => v);
    this.blok = new Uint16Array(N2); this.pintu = new Uint8Array(N2); this.dinding = new Uint8Array(N2); this.adaPintu = this.adaTembok = 0; this.ranjau = new Map(); this.wilayah = []; this.cuaca = { k: 'cerah', mulai: 0, sampai: 75 }; this.lk = 1; { const j = ruasJembatan(peta.jenis, this.n); this.jbtDi = j.di; this.jembatan = j.l.map(q => ({ ...q, maks: 1500, hp: 1500, rusak: false })); } this.min = peta.mineral.slice(); this.minBaru = new Set(); this.kayu = new Map(); this.tumbang = []; this.ember = new Map();
    this.p = pemain.map((q, i) => ({ ...q, no: i, tim: q.tim ?? i, uang: q.modal ?? this.opsi.uang, kalah: false, hasil: 1, guna: 0, antre: { bld: [], def: [], inf: [], veh: [], laut: [], riset: [] }, riset: new Set(), curi: {}, doktrin: '', jenderal: JENDERAL[q.jenderal] ? q.jenderal : '', kunci: '', ubah: [], daftar: [], utama: {}, jurus: {}, stat: { bunuh: 0, rugi: 0, bangun: 0, tambang: 0 }, tahu: new Map(), warta: {}, mod: NEGARA[q.negara].mod['*'] || {}, milik: {} })); for (const q of this.p) this.segarkanSifat(q, false);
    this.tim = [...new Set(this.p.map(q => q.tim))]; this.vis = new Map(this.tim.map(t => [t, new Uint8Array(N2)]));
    for (const [x, z] of peta.minyak) this.tambahBangunan('minyak', -1, x, z); for (const [t, x, z] of peta.sipil || []) if (!BANGUNAN[t].wilayah || this.opsi.wilayah !== false) this.tambahBangunan(t, -1, x, z);
    this.p.forEach((q, i) => { const [x, z] = peta.mulai[q.tempat ?? i]; q.asal = [x, z]; if (q.gelombang || q.naskah) return; this.tambahUnit('mcv', i, x + .5, z + .5); for (const [t, a, b] of AWAL.slice(0, this.opsi.unitAwal)) this.tambahUnit(t, i, x + a + .5, z + b + .5); for (const [t, v] of q.bekal || []) { const c = this.petakKosong(x + (this.rnd() - .5) * 9, z + 5 + this.rnd() * 3, 12); if (!c || !Object.hasOwn(PERAN, t) || unit(q.negara, t).udara) continue; const e = this.tambahUnit(t, i, c[0] + .5, c[1] + .5); e.vet = v > 1 ? 2 : 1; e.xp = e.S.harga * (e.vet > 1 ? 6.1 : 2.6); } });
    this.hitungLihat();
  }
  // ---------- dasar ----------
  sel(x, z) { return floor(z) * this.n + floor(x); }
  dalam(x, z) { return x >= 1 && z >= 1 && x < this.n - 1 && z < this.n - 1; }
  // L = 1 untuk kapal, 0 untuk unit darat.
  // L: 0 darat, 1 laut, 2 keduanya (amfibi)
  // Di atas dua bit itu: nomor tim yang boleh lewat gerbangnya sendiri. 256: anggap tembok bisa ditembus.
  lewat(i, L = 0) { const J = L & 3; return (J === 2 ? this.basah[i] : J ? this.laut[i] : this.darat[i]) && (!this.blok[i] || this.pintu[i] && this.pintu[i] === (L >> 2 & 63) || L & 256 && this.dinding[i]); }
  Lx(e) { return this.adaPintu && e.o >= 0 ? e.S.L | this.p[e.o].tim + 1 << 2 : e.S.L; }
  // Kapal selam baru terlihat kalau baru menembak atau tertangkap sonar lawan (dihitung di hitungLihat).
  samar(s, tim) { return s.S.ranjau ? !(s.ketahuan >> tim & 1) && !(this.p[s.o]?.tim === tim) : s.S.selam && !(this.t - (s.nembak ?? -9) < 3) && !(s.ketahuan >> tim & 1) || !!(s.S.siluman || s.S.rimba || s.au?.bayang) && this.samarKhas(s, tim); }
  sekutu(a, b) { return a === b || a >= 0 && b >= 0 && this.p[a].tim === this.p[b].tim; }
  musuh(a, b) { return a >= 0 && b >= 0 && this.p[a].tim !== this.p[b].tim; }
  terlihat(o, e) { return o < 0 || this.sekutu(o, e.o) || !this.samar(e, this.p[o].tim) && this.vis.get(this.p[o].tim)[this.sel(min(max(e.x, 0), this.n - 1), min(max(e.z, 0), this.n - 1))] > 0; }
  id() { do { this.idBaru = this.idBaru % 65000 + 1; } while (this.e.has(this.idBaru)); return this.idBaru; }
  lapor(o, isi) { this.kejadian.push({ ke: o, ...isi }); }
  // n: negara pembuatnya kalau bukan negara pemiliknya.
  tambahUnit(t, o, x, z, r = PI / 4, n = '') {
    n ||= this.p[o].negara; const S = unit(n, t), e = { id: this.id(), u: true, t, o, n, S, x, z, r, tr: r, hp: S.hp, maks: S.hp, per: S.perisai || 0, cd: this.rnd() * .5, p: { k: 'diam' }, q: [], xp: 0, vet: 0, muat: 0, terbang: S.udara === 'heli', pindai: this.rnd() * .4, macet: 0, sas: 0, jejak: 0 };
    if (S.udara === 'jet') { e.amu = S.amunisi; e.isi = 0; e.fase = 0; } if (S.landas) e.pad = Array(S.landas).fill(0); if (S.muat) e.huni = []; this.sifat(e); if (t === 'panen') e.p = { k: 'panen' };
    this.e.set(e.id, e); this.p[o].milik[t] = (this.p[o].milik[t] || 0) + 1; return e;
  }
  tambahBangunan(t, o, x, z, n = '') {
    n ||= this.p[o]?.negara || ''; const S = bangunan(t, n), e = { id: this.id(), u: false, t, o, n, S, cx: x, cz: z, x: x + S.w / 2, z: z + S.h / 2, r: 0, tr: PI / 4, hp: S.hp, maks: S.hp, cd: 0, pindai: this.rnd() * .4, sas: 0, vet: 0, xp: 0, jadi: this.t };
    if (o >= 0 && S.hp && this.p[o]) this.p[o].stat.bangun++;
    if (S.ranjau) { this.ranjau.set(z * this.n + x, e.id); e.ketahuan = 0; this.sifat(e); this.e.set(e.id, e); if (o >= 0) this.p[o].milik[t] = (this.p[o].milik[t] || 0) + 1; return e; }
    for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) { const c = (z + j) * this.n + x + i, r = this.ranjau.get(c); if (r) { this.ranjau.delete(c); const m = this.e.get(r); if (m) this.hancur(m, null); } this.blok[c] = e.id; }
    if (S.remeh) { this.dinding[z * this.n + x] = 1; this.adaTembok++; if (t === 'gerbang' && o >= 0) { this.pintu[z * this.n + x] = this.p[o].tim + 1; this.adaPintu++; } } if (S.wilayah) this.wilayah.push(e); this.sifat(e); this.versi++; this.e.set(e.id, e); if (o >= 0) { this.p[o].milik[t] = (this.p[o].milik[t] || 0) + 1; this.hitungListrik(o); }
    if (S.pad) e.pad = Array(S.pad).fill(0); if (S.muat) e.huni = []; if (S.tepis) (this.adaTangkis ||= []).push(e); if (o >= 0 && !S.remeh) this.hitungSambung(o);
    for (const u of this.e.values()) if (u.u && !u.terbang && this.blok[this.sel(u.x, u.z)] === e.id && !(u.S.udara === 'jet') && t !== 'gerbang') this.keluarkan(u);
    return e;
  }
  keluarkan(u) { const c = this.petakKosong(u.x, u.z, 12, null, this.Lx(u)); if (c) { u.x = c[0] + .5; u.z = c[1] + .5; } }
  petakKosong(x, z, R = 8, cek = null, L = 0) { x = floor(x); z = floor(z); for (let r = 0; r <= R; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (max(abs(i), abs(j)) !== r) continue; const X = x + i, Z = z + j; if (this.dalam(X, Z) && this.lewat(Z * this.n + X, L) && (!cek || cek(X, Z))) return [X, Z]; } return null; }
  hitungListrik(o) { const p = this.p[o]; let h = 0, g = 0; for (const e of this.e.values()) if (!e.u && e.o === o) { const l = e.emp > this.t ? min(0, e.S.listrik) : e.S.listrik; if (l > 0) h += l * (.4 + .6 * e.hp / e.maks) * (1 + (e.sb || 0)) * (p.mod.listrik || 1); else g -= l; } p.hasil = round(h); p.guna = p.naskah && !p.bot && o ? 0 : g; }
  kurang(o) { const p = this.p[o]; return p.guna > p.hasil; }
  punya(o, t) { return (this.p[o].milik[t] || 0) > 0; }
  boleh(o, t, n = '') { const p = this.p[o], neg = n || p.negara, S = apa(neg, t); if (n && n !== p.negara && !p.curi[n]?.has(golTekno(S))) return false; if (!S.tab || S.kosong || S.khas && S.khas !== neg || S.super && !this.opsi.super || S.raksasa && this.opsi.raksasa === false || (S.air || S.laut || S.pesisir || S.apung) && !this.adaLaut) return false; return (S.syarat || []).every(s => this.punya(o, s)); }
  penuh(o, t, n = '') { const S = apa(n || this.p[o].negara, t); if (S.batas) { const a = this.p[o].antre[S.tab].filter(i => i.t === t).length; return (this.p[o].milik[t] || 0) + a >= S.batas; } return false; }

  // Tempat bongkar truk: sisi kilang yang paling dekat dan bisa dilewati. Kalau hanya satu sisi, markas yang mineralnya di sisi seberang selalu kalah cepat.
  dok(e, b) {
    const p = e.p; if (p.dok?.id === b.id && this.t < p.dok.sampai) return p.dok.di; const { cx, cz, S } = b, L = [[cx + 1.6, cz + S.h + .45, PI], [cx + 1.6, cz - .45, 0], [cx - .45, cz + S.h / 2, PI / 2], [cx + S.w + .45, cz + S.h / 2, -PI / 2]]; let di = L[0], bn = 1e9;
    for (const q of L) { if (!this.dalam(floor(q[0]), floor(q[1])) || !this.lewat(this.sel(q[0], q[1]), this.Lx(e))) continue; const d = hypot(q[0] - e.x, q[1] - e.z); if (d < bn) { bn = d; di = q; } } p.dok = { id: b.id, di, sampai: this.t + 6 }; return di;
  }
  // Petak yang bisa dilewati, dihitung sekali tiap bangunan berubah supaya peta jarak di peta raksasa tetap murah.
  petaLewat(L) { const c = this.lewatCache ||= new Map(); if (this.lewatV !== this.versi) { this.lewatV = this.versi; c.clear(); } let a = c.get(L); if (!a) { a = new Uint8Array(this.n * this.n); for (let i = 0; i < a.length; i++) a[i] = this.lewat(i, L) ? 1 : 0; c.set(L, a); } return a; }
  // ---------- pencarian jalan: satu peta jarak dipakai bersama oleh semua unit yang menuju tempat yang sama ----------
  medan(i, L = 0) {
    const kunci = i + L * this.n * this.n; let m = this.medanCache.get(kunci);
    if (m && m.v !== this.versi && this.jatahMedan <= 0) return m;
    if (m && m.v === this.versi) { this.medanCache.delete(kunci); this.medanCache.set(kunci, m); return m; }
    this.jatahMedan--; const n = this.n, d = m?.d || new Uint16Array(n * n); d.fill(JAUH); const ember = Array.from({ length: 16 }, () => []); let isi = 0;
    const tanam = k => { if (d[k] !== 0) { d[k] = 0; ember[0].push(k); isi++; } };
    if (this.lewat(i, L)) tanam(i); else {
      const b = this.e.get(this.blok[i]);
      if (b) for (let z = b.cz - 1; z <= b.cz + b.S.h; z++) for (let x = b.cx - 1; x <= b.cx + b.S.w; x++) if (this.dalam(x, z) && this.lewat(z * n + x, L)) tanam(z * n + x);
      if (!isi) { const c = this.petakKosong(i % n, i / n | 0, 30, null, L); if (c) tanam(c[1] * n + c[0]); }
    }
    const P = this.petaLewat(L), LR = [1, -1, n, -n];
    for (let j = 0; isi > 0; j++) { const e = ember[j & 15], a10 = ember[j + 10 & 15], a14 = ember[j + 14 & 15], u = j + 10, m14 = j + 14; while (e.length) { const c = e.pop(); isi--; if (d[c] !== j) continue;
      for (let q = 0; q < 4; q++) { const k = c + LR[q]; if (P[k] && u < d[k]) { d[k] = u; a10.push(k); isi++; } }
      for (let q = 0; q < 2; q++) { const a = LR[q]; if (!P[c + a]) continue; for (let w = 2; w < 4; w++) { const b = LR[w], k = c + a + b; if (P[k] && m14 < d[k] && P[c + b]) { d[k] = m14; a14.push(k); isi++; } } } } if (j > 60000) break; }
    m = { d, v: this.versi }; this.medanCache.delete(kunci); this.medanCache.set(kunci, m); if (this.medanCache.size > 90) this.medanCache.delete(this.medanCache.keys().next().value); return m;
  }
  lurus(x, z, X, Z, L = 0) { const d = hypot(X - x, Z - z), s = Math.ceil(d * 2.5); for (let i = 1; i <= s; i++) if (!this.lewat(this.sel(x + (X - x) * i / s, z + (Z - z) * i / s), L)) return false; return true; }
  // Titik yang dituju sekarang supaya sampai di petak tujuan.
  arahkan(e, i) {
    const n = this.n, L = this.Lx(e), d = this.medan(i, L).d; let c = this.sel(e.x, e.z);
    if (d[c] === JAUH) { if (this.adaTembok && e.S.w && !e.S.laut) { const k = this.terobos(e, i); if (k || e.halangT === this.tik) return k; } const k = this.petakKosong(e.x, e.z, 6, (x, z) => d[z * n + x] < JAUH, L); return k ? [k[0] + .5, k[1] + .5] : null; }
    let X = e.x, Z = e.z; for (let k = 0; k < 4; k++) { let b = d[c], q = c; for (let j = -1; j <= 1; j++) for (let i2 = -1; i2 <= 1; i2++) { const v = c + j * n + i2; if (d[v] < b && (!(i2 && j) || this.lewat(c + i2, L) && this.lewat(c + j * n, L))) { b = d[v]; q = v; } } if (q === c) break; const x = q % n + .5, z = (q / n | 0) + .5; if (k && !this.lurus(e.x, e.z, x, z, L)) break; c = q; X = x; Z = z; }
    return [X, Z];
  }
  jarakJalan(e, i) { return this.medan(i, this.Lx(e)).d[this.sel(e.x, e.z)]; }

  // ---------- langkah ----------
  langkah() {
    const dt = TICK; this.t += dt; this.tik++; this.jatahMedan = 5; const t = this.tik;
    if (t % 8 === 0) this.hitungLihat(); if (this.jembatan.length) this.langkahJembatan(dt); if (t % 20 === 0) { for (const p of this.p) this.hitungListrik(p.no); this.urusCuaca(); this.detikWilayah(); this.detik(); this.detikKhas(); } if (t % 10 === 5 && this.zona.length) this.langkahZona();
    // ember posisi untuk mencari tetangga
    this.ember.clear(); for (const e of this.e.values()) if (e.u) { const k = (e.x >> 1) + (e.z >> 1) * 256, b = this.ember.get(k); b ? b.push(e) : this.ember.set(k, [e]); }
    for (const p of this.p) if (!p.kalah) this.produksi(p, dt);
    for (const e of [...this.e.values()]) if (this.e.has(e.id)) e.emp > this.t ? e.jln = false : e.u ? this.gerakUnit(e, dt) : this.jalanBangunan(e, dt);
    this.pisahkan(dt); this.peluru(); if (this.ranjau.size && t % 2 === 0) this.langkahRanjau(); if (this.opsi.peti && t % 4 === 0) this.urusPeti();
    if (this.nanti.length) { const j = this.nanti.filter(k => k.t <= this.t); if (j.length) { this.nanti = this.nanti.filter(k => k.t > this.t); for (const k of j) k.f(); } }
  }
  // Peti hadiah: muncul di tempat acak, diambil oleh unit pertama yang menyentuhnya.
  urusPeti() {
    if (!(this.petiLagi > this.t)) { this.petiLagi = this.t + 25; for (let k = 0; k < 30 && this.peti.size < 3 + this.p.length; k++) { const x = floor(4 + this.rnd() * (this.n - 8)), z = floor(4 + this.rnd() * (this.n - 8)), i = z * this.n + x; if (!this.lewat(i) || this.min[i] || this.peta.jenis[i] === JEMBATAN || this.p.some(p => hypot(p.asal[0] - x, p.asal[1] - z) < 14)) continue; const id = ++this.idPeti; this.peti.set(id, [x + .5, z + .5]); this.lapor(-1, { j: 'peti', n: id, x: x + .5, z: z + .5 }); break; } }
    for (const [id, [x, z]] of this.peti) for (let j = -1, sudah = 0; j <= 1 && !sudah; j++) for (let i = -1; i <= 1 && !sudah; i++) for (const e of this.ember.get((x >> 1) + i + ((z >> 1) + j) * 256) || []) if (!e.terbang && this.e.has(e.id) && hypot(e.x - x, e.z - z) < .8) { this.bukaPeti(id, e, x, z); sudah = 1; break; }
  }
  bukaPeti(id, e, x, z) {
    this.peti.delete(id); const p = this.p[e.o], r = this.rnd(); let h = 'uang'; if (r < .45) p.uang += 2000; else if (r < .62) { h = 'pulih'; for (const q of this.e.values()) if (q.o === e.o) q.hp = q.maks; } else if (r < .8 && e.S.w && e.vet < 2) { h = 'naik'; for (const q of this.e.values()) if (q.u && q.o === e.o && q.S.w && q.vet < 2 && hypot(q.x - x, q.z - z) < 4) { q.vet++; q.xp = max(q.xp, q.S.harga * (q.vet > 1 ? 6.1 : 2.6)); } } else if (r < .9) { h = 'unit'; const c = this.petakKosong(x, z, 5); if (c) this.tambahUnit('mbt', e.o, c[0] + .5, c[1] + .5); } else { h = 'peta'; this.sorot.push({ tim: p.tim, x, z, r: 22, sampai: this.t + 12 }); this.hitungLihat(); for (const q of this.p) if (q.tim === p.tim) this.lapor(q.no, { j: 'pindai', x, z, r: 22 }); }
    this.lapor(-1, { j: 'ambil', n: id, x, z, o: e.o, h });
  }
  detik() {
    if (this.permintaan.size) this.langkahMinta();
    for (const e of this.e.values()) {
      if (e.u) { if (e.S.perisai && e.per < e.S.perisai && !(this.t - (e.kena ?? -9) < 5) && !(e.emp > this.t)) e.per = min(e.S.perisai, e.per + e.S.perisai * .08); if (e.vet >= 2 || e.S.pulih === undefined && this.p[e.o].mod.pulih && e.S.tab !== 'inf') e.hp = min(e.maks, e.hp + e.maks * (e.vet >= 2 ? .012 : .005)); continue; }
      if (e.t === 'minyak' && e.o >= 0) { const u = round(12 * (this.p[e.o].mod.uang || 1)); this.p[e.o].uang += u; }
      if ((e.t === 'bengkel' || e.t === 'galangan') && e.o >= 0 && !this.kurang(e.o)) for (const u of this.e.values()) if (u.u && u.hp < u.maks && u.S.tab === (e.t === 'bengkel' ? 'veh' : 'laut') && !u.terbang && this.sekutu(u.o, e.o) && hypot(u.x - e.x, u.z - e.z) < (e.t === 'bengkel' ? 3.6 : 5.5)) { const p = this.p[u.o], b = u.S.harga * .012; if (p.uang >= b) { p.uang -= b; u.hp = min(u.maks, u.hp + u.maks * .05); u.dirawat = this.t; } }
      if (e.t === 'klinik' && e.o >= 0 && !this.kurang(e.o)) for (const u of this.e.values()) if (u.u && u.hp < u.maks && u.S.tab === 'inf' && this.sekutu(u.o, e.o) && this.jarakKe(u, e) < 5) { u.hp = min(u.maks, u.hp + u.maks * .07); u.dirawat = this.t; }
      if (e.rawat) { const p = this.p[e.o], b = e.S.harga * .008; if (e.hp >= e.maks) e.rawat = false; else if (p.uang >= b) { p.uang -= b; e.hp = min(e.maks, e.hp + e.maks * .025); } }
    }
    if (this.tik % 400 === 0) { const n = this.n; for (let i = 0; i < n * n; i++) if (this.min[i] && this.min[i] < 16 && !this.blok[i]) { this.min[i]++; this.minBaru.add(i); if (this.min[i] > 11 && this.rnd() < .04) { const k = i + [1, -1, n, -n][this.rnd() * 4 | 0]; if (!this.min[k] && this.lewat(k) && this.peta.jenis[k] === TANAH) { this.min[k] = 2; this.minBaru.add(k); } } } }
    this.sorot = this.sorot.filter(s => s.sampai > this.t); this.cekMenang();
  }
  cekMenang() {
    if (this.selesai || this.misi) return; // di mode cerita, naskahnya yang menentukan
    for (const p of this.p) if (!p.kalah && !p.gelombang && !Object.entries(p.milik).some(([t, n]) => n > 0 && !BANGUNAN[t]?.netral && !BANGUNAN[t]?.remeh && (!this.opsi.singkat || BANGUNAN[t] || t === 'mcv'))) this.kalahkan(p);
    const h = [...new Set(this.p.filter(p => !p.kalah).map(p => p.tim))]; if (h.length <= 1 && this.tim.length > 1) { this.selesai = { tim: h[0] ?? -1, t: this.t }; this.lapor(-1, { j: 'akhir', tim: h[0] ?? -1 }); }
  }
  kalahkan(p) { p.kalah = true; p.antre = { bld: [], def: [], inf: [], veh: [], laut: [], riset: [] }; this.lapor(-1, { j: 'kalah', o: p.no }); for (const e of [...this.e.values()]) if (e.o === p.no) { if (e.S.wilayah) { this.alih(e, -1); continue; } if (e.huni) { const l = e.huni; e.huni = []; for (const u of l) this.gugur(u); if (e.S.netral) { this.alih(e, -1); continue; } } this.hancur(e, null); } }
  hitungLihat() {
    const n = this.n, tetap = !this.opsi.kabut; if (!tetap) for (const v of this.vis.values()) v.fill(0);   // tanpa kabut perang, yang sudah dijelajahi tetap terbuka
    const cap = (v, x, z, r) => { const a = max(0, floor(z - r)), b = min(n - 1, floor(z + r)), r2 = r * r; for (let j = a; j <= b; j++) { const dz = j + .5 - z, w2 = r2 - dz * dz; if (w2 <= 0) continue; const w = Math.sqrt(w2), s = j * n; v.fill(1, s + max(0, round(x - w)), s + min(n, round(x + w))); } };
    for (const e of this.e.values()) if (e.o >= 0) { const r = this.pandang(e), c = floor(e.x * 2) * 4096 + floor(e.z * 2) + round(r * 10) * 1e8 + e.o * 1e12; if (tetap && e.capL === c) continue; e.capL = c; cap(this.vis.get(this.p[e.o].tim), e.x, e.z, r + (e.u ? 0 : e.S.w / 2)); } for (const s of this.sorot) cap(this.vis.get(s.tim), s.x, s.z, s.r);
    const sonar = [], selam = []; for (const e of this.e.values()) { if (e.S.sonar) sonar.push(e); if (e.S.selam) { e.ketahuan = 0; selam.push(e); } } for (const s of selam) for (const e of sonar) if (this.musuh(e.o, s.o) && hypot(e.x - s.x, e.z - s.z) < e.S.sonar) s.ketahuan |= 1 << this.p[e.o].tim;
    for (const id of this.ranjau.values()) { const m = this.e.get(id); if (!m) continue; m.ketahuan = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const u of this.ember.get((m.x >> 1) + i + ((m.z >> 1) + j) * 256) || []) if ((u.S.sapu || u.t === 'tek' && !m.S.apung) && this.musuh(u.o, m.o) && hypot(u.x - m.x, u.z - m.z) < 4.5) m.ketahuan |= 1 << this.p[u.o].tim; } this.cekSamar();
  }

  // ---------- sasaran dan tembakan ----------
  senjata(e) { return e.u ? e.S.w : e.S.senj; }
  zirah(s) { return s.u && s.S.udara && !s.terbang ? 'ringan' : s.S.zirah; }
  // Senjata yang cocok untuk sasaran itu. Kapal punya dua: misalnya rudal jelajah untuk permukaan dan rudal hanud untuk udara.
  pakai(e, s) { const w = this.senjata(e), S = e.S; return S.s2 && s && !kali(w, this.zirah(s)) && kali(S.s2.w, this.zirah(s)) ? S.s2 : S; }
  raih(e, s) { return this.pakai(e, s).jarak; }
  bisa(e, s) { const w = this.senjata(e); if (!w || !s || s.S.wilayah || s.o === e.o && !e.p?.paksa && !e.tuju?.paksa) return false; if (w === 'pikir') return this.rentan(s); const z = this.zirah(s); return kali(w, z) > 0 || !!e.S.s2 && kali(e.S.s2.w, z) > 0; }
  // ---------- kendali pikiran ----------
  // Yang bisa dikendalikan: unit di darat yang tidak kebal dan belum dipegang pengendali lain.
  rentan(s) { return !!s.u && !s.tuan && !s.S.kebal && !s.terbang && s.S.udara !== 'jet' && kali('pikir', s.S.zirah) > 0; }
  kuasai(e, s) {
    if (!s || !this.rentan(s) || !this.musuh(e.o, s.o)) return; e.budak ||= []; if (e.budak.length >= e.S.kendali) this.bebaskan(this.e.get(e.budak[0])); s.tuan = e.id; e.budak.push(s.id); this.pindah(s, e.o); this.kejadian.push({ j: 'kuasai', a: s.id, b: e.id, x: s.x, z: s.z });
  }
  pindah(s, o) { const lama = s.o; s.asal ??= lama; this.p[lama].milik[s.t]--; this.p[o].milik[s.t] = (this.p[o].milik[s.t] || 0) + 1; s.o = o; this.sifat(s); s.q = []; s.sas = s.balas = 0; s.macet = 0; s.p = { k: s.t === 'panen' ? 'panen' : 'diam' }; if (this.p[lama].warta.kuasa === undefined || this.p[lama].warta.kuasa < this.t) { this.p[lama].warta.kuasa = this.t + 8; this.lapor(lama, { j: 'dikuasai', t: gabung(s.t, s.n, this.p[lama].negara), x: s.x, z: s.z }); } }
  // Pengendalinya hilang atau melepasnya: unit pulang ke pemilik asal, kecuali pemiliknya sudah kalah.
  bebaskan(s) { if (!s?.tuan) return; const e = this.e.get(s.tuan); if (e?.budak) e.budak = e.budak.filter(i => i !== s.id); s.tuan = 0; if (this.e.has(s.id) && !this.p[s.asal].kalah) this.pindah(s, s.asal); this.kejadian.push({ j: 'lepas', a: s.id, x: s.x, z: s.z }); }
  putusKendali(e) { for (const i of e.budak || []) { const s = this.e.get(i); if (s) this.bebaskan(s); } e.budak = []; if (e.tuan) { const t = this.e.get(e.tuan); if (t?.budak) t.budak = t.budak.filter(i => i !== e.id); e.tuan = 0; } }
  jarakKe(e, s) { if (s.u) return hypot(e.x - s.x, e.z - s.z); const dx = max(s.cx - e.x, 0, e.x - s.cx - s.S.w), dz = max(s.cz - e.z, 0, e.z - s.cz - s.S.h); return hypot(dx, dz); }
  cari(e, R) {
    const w = this.senjata(e); if (!w) return 0; if (w === 'pikir' && (e.budak?.length || 0) >= e.S.kendali) return 0; let b = 0, bn = 1e9; const v = this.vis.get(this.p[e.o].tim), n = this.n, S2 = e.S.s2, tim = this.p[e.o].tim;
    for (const s of this.e.values()) { if (s.o < 0 || s.o === e.o || s.S.remeh || s.S.wilayah || !this.musuh(e.o, s.o)) continue; const dx = s.x - e.x, dz = s.z - e.z; if (abs(dx) > R + 3 || abs(dz) > R + 3) continue; let k = kali(w, this.zirah(s)), J = R; if (!k && S2) { k = kali(S2.w, this.zirah(s)); J = R + S2.jarak - e.S.jarak; } if (!k || w === 'pikir' && !this.rentan(s) || this.samar(s, tim) || !v[floor(max(0, s.z)) * n + floor(max(0, s.x))]) continue;
      const d = this.jarakKe(e, s); if (d > J || e.S.min && d < e.S.min) continue; let nilai = d / k + (s.id === e.sas ? -1 : 0); if (!s.u && !s.S.senj && !s.huni?.length) nilai += 14; else if (s.u && !s.S.w) nilai += 5; if (w === 'pikir') nilai -= s.S.harga * .003; if (nilai < bn) { bn = nilai; b = s.id; } }
    return b;
  }
  tembak(e, s, x, z, dt) {
    const S = e.S, A = this.pakai(e, s), a = atan2(x - e.x, z - e.z), putar = e.u ? (S.udara === 'heli' || S.tab === 'inf' ? 7 : 4) : 4.5; e.tr = putarKe(e.tr, a, putar * dt);
    if (e.u && (S.tab === 'inf' || S.udara) && !S.putar) e.r = e.tr; if (e.cd > 0 || abs(beda(a, e.tr)) > .16) return false;
    const w = A === S ? this.senjata(e) : A.w, W = SENJATA[w], E = A === S ? S.efek : null; let v = 1 + e.vet * .15; if (S.panas) { e.panas = e.panasDi === s?.id && this.t - e.nembak < 1.5 ? min(S.panas, e.panas + .15) : 1; e.panasDi = s?.id; v *= e.panas; } e.cd = A.jeda * this.jedaKhas(e, s) * (e.vet > 1 ? .8 : 1) * (e.semangat > this.t ? .7 : 1); e.nembak = this.t; e.beraksi = this.t; if (w === 'pikir') { this.kejadian.push({ j: 'tembak', a: e.id, s: s?.id || 0, w, x: e.x, z: e.z, X: x, Z: z, l: .1, m: 0 }); this.kuasai(e, s); return true; }
    // Drone bunuh diri: hancur di tempat, ledakannya dari meledak().
    if (S.sekali) { this.nanti.push({ t: this.t, f: () => { if (this.e.has(e.id)) this.hancur(e, null); } }); return true; }
    const L = s && (S.sebarDron || S.banyak) ? this.banyakSasaran(e, s, S.salvo || S.banyak) : null;
    for (let i = 0; i < (S.banyak && L ? L.length : S.salvo || 1); i++) { if (L) { s = L[i % L.length]; x = s.x; z = s.z; } const sebar = W.cakram ? (S.salvo ? 1.5 : .5) : 0, X = x + (this.rnd() - .5) * 2 * sebar, Z = z + (this.rnd() - .5) * 2 * sebar, d = hypot(X - e.x, Z - e.z), lama = d / W.v + (W.lengkung ? .5 : 0), mulai = i * (S.rapat || .22);
      this.pel.push({ t: this.t + mulai + lama, dmg: A.dmg * v, w, o: e.o, dari: e.rumah || e.id, ke: W.cakram ? 0 : s?.id || 0, x: X, z: Z, ...(E && { ef: E, dariX: e.x, dariZ: e.z, jauh: S.jarak + .5 }) }); this.kejadian.push({ j: 'tembak', a: e.rumah || e.id, s: W.cakram ? 0 : s?.id || 0, w, x: e.x, z: e.z, X, Z, l: lama, m: mulai }); }
    return true;
  }
  peluru() {
    if (!this.pel.length) return; const sisa = []; for (const q of this.pel) { if (q.t > this.t) { sisa.push(q); continue; } const W = SENJATA[q.w]; if (TEPIS.has(q.w) && this.tangkis(q) || q.w === 'dron' && this.macetan?.length && this.dronMacet(q)) continue; if (q.ef?.k === 'lubang') this.lubang(q); if (q.ef?.k === 'zona') this.tambahZona(q.ef.z, q.x, q.z, q.ef.r, q.ef.l, q.ef.dmg, q.o);
      if (W.cakram) this.ledakan(q.x, q.z, W.cakram, q.dmg, q.w, q.o, q.dari, false, q); else { const s = this.e.get(q.ke); if (s) { if (s.S.aps && (q.w === 'atgm' || q.w === 'hellfire' || q.w === 'asm') && !(s.apsSiap > this.t)) { s.apsSiap = this.t + 12; this.kejadian.push({ j: 'aps', a: s.id, x: s.x, z: s.z }); continue; } const n = q.dmg * kali(q.w, this.zirah(s)); this.sakiti(s, n, q.dari, q.o); if (q.ef) this.efekKena(q.ef, s, q, n); } else if (q.ke === 0) this.ledakan(q.x, q.z, .8, q.dmg * .7, q.w, q.o, q.dari); } } this.pel = sisa;
  }
  // Pertahanan titik menembak jatuh rudal dan peluru lawan yang akan kena di dekatnya, satu tiap jedaT detik.
  tangkis(q) {
    if (!this.adaTangkis?.length) return false; const s = this.e.get(q.ke), x = s ? s.x : q.x, z = s ? s.z : q.z;
    for (const e of this.adaTangkis) { if (!this.e.has(e.id) || e.emp > this.t || e.tangkisSiap > this.t || !this.musuh(e.o, q.o) || this.mati(e) || hypot(e.x - x, e.z - z) > e.S.tepis) continue; e.tangkisSiap = this.t + e.S.jedaT; e.nembak = this.t; e.tr = atan2(x - e.x, z - e.z); this.kejadian.push({ j: 'tangkis', a: e.id, x, z }); return true; } return false;
  }
  ledakan(x, z, r, dmg, w, o, dari, semua = false, q = null) { this.rusakPohon(x, z, r, dmg * (w ? kali(w, 'bangunan') : 1)); if (r > 1.3 || this.jbtDi.has(this.sel(min(max(x, 0), this.n - 1), min(max(z, 0), this.n - 1)))) this.rusakJembatan(x, z, r, dmg * (w ? kali(w, 'bangunan') : 1)); for (const s of [...this.e.values()]) { if (s.terbang || !semua && s.o >= 0 && this.sekutu(o, s.o)) continue; const d = this.jarakKe({ x, z }, s); if (d < r + (s.u ? s.S.rad : 0)) { const n = dmg * (w ? kali(w, s.u && s.S.udara ? 'ringan' : s.S.zirah) : 1) * (1 - .6 * min(1, d / r)); this.sakiti(s, n, dari, o); if (q?.ef && s.o >= 0) this.efekKena(q.ef, s, q, n); } } }
  // Pohon punya nyawa per petak hutan. Yang tumbang jadi tanah biasa: bisa dilewati dan dibangun.
  rusakPohon(x, z, r, dmg) {
    if (dmg <= 0) return; const n = this.n, j = this.peta.jenis, R = r + .5; for (let b = max(1, floor(z - R)); b <= min(n - 2, floor(z + R)); b++) for (let a = max(1, floor(x - R)); a <= min(n - 2, floor(x + R)); a++) { const i = b * n + a; if (j[i] !== HUTAN) continue; const d = hypot(max(a - x, 0, x - a - 1), max(b - z, 0, z - b - 1)); if (d > r) continue; const h = (this.kayu.get(i) ?? POHON) - dmg * (1 - .5 * d / r); if (h > 0) this.kayu.set(i, h); else { this.kayu.delete(i); j[i] = TANAH; this.darat[i] = this.basah[i] = 1; this.versi++; this.tumbang.push(i, sudut(atan2(a + .5 - x, b + .5 - z))); } }
  }
  sakiti(s, n, dari, o) {
    if (n <= 0 || s.S.wilayah || !this.e.has(s.id)) return; if (s.aegis > this.t) n *= .25; if (s.au || s.S.tutup) n *= this.tahanKhas(s); if (s.per > 0) { const m = min(s.per, n); s.per -= m; n -= m; if (!(s.perLapor > this.t) || s.per <= 0) { s.perLapor = this.t + .2; this.kejadian.push({ j: 'perisai', a: s.id, x: s.x, z: s.z, v: round(s.per / s.S.perisai * 100) / 100 }); } } s.hp -= n * (s.S.tahan || 1) / (1 + s.vet * .15); s.kena = this.t; const a = this.e.get(dari);
    if (s.o >= 0) { const p = this.p[s.o]; if (o >= 0 && this.musuh(o, s.o)) { p.diserang = { x: s.x, z: s.z, t: this.t, o }; const j = s.t === 'panen' ? 'truk' : s.u ? 'unit' : 'markas'; if (!(p.warta[j] > this.t)) { p.warta[j] = this.t + (j === 'unit' ? 25 : 12); this.lapor(s.o, { j: 'serang', apa: j, x: s.x, z: s.z }); }
      // Penembak dari tempat gelap terlihat sebentar, supaya bisa dibalas.
      if (a && !(a.sorot > this.t) && !this.samar(a, p.tim) && !this.terlihat(s.o, a)) { a.sorot = this.t + 3; this.sorot.push({ tim: p.tim, x: a.x, z: a.z, r: 1.6, sampai: this.t + 4 }); for (const q of this.p) if (q.tim === p.tim) this.lapor(q.no, { j: 'pindai', x: a.x, z: a.z, r: 1.6, l: 4 }); const v = this.vis.get(p.tim); v[this.sel(a.x, a.z)] = 1; }
      if (a && s.hp > 0 && this.musuh(o, s.o) && !(s.minta > this.t)) { s.minta = this.t + 1; this.panggil(s, a); }
      if (s.u && a && s.hp > 0 && (s.p.k === 'diam' || s.p.k === 'jaga') && !s.sas && !s.tanam && this.bisa(s, a) && this.terlihat(s.o, a) && this.jarakKe(s, a) < s.S.lihat + 4 && !s.S.min && s.S.udara !== 'jet') s.balas = a.id; } }
    if (s.hp <= 0) { if (a && this.musuh(a.o, s.o)) { a.xp += s.S.harga * (a.S.belajar || 1); const v = a.xp > a.S.harga * 6 ? 2 : a.xp > a.S.harga * 2.5 ? 1 : 0; if (a.u && v > a.vet) { a.vet = v; this.lapor(a.o, { j: 'naik', a: a.id, v }); } } if (o >= 0 && s.o >= 0 && this.musuh(o, s.o)) this.p[o].stat.bunuh++; this.hancur(s, o); if (a?.S.bangkit && s.u && s.S.tab === 'inf' && s.o >= 0 && this.musuh(a.o, s.o) && this.e.has(a.id)) this.bangkitkan(a, s); }
  }
  hancur(e, o) {
    if (!this.e.delete(e.id)) return; this.kejadian.push({ j: 'mati', a: e.id, t: e.t, o: e.o, x: e.x, z: e.z, r: e.r, udara: e.terbang ? 1 : 0, ...(e.o >= 0 && e.n !== this.p[e.o].negara && { n: e.n }) });
    if (e.o >= 0) { const p = this.p[e.o]; p.milik[e.t]--; if (!e.S.remeh) p.stat.rugi++; } if (e.u && e.pad) for (const id of e.pad) { const j = this.e.get(id); if (j && !j.terbang) this.hancur(j, o); } this.bersihkan(e); if (e.huni?.length) { if (e.terbang) { const l = e.huni; e.huni = []; for (const u of l) this.gugur(u); } else this.usir(e, .6); } if (e.S.meledak && e.o >= 0) this.meledak(e);
  }
  bersihkan(e) {
    this.putusKendali(e);
    if (!e.u) { for (let j = 0; j < e.S.h; j++) for (let i = 0; i < e.S.w; i++) { const c = (e.cz + j) * this.n + e.cx + i; if (this.blok[c] === e.id) this.blok[c] = 0; if (e.S.remeh && !e.S.ranjau) { this.dinding[c] = 0; this.adaTembok--; if (this.pintu[c]) { this.pintu[c] = 0; this.adaPintu--; } } } if (e.S.ranjau) { this.ranjau.delete(e.cz * this.n + e.cx); return; } this.versi++; if (e.o >= 0) { this.hitungSambung(e.o); this.hitungListrik(e.o); } }
    else if (e.pangkalan) { const b = this.e.get(e.pangkalan); if (b?.pad) b.pad[e.slot] = 0; }
  }

  // ---------- bangunan ----------
  // ---------- gedung yang bisa diisi ----------
  // Infanteri masuk ke gedung dan angkutan apa pun. Kendaraan darat hanya ke heli angkut dan kapal pendarat (bawa) yang ruangnya cukup.
  bisaHuni(e, s) { return !!s && s !== e && !!s.huni && !e.tuan && !s.tuan && (s.o === e.o || s.o < 0 && !!s.S.netral) && (e.S.huni ? !s.u && !!e.S.w || !!s.u : !!s.S.bawa && e.S.tab === 'veh' && !e.S.udara && ruang(e.S) <= s.S.muat); }
  // Unit yang hilang bersama angkutannya, termasuk isi di dalamnya.
  gugur(u) { const p = this.p[u.o]; p.milik[u.t]--; p.stat.rugi++; for (const q of u.huni || []) this.gugur(q); u.huni &&= []; }
  alih(s, o) { const lama = s.o; if (lama === o) return; if (lama >= 0) this.p[lama].milik[s.t]--; s.o = o; s.rawat = false; if (o >= 0) this.p[o].milik[s.t] = (this.p[o].milik[s.t] || 0) + 1; this.sifat(s); this.kejadian.push({ j: 'ganti', a: s.id }); }
  huni(e, s) {
    if (terisi(s) + ruang(e.S) > s.S.muat) { this.berikut(e); if (!(this.p[e.o].warta.penuh > this.t)) { this.p[e.o].warta.penuh = this.t + 4; this.lapor(e.o, { j: 'penuh', t: gabung(s.t, s.n, this.p[e.o].negara), x: s.x, z: s.z }); } return; }
    this.cabut(e); if (s.u) this.putusKendali(e); this.alih(s, e.o); this.e.delete(e.id); e.rumah = s.id; e.sas = 0; e.q = []; e.p = { k: 'diam' }; e.lebarRumah = s.u ? 0 : s.S.w; this.sifat(e); s.huni.push(e); if (s.u) this.cekBerangkat?.(s); this.kejadian.push({ j: 'masuk', a: e.id }); this.kejadian.push({ j: 'huni', x: s.x, z: s.z });
  }
  // Semua penghuni keluar. k: sisa nyawa mereka, kurang dari 1 kalau gedungnya runtuh.
  // Dari kendaraan, yang tidak mendapat tempat tetap di dalam; kapal menurunkan langsung ke pantai di dekatnya.
  usir(s, k = 1) {
    const l = s.huni, R = !s.u ? 14 : s.S.laut || k < 1 ? 5 : 4, tetap = [], pakai = new Set(); s.huni = [];
    l.forEach((u, i) => { const besar = u.S.tab !== 'inf', c = this.petakKosong(s.x + (i % 3 - 1), s.u ? s.z + 1 : s.cz + s.S.h, R, besar ? (X, Z) => !pakai.has(Z * this.n + X) : null, u.S.L); if (!c) { s.u && k === 1 ? tetap.push(u) : this.gugur(u); return; }
      if (besar) pakai.add(c[1] * this.n + c[0]); u.Sa = null; u.rumah = 0; this.sifat(u); u.id = this.id(); for (const q of u.huni || []) q.rumah = u.id; const [a, b] = besar ? [.5, .5] : [.3 + this.rnd() * .4, .3 + this.rnd() * .4]; u.x = c[0] + a; u.z = c[1] + b; u.hp = max(1, u.hp * k); u.p = { k: u.t === 'panen' ? 'panen' : 'diam' }; u.q = []; u.macet = 0; this.e.set(u.id, u); });
    if (tetap.length) { s.huni = tetap; this.lapor(s.o, { j: 'takturun', x: s.x, z: s.z }); } else if (s.S.netral && this.e.has(s.id)) this.alih(s, -1);
  }
  isiTembak(e, dt, T) { for (const u of e.huni) { if (e.u && (!u.S.w || u.S.w === 'pikir')) continue; u.cd -= dt; u.pindai -= dt; u.x = e.x; u.z = e.z; if (T && T.d <= u.S.jarak && (T.s ? this.bisa(u, T.s) || T.paksa : kali(u.S.w, 'bangunan') > 0)) { if (this.tembak(u, T.s, T.x, T.z, dt)) e.nembak = this.t; continue; } const s = this.sasaranDekat(u, u.S.jarak); if (s && this.tembak(u, s, s.x, s.z, dt)) e.nembak = this.t; } }
  // Sasaran yang dipilih pemain untuk menara atau bunker. Selama di luar jangkauan, menara memilih sendiri.
  tujuan(e) { const T = e.tuju, s = T.id ? this.e.get(T.id) : null; if (T.id && (!s || !T.paksa && !this.musuh(e.o, s.o) || s.u && !this.terlihat(e.o, s))) { e.tuju = null; return null; } const x = s ? s.x : T.x, z = s ? s.z : T.z; return { s, x, z, paksa: T.paksa, d: this.jarakKe(e, s || { u: 1, x, z }) }; }
  jalanBangunan(e, dt) {
    const T = e.tuju ? this.tujuan(e) : null; if (e.huni?.length) this.isiTembak(e, dt, T);
    if (!e.S.senj || e.o < 0) return; e.cd -= dt; if (e.t !== 'senmes' && this.mati(e)) return; if (T && T.d <= (T.s ? this.raih(e, T.s) : e.S.jarak) && T.d >= (e.S.min || 0) && (T.s ? this.bisa(e, T.s) : kali(e.S.senj, 'bangunan') > 0)) { e.sas = T.s?.id || 0; this.tembak(e, T.s, T.x, T.z, dt); return; }
    e.pindai -= dt; let s = this.e.get(e.sas); if (s && (!this.musuh(e.o, s.o) || !this.bisa(e, s) || this.jarakKe(e, s) > this.raih(e, s) || e.S.min && this.jarakKe(e, s) < e.S.min || !this.terlihat(e.o, s))) s = null;
    if (!s && e.pindai <= 0) { e.pindai = .3; s = this.e.get(this.cari(e, e.S.jarak)); } e.sas = s?.id || 0; if (s) this.tembak(e, s, s.x, s.z, dt);
  }
  bisaPasang(o, t, x, z, longgar = 0) {
    const S = bangunan(t), n = this.n, jen = this.peta.jenis, remeh = !!S.remeh; if (!(x >= 2 && z >= 2 && x + S.w <= n - 2 && z + S.h <= n - 2)) return false;
    for (let j = -longgar; j < S.h + longgar; j++) for (let i = -longgar; i < S.w + longgar; i++) { const c = (z + j) * n + x + i, dl = i >= 0 && j >= 0 && i < S.w && j < S.h; if (S.apung ? dl && (!this.laut[c] || jen[c] !== AIR || this.blok[c] || this.ranjau.has(c) && this.p[this.e.get(this.ranjau.get(c))?.o]?.tim === this.p[o].tim) || !dl && this.blok[c] : S.air ? dl ? jen[c] !== AIR || this.blok[c] : this.blok[c] : dl ? !this.lewat(c) || this.min[c] || jen[c] === JEMBATAN || this.ranjau.has(c) && this.p[this.e.get(this.ranjau.get(c))?.o]?.tim === this.p[o].tim : this.blok[c]) return false; }
    // Galangan harus menempel ke daratan yang bisa dilewati dan punya jalan keluar ke laut utama.
    if (S.air) { let pantai = false, laut = false; for (let j = -1; j <= S.h; j++) for (let i = -1; i <= S.w; i++) { const c = (z + j) * n + x + i; if ((i < 0 || i === S.w) && (j < 0 || j === S.h)) continue; if (this.darat[c] && jen[c] !== JEMBATAN) pantai = true; if (this.laut[c]) laut = true; } if (!pantai || !laut) return false; }
    if (S.pesisir) { let air = false; for (let j = -S.pesisir; j < S.h + S.pesisir && !air; j++) for (let i = -S.pesisir; i < S.w + S.pesisir; i++) if (this.dalam(x + i, z + j) && jen[(z + j) * n + x + i] === AIR) { air = true; break; } if (!air) return false; }
    let dekat = false; for (const e of this.e.values()) { if (!e.u) { if (S.tempel ? e.o === o && S.tempel.includes(e.t) && !dekat : (e.o === o || this.opsi.sekutuBangun && this.sekutu(o, e.o)) && !e.S.netral && !e.S.remeh && !dekat) { if (S.tempel) { dekat = celah(e.cx, e.cz, e.S.w, e.S.h, x, z, S.w, S.h) === 0; continue; } const dx = max(e.cx - (x + S.w), x - (e.cx + e.S.w), 0), dz = max(e.cz - (z + S.h), z - (e.cz + e.S.h), 0); if (max(dx, dz) <= (S.apung ? 14 : S.air ? 11 : remeh ? 8 : 4)) dekat = true; } } else if (!e.terbang && e.x > x - .2 && e.z > z - .2 && e.x < x + S.w + .2 && e.z < z + S.h + .2 && e.o !== o) return false; }
    return dekat;
  }

  // ---------- produksi ----------
  // Bangunan dan pertahanan dibuat satu per satu oleh markas. Unit dirakit bersamaan: tiap barak, pabrik, galangan, dan pangkalan mengambil satu pesanan.
  produksi(p, dt) {
    const lambat = this.kurang(p.no) ? .5 : 1;
    for (const tab of ['bld', 'def']) {
      const a = p.antre[tab], it = a[0]; if (!it || it.tahan || it.siap) continue; const S = apa(it.n || p.negara, it.t); if (!this.boleh(p.no, it.t, it.n)) { p.uang += it.bayar; a.shift(); continue; }
      this.cicil(p, it, S, dt * lambat * (1 + .35 * (min(4, p.milik.markas || 1) - 1)) * (p.mod.cepatBld || 1) * (1 + (p.negeri?.cepat[tab] || 0))); if (it.maju >= 1) { it.siap = true; this.lapor(p.no, { j: 'siap', t: gabung(it.t, it.n) }); }
    }
    if (p.antre.riset.length) this.langkahRiset(p, dt); if (!p.antre.inf.length && !p.antre.veh.length && !p.antre.laut.length) return; const bebas = {}; for (const e of this.e.values()) if (e.o === p.no && !e.u && PABRIK.includes(e.t)) { const l = bebas[e.t] ||= []; p.utama[e.t] === e.id ? l.unshift(e) : l.push(e); }
    for (const tab of ['inf', 'veh', 'laut']) {
      const a = p.antre[tab]; if (!a.length) continue; const sibuk = new Set();
      for (let i = 0; i < a.length; i++) { const it = a[i]; if (!this.boleh(p.no, it.t, it.n)) { p.uang += it.bayar; a.splice(i--, 1); continue; } if (it.di) { const b = this.e.get(it.di); if (!b || b.o !== p.no || b.t !== pabrikDari(apa(it.n || p.negara, it.t)) || sibuk.has(it.di)) it.di = 0; else sibuk.add(it.di); } }
      for (const it of [...a]) {
        const S = apa(it.n || p.negara, it.t); if (!it.di) { if (it.tahan) continue; const b = (bebas[pabrikDari(S)] || []).find(q => !sibuk.has(q.id)); if (!b) continue; it.di = b.id; sibuk.add(b.id); } if (it.tahan) continue;
        if (it.maju < 1) this.cicil(p, it, S, dt * lambat * (1 + (this.e.get(it.di).sb || 0)) * (1 + (p.negeri?.cepat[tab] || 0)) * (tab === 'inf' ? p.mod.cepatInf || 1 : (p.mod.cepatVeh || 1) * (S.udara ? p.mod.cepatUdara || 1 : 1))); if (it.maju >= 1 && this.keluar(p, it.t, this.e.get(it.di), it.n)) { a.splice(a.indexOf(it), 1); this.lapor(p.no, { j: 'jadi', t: gabung(it.t, it.n) }); }
      }
    }
  }
  // Harga dibayar sedikit demi sedikit selama dirakit.
  cicil(p, it, S, dt) { const d = min(1 - it.maju, dt / S.waktu), b = S.harga * (1 - (p.negeri?.murah[S.tab] || 0)) * d; if (p.uang < b) { it.kosong = true; if (!(p.warta.dana > this.t)) { p.warta.dana = this.t + 20; this.lapor(p.no, { j: 'dana' }); } return; } it.kosong = false; p.uang -= b; it.bayar += b; it.maju += d; if (it.maju > .9999) it.maju = 1; }
  // Bangunan utama yang dipilih pemain: semua unit keluar dari situ. Tanpa itu, tiap unit keluar dari tempat ia dirakit.
  pabrikUtama(o, t, dari = null) { const b = this.e.get(this.p[o].utama[t]); if (b && b.o === o && b.t === t) return b; if (dari) return dari; for (const e of this.e.values()) if (e.o === o && e.t === t) return e; return null; }
  keluar(p, t, dari, n = '') {
    const S = unit(n || p.negara, t), b = this.pabrikUtama(p.no, pabrikDari(S), dari); if (!b) return false; let e;
    if (S.udara === 'jet') { const k = this.bebasPad(p.no); if (k) { const [x, z] = this.padPos(...k); e = this.tambahUnit(t, p.no, x, z, 0, n); this.parkir(e, ...k); return true; } if (!(p.warta.pad > this.t)) { p.warta.pad = this.t + 25; this.lapor(p.no, { j: 'pad' }); } return false; }
    if (S.udara) { e = this.tambahUnit(t, p.no, b.x, b.z + 1, 0, n); }
    else if (S.laut) { const c = this.petakKosong(b.x, b.z, 14, (x, z) => ![...this.e.values()].some(u => u.u && u.S.laut && hypot(u.x - x - .5, u.z - z - .5) < 1.2), 1) || this.petakKosong(b.x, b.z, 14, null, 1); if (!c) return false; e = this.tambahUnit(t, p.no, c[0] + .5, c[1] + .5, atan2(c[0] - b.x, c[1] - b.z), n); if (b.titik) this.perintahGerak([e], ...b.titik); return true; }
    else { const c = this.petakKosong(b.x, b.cz + b.S.h, 8, (x, z) => z >= b.cz + b.S.h || x < b.cx || x >= b.cx + b.S.w); if (!c) return false; e = this.tambahUnit(t, p.no, c[0] + .5, c[1] + .5, 0, n); if (S.raksasa && t === 'titan') this.lapor(-1, { j: 'raksasa', o: p.no, t: gabung(t, e.n) }); }
    if (t === 'panen') return true; const k = b.titik || [b.x + (this.rnd() - .5) * 3, b.cz + b.S.h + 2.5 + this.rnd() * 1.5]; this.perintahGerak([e], k[0], k[1], S.udara || !b.titik ? 'gerak' : 'gerak'); return true;
  }

  // ---------- unit ----------
  gerakUnit(e, dt) {
    e.cd -= dt; e.pindai -= dt; e.jln = false; const S = e.S; if (e.lompat) return this.langkahLompat(e);
    if (S.udara === 'jet') return this.gerakJet(e, dt);
    if (S.lubang && e.huni.length) this.isiTembak(e, dt, null); if (S.udara && !e.terbang && e.p.k !== 'darat' && e.p.k !== 'turun') { e.terbang = true; e.kemas = this.t + .7; }
    const p = e.p; let s = null;
    switch (p.k) {
      case 'diam': {
        if (!S.w) { e.balas = 0; break; } const b = e.balas && this.e.get(e.balas); e.balas = 0; if (b && !e.tanam && this.jarakKe(e, b) > this.raih(e, b)) { e.p = { k: 'kejar', id: b.id, x: p.px ?? e.x, z: p.pz ?? e.z, batas: this.t + 9 }; break; }
        s = this.sasaranDekat(e, e.malas > this.t ? S.jarak : this.waspada(e)); if (!s) { if (S.putar) { p.px ??= e.x; p.pz ??= e.z; this.putari(e, p.px, p.pz, 1.7, dt); } else this.luruskan(e, dt); break; } if (this.jarakKe(e, s) <= this.raih(e, s)) { this.tembak(e, s, s.x, s.z, dt); if (S.putar) this.putari(e, s.x, s.z, S.jarak * .7, dt); } else e.p = { k: 'kejar', id: s.id, x: p.px ?? e.x, z: p.pz ?? e.z, batas: this.t + 9 }; break; }
      // Jaga: melindungi satu tempat, atau satu unit atau bangunan sekutu (id). Penyerangnya dikejar walaupun menembak dari jauh, lalu penjaga kembali.
      case 'jaga': {
        const q = p.id && this.e.get(p.id); if (q) { p.x = q.x; p.z = q.z; } else p.id = 0; const rumah = hypot(p.x - e.x, p.z - e.z), dekat = q ? this.jarakKe(e, q) < 1.8 : rumah < 2; if (dekat) e.balik = 0; else if (rumah > 13) e.balik = 1;
        if (e.balas) { const b = this.e.get(e.balas); e.balas = 0; if (b && !e.balik && hypot(b.x - p.x, b.z - p.z) < 18) { e.sas = b.id; e.bela = this.t + 8; } }
        s = S.w ? this.sasaranDekat(e, e.balik || e.tanam ? S.jarak : e.bela > this.t ? 18 : this.waspada(e) + 1) : null; if (s && this.jarakKe(e, s) <= this.raih(e, s)) { this.tembak(e, s, s.x, s.z, dt); if (!e.balik) break; } else if (s && !e.tanam) { this.menuju(e, s.x, s.z, dt, s); break; }
        if (!dekat && !e.tanam) this.menuju(e, p.x, p.z, dt, q || null); else if (!s) { if (S.putar) this.putari(e, p.x, p.z, 1.9, dt); else this.luruskan(e, dt); } break; }
      case 'gerak': if (this.sampai(e, p, dt)) this.berikut(e); else if (S.w && !S.min && S.tab !== 'inf') { s = this.sasaranDekat(e, S.jarak); if (s) this.tembak(e, s, s.x, s.z, dt); else this.luruskan(e, dt); } else this.luruskan(e, dt); break;
      case 'sapu': if (S.w) { s = this.sasaranDekat(e, max(S.jarak, min(S.lihat + 1, S.jarak + 3))); if (s) { const d = this.jarakKe(e, s); if (d > this.raih(e, s)) this.menuju(e, s.x, s.z, dt, s); else this.tembak(e, s, s.x, s.z, dt); break; } } this.luruskan(e, dt); if (this.sampai(e, p, dt)) this.berikut(e); break;
      case 'kejar': case 'serang': {
        s = this.e.get(p.id); if (!s || !p.paksa && this.sekutu(s.o, e.o) || !this.terlihat(e.o, s) && s.u || p.k === 'kejar' && (this.t > p.batas || hypot(p.x - e.x, p.z - e.z) > 13)) { if (p.k === 'kejar') { if (s && this.t - (e.nembak ?? -99) > 6) e.malas = this.t + 14; if (hypot(p.x - e.x, p.z - e.z) > 1) this.perintahGerak([e], p.x, p.z, 'sapu'); else e.p = { k: 'diam' }; } else this.berikut(e); break; }
        if (S.c4 && !s.u) { if (this.jarakKe(e, s) < 1.1) { this.kejadian.push({ j: 'c4', x: s.x, z: s.z, a: s.id }); const id = s.id, o = e.o, dari = e.id; this.nanti.push({ t: this.t + 1.6, f: () => { const b = this.e.get(id); if (b) this.sakiti(b, 1600, dari, o); } }); this.berikut(e); e.p = { k: 'diam' }; } else this.menuju(e, s.x, s.z, dt, s); break; }
        if (!this.bisa(e, s)) { this.berikut(e); break; } const d = this.jarakKe(e, s); if (S.min && d < S.min) { this.mundur(e, s, dt); break; } if (d > this.raih(e, s) * .97) { this.menuju(e, s.x, s.z, dt, s); this.luruskan(e, dt); } else { this.tembak(e, s, s.x, s.z, dt); if (S.putar) this.putari(e, s.x, s.z, S.jarak * .7, dt); } break; }
      case 'paksa': { const d = hypot(p.x - e.x, p.z - e.z); if (p.pohon && this.peta.jenis[p.pohon] !== HUTAN) { this.berikut(e); break; } if (!S.w || kali(S.w, 'bangunan') === 0) { this.berikut(e); break; } if (d > S.jarak) this.menuju(e, p.x, p.z, dt); else if (!S.min || d >= S.min) this.tembak(e, null, p.x, p.z, dt); break; }
      case 'rebut': { s = this.e.get(p.id); if (!s || s.u) { this.berikut(e); break; } if (this.jarakKe(e, s) > .95) { this.menuju(e, s.x, s.z, dt, s); break; } this.rebut(e, s); return; }
      case 'huni': { s = this.e.get(p.id); if (!this.bisaHuni(e, s) || e.macet > 12) { this.berikut(e); break; } if (s.S.bawa) { this.naik(e, s, dt); if (!this.e.has(e.id)) return; break; } if (this.jarakKe(e, s) > (s.u ? max(1.15, s.S.rad + .55) : .95)) { this.menuju(e, s.x, s.z, dt, s); break; } this.huni(e, s); return; }
      case 'jembatan': this.perbaikiJembatan(e, p, dt); break;
      case 'darat': this.mendarat(e, p, dt); break; case 'turun': this.turunkan(e, p, dt); break;
      case 'ikut': { s = this.e.get(p.id); if (!s) { this.berikut(e); break; } if (this.jarakKe(e, s) > 2.2) this.menuju(e, s.x, s.z, dt, s); const m = this.sasaranDekat(e, S.jarak); if (m) this.tembak(e, m, m.x, m.z, dt); break; }
      case 'bengkel': { s = this.e.get(p.id); if (!s) { this.berikut(e); break; } if (this.jarakKe(e, s) > 1.3) this.menuju(e, s.x, s.z, dt, s); else if (e.hp >= e.maks) this.perintahGerak([e], s.x, s.cz + s.S.h + 3); break; }
      case 'panen': this.panen(e, dt); break;
    }
    if (e.halangT === this.tik) this.bongkarHalangan(e, dt);
    if (!e.jln) e.macet = 0;
  }
  // Sejauh mana unit yang menganggur mendatangi lawan. Artileri, yang bertahan di karung pasir, dan jet hanya menembak dari tempatnya.
  // rabun: penjaga di misi menyusup hanya menyadari yang masuk lingkar pandangnya.
  waspada(e) { const S = e.S; return e.rabun || S.min || e.tanam || S.udara === 'jet' ? S.jarak : S.w === 'pikir' ? S.jarak + 2 : max(S.jarak + 4, S.lihat); }
  // Yang diserang memanggil penjaganya dan kawan yang menganggur di dekatnya.
  panggil(s, a) {
    let n = 0; for (const e of this.e.values()) { if (!e.u || !e.S.w || e === s || e.rabun) continue; const p = e.p, jaga = p.k === 'jaga' && this.sekutu(e.o, s.o) && (p.id === s.id || hypot(p.x - s.x, p.z - s.z) < 10); if (!jaga && !(p.k === 'diam' && e.o === s.o && !e.sas && !e.tanam && !e.S.min && e.S.udara !== 'jet' && hypot(e.x - s.x, e.z - s.z) < 8)) continue; if (!this.bisa(e, a) || !this.terlihat(e.o, a)) continue; e.balas = a.id; if (jaga) n++; }
    const W = this.p[s.o].warta; if (n && !(W.bela > this.t)) { W.bela = this.t + 12; this.lapor(s.o, { j: 'bela', x: s.x, z: s.z, n }); }
  }
  sasaranDekat(e, R) { if (!e.S.w) return null; let s = this.e.get(e.sas); if (s && (!this.musuh(e.o, s.o) || !this.bisa(e, s) || this.jarakKe(e, s) > R + this.raih(e, s) - e.S.jarak || e.S.min && this.jarakKe(e, s) < e.S.min || !this.terlihat(e.o, s))) s = null; if (e.pindai <= 0) { e.pindai = .35 + this.rnd() * .15; s = this.e.get(this.cari(e, R)) || null; } e.sas = s?.id || 0; return s; }
  luruskan(e, dt) { if (e.S.tab !== 'inf' && !e.S.udara && this.t - (e.nembak || -9) > 1.2) e.tr = putarKe(e.tr, e.r, 2.5 * dt); }
  mundur(e, s, dt) { const a = atan2(e.x - s.x, e.z - s.z), X = e.x + sin(a) * 3, Z = e.z + cos(a) * 3; if (this.dalam(X, Z) && this.lewat(this.sel(X, Z), this.Lx(e))) this.maju(e, X, Z, dt); }
  berikut(e) { const l = e.p; if (l.ulang) e.q.push({ k: l.k, x: l.x, z: l.z, n: l.n, g: l.g, ulang: 1 }); const q = e.q.shift(); e.sas = 0; e.p = q || { k: e.t === 'panen' && e.p.k !== 'gerak' ? 'panen' : 'diam' }; }
  sampai(e, p, dt) {
    const d = hypot(p.x - e.x, p.z - e.z); if (d < .18 || e.S.udara && d < .5) return true; if (e.macet > 1.3 && d < 2 + Math.sqrt(p.n || 1) * .9 || e.macet > 9) { e.macet = 0; return true; }
    this.menuju(e, p.x, p.z, dt, null, p.g); return false;
  }
  // Mendekati titik. g: petak tujuan bersama satu rombongan.
  menuju(e, x, z, dt, s = null, g = 0) {
    if (e.S.udara) return this.maju(e, x, z, dt); const d = hypot(x - e.x, z - e.z); let k;
    if (s && !s.u) k = this.arahkan(e, this.sel(s.x, s.z)); else if (d < 7 && this.lurus(e.x, e.z, x, z, this.Lx(e))) k = [x, z]; else k = this.arahkan(e, g && d > 9 ? g : this.sel(min(max(x, 1), this.n - 2), min(max(z, 1), this.n - 2)));
    if (!k) { e.macet += dt; return; } if (hypot(k[0] - e.x, k[1] - e.z) < .05) k = [x, z];
    if (e.belok > this.t) { const a = atan2(k[0] - e.x, k[1] - e.z) + e.sisi; k = [e.x + sin(a), e.z + cos(a)]; } else if (e.macet > .9 && !(e.belok > this.t - .8)) { e.belok = this.t + .6; e.sisi = this.rnd() < .5 ? 1.3 : -1.3; }
    this.maju(e, k[0], k[1], dt);
  }
  // Infanteri bertahan di balik karung pasir: tidak bergerak, tapi lebih kuat dan menembak lebih jauh. Perintah jalan membongkarnya.
  tanam(e) { if (e.tanam || !e.S.gali) return; e.tanam = 1; e.Sa = e.S; e.S = bertahan(e.S); e.q = []; e.p = { k: 'diam' }; e.sas = 0; e.cd = max(e.cd, .8); }
  cabut(e) { if (!e.tanam) return; e.tanam = 0; e.S = e.Sa; e.Sa = null; e.kemas = this.t + .7; }
  maju(e, x, z, dt) {
    if (e.tanam) this.cabut(e); if (e.kemas > this.t) return;
    const S = e.S, L = this.Lx(e), J = S.L, a = atan2(x - e.x, z - e.z), d = hypot(x - e.x, z - e.z); e.jln = true; e.beraksi = this.t; const kaki = S.tab === 'inf', bel = kaki ? 12 : S.udara ? 4 : J === 1 ? S.landas ? .8 : 1.7 : 3.6; if (!(S.udara && this.t - (e.nembak || -9) < .8)) e.r = putarKe(e.r, a, bel * dt); if (kaki || S.udara && !(S.putar && this.t - (e.nembak || -9) < 2.5)) e.tr = e.r; else if (this.t - (e.nembak || -9) > 1.2) e.tr += beda(e.r, e.tr) * min(1, dt * 4);
    const b = abs(beda(a, e.r)), v = S.laju * this.lajuKhas(e) * (e.semangat > this.t ? 1.25 : 1) * (kaki || S.udara ? 1 : J ? b > 1 ? .2 : b > .4 ? .6 : 1 : b > 1 ? .08 : b > .4 ? .5 : 1) * (this.peta.jenis[this.sel(e.x, e.z)] === JALAN && !S.udara ? 1.15 : 1) * (e.t === 'panen' && e.muat > 10 ? .85 : 1), l = min(d, v * dt), h = kaki || S.udara ? a : e.r, X = e.x + sin(h) * l, Z = e.z + cos(h) * l, x0 = e.x, z0 = e.z;
    if (S.udara) { e.x = min(max(X, 1), this.n - 1); e.z = min(max(Z, 1), this.n - 1); return; }
    const kini = this.lewat(this.sel(e.x, e.z), L); if (!kini || this.lewat(this.sel(X, Z), L)) { e.x = X; e.z = Z; } else if (this.lewat(this.sel(X, e.z), L)) e.x = X; else if (this.lewat(this.sel(e.x, Z), L)) e.z = Z;
    e.niat = v * dt; e.x0 = x0; e.z0 = z0;
  }
  pisahkan(dt) {
    for (const e of this.e.values()) { if (!e.u || e.S.udara === 'jet') continue; const S = e.S, bx = e.x >> 1, bz = e.z >> 1;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const b = this.ember.get(bx + i + (bz + j) * 256); if (!b) continue; for (const s of b) { if (s.id <= e.id || s.S.udara === 'jet' || !s.S.udara !== !S.udara || S.udara && s.terbang !== e.terbang || this.diAir(s) !== this.diAir(e) || !this.e.has(s.id)) continue; const dx = s.x - e.x, dz = s.z - e.z, R = S.rad + s.S.rad, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
        if (this.musuh(e.o, s.o) && !S.udara) { const [a, k] = S.gilas && s.S.tab === 'inf' && !s.tanam && !s.S.takTergilas ? [e, s] : s.S.gilas && S.tab === 'inf' && !e.tanam && !S.takTergilas ? [s, e] : []; if (a && a.jln) { this.sakiti(k, 9999, a.id, a.o); continue; } }
        if (e.t === 'panen' && s.t === 'panen' && e.o === s.o && (e.p.k === 'panen' && s.p.k === 'panen')) continue;
        const d = Math.sqrt(d2) || .01, l = (R - d) * .5, ux = d2 ? dx / d : this.rnd() - .5, uz = d2 ? dz / d : this.rnd() - .5, be = S.tab === 'inf' ? 1 : 5, bs = s.S.tab === 'inf' ? 1 : 5, k = bs / (be + bs), diamE = !e.jln && s.jln, diamS = !s.jln && e.jln; this.dorong(e, -ux * l * (diamE ? 1.2 : 1) * k * 1.6, -uz * l * k * 1.6); this.dorong(s, ux * l * (1 - k) * 1.6, uz * l * (1 - k) * 1.6);
        if (diamS || diamE) { const q = diamS ? s : e, t = diamS ? 1 : -1; this.dorong(q, -uz * l * .5 * t, ux * l * .5 * t); } } }
      if (e.jln && !S.udara && e.niat) { const g = hypot(e.x - e.x0, e.z - e.z0); e.macet = g < e.niat * .3 ? e.macet + dt : max(0, e.macet - dt * 2); }
    }
  }
  diAir(e) { return !!e.S.laut || !!e.S.amfibi && !this.darat[this.sel(e.x, e.z)]; }
  dorong(e, x, z) { if (e.tanam) return; const X = e.x + x, Z = e.z + z; if (e.S.udara) { e.x = min(max(X, 1), this.n - 1); e.z = min(max(Z, 1), this.n - 1); } else if (this.dalam(X, Z)) { const L = this.Lx(e); if (this.lewat(this.sel(X, Z), L) || !this.lewat(this.sel(e.x, e.z), L)) { e.x = X; e.z = Z; } else if (this.lewat(this.sel(X, e.z), L)) e.x = X; else if (this.lewat(this.sel(e.x, Z), L)) e.z = Z; } }

  rebut(e, s) {
    if (s.S.netral && s.huni || s.S.wilayah || s.S.remeh) { this.berikut(e); return; }
    if (s.o >= 0 && this.sekutu(e.o, s.o)) { if (s.hp >= s.maks) { this.berikut(e); return; } s.hp = s.maks; this.kejadian.push({ j: 'pulih', x: s.x, z: s.z }); }
    else { const lama = s.o; if (lama >= 0) { this.p[lama].milik[s.t]--; this.lapor(lama, { j: 'direbut', t: s.t, x: s.x, z: s.z }); if (s.pad) { for (const id of s.pad) { const j = this.e.get(id); if (j && !j.terbang) this.hancur(j, e.o); else if (j) j.pangkalan = 0; } s.pad.fill(0); } if (s.huni?.length) this.usir(s); this.putusKendali(s); s.asal ??= lama; } s.o = e.o; s.rawat = false; s.titik = null; const p = this.p[e.o]; p.milik[s.t] = (p.milik[s.t] || 0) + 1; this.sifat(s); this.hitungSambung(e.o); this.hitungListrik(e.o); if (lama >= 0) { this.hitungSambung(lama); this.hitungListrik(lama); } this.lapor(e.o, { j: 'merebut', t: s.t, x: s.x, z: s.z }); this.siapkanJurus(e.o, s.t); if (lama >= 0) this.curi(e.o, s, lama); this.kejadian.push({ j: 'ganti', a: s.id }); }
    this.putusKendali(e); this.e.delete(e.id); this.p[e.o].milik[e.t]--; this.kejadian.push({ j: 'masuk', a: e.id });
  }
  // Bangunan rebutan memberi teknologi pembuatnya, dan tetap dimiliki walaupun bangunannya hilang lagi. Pusat riset memberi semua riset lawan yang sudah selesai.
  curi(o, s, lama = -1) {
    const p = this.p[o], k = TEKNO[s.t], n = s.n; if (k && n && n !== p.negara && !p.curi[n]?.has(k)) { (p.curi[n] ||= new Set()).add(k); this.lapor(o, { j: 'curi', n, k }); }
    if (s.t !== 'lab' || lama < 0) return; const l = [...this.p[lama].riset].filter(r => !p.riset.has(r)); if (!l.length) return; for (const r of l) p.riset.add(r); p.antre.riset = p.antre.riset.filter(q => { if (!p.riset.has(q.t)) return true; p.uang += q.bayar; return false; }); this.segarkanSifat(p); this.hitungListrik(o); this.lapor(o, { j: 'cuririset', n: l.length });
  }
  // ---------- truk tambang ----------
  panen(e, dt) {
    const n = this.n, p = e.p;
    if (p.bongkar) { p.bongkar -= dt; if (p.bongkar <= 0) { p.bongkar = 0; const q = this.p[e.o], u = round(e.muat * BAL * (q.mod.uang || 1) * (1 + (p.lebih || 0))); q.uang += u; q.stat.tambang += u; e.muat = 0; p.k2 = 0; } return; }
    if (e.muat >= MUATAN || p.pulang || e.muat && p.habis) {
      let b = this.e.get(p.kilang); if (!b || b.t !== 'kilang' || b.o !== e.o) { b = null; let d = 1e9; for (const s of this.e.values()) if (s.t === 'kilang' && s.o === e.o) { const k = hypot(s.x - e.x, s.z - e.z); if (k < d) { d = k; b = s; } } p.kilang = b?.id || 0; } if (!b) return;
      const [X, Z, hadap] = this.dok(e, b); if (hypot(X - e.x, Z - e.z) < .55 || this.jarakKe(e, b) < .6 && e.macet > 1) { p.pulang = p.habis = false; p.lebih = b.sb || 0; if (e.muat) p.bongkar = 2.6; e.r = hadap; p.kilang = 0; p.dok = null; } else this.menuju(e, X, Z, dt); return;
    }
    const c = this.sel(e.x, e.z); if (p.sel === undefined || !this.min[p.sel]) { if (this.t < (p.tunggu || 0)) return; p.sel = this.cariMineral(e, p.dekat); if (p.sel < 0) { p.sel = undefined; p.tunggu = this.t + 3; if (e.muat) p.habis = true; return; } }
    if (c === p.sel || hypot(p.sel % n + .5 - e.x, (p.sel / n | 0) + .5 - e.z) < .6) { p.gali = (p.gali || 0) + dt; e.gali = this.t; if (p.gali > .42) { p.gali = 0; this.min[p.sel]--; this.minBaru.add(p.sel); e.muat++; p.dekat = p.sel; } } else { this.menuju(e, p.sel % n + .5, (p.sel / n | 0) + .5, dt); if (e.macet > 2.5) { p.sel = undefined; e.macet = 0; p.dekat = undefined; } }
  }
  cariMineral(e, dekat) {
    const n = this.n; let ax = e.x, az = e.z; if (dekat !== undefined) { ax = dekat % n; az = dekat / n | 0; } else for (const s of this.e.values()) if (s.t === 'kilang' && s.o === e.o) { ax = s.x; az = s.z; break; }
    const dipakai = new Set(); for (const s of this.e.values()) if (s.t === 'panen' && s !== e && s.p.sel !== undefined) dipakai.add(s.p.sel); let b = -1, bd = 1e9; const d = this.medan(this.sel(e.x, e.z), e.u ? this.Lx(e) : e.S.L).d;
    for (let i = 0; i < n * n; i++) if (this.min[i] && this.lewat(i, e.u ? this.Lx(e) : 0) && !dipakai.has(i) && d[i] < JAUH) { const k = hypot(i % n - ax, (i / n | 0) - az) - this.min[i] * .06; if (k < bd) { bd = k; b = i; } } return b;
  }
  // ---------- perintah pemain ----------
  perintahGerak(us, x, z, k = 'gerak', antre = false) {
    if (!us.length) return; x = min(max(x, 1.5), this.n - 1.5); z = min(max(z, 1.5), this.n - 1.5); const n = this.n, darat = us.filter(e => !e.S.udara && !e.S.L), Lt = us[0] ? this.Lx(us[0]) & ~3 : 0, kapal = us.filter(e => e.S.laut), udara = us.filter(e => e.S.udara), beri = (e, o) => { if (antre && e.p.k !== 'diam') e.q.push(o); else { e.q = []; e.p = o; e.macet = 0; if (k !== 'gerak') e.sas = 0; } };
    udara.forEach((e, i) => { const a = i * 2.4, r = i ? .95 * Math.sqrt(i) : 0; beri(e, { k, x: x + cos(a) * r, z: z + sin(a) * r, n: udara.length }); }); this.bagiTempat(kapal, x, z, k, 1 | Lt, beri); this.bagiTempat(darat, x, z, k, Lt, beri); this.bagiTempat(us.filter(e => e.S.amfibi), x, z, k, 2 | Lt, beri);
  }
  bagiTempat(darat, x, z, k, L, beri) {
    if (!darat.length) return; const n = this.n;
    let c = [floor(x), floor(z)]; const d = this.medan(this.sel(darat[0].x, darat[0].z), L).d, capai = (X, Z) => d[Z * n + X] < JAUH; if (!this.lewat(c[1] * n + c[0], L) || !capai(...c)) { if (this.adaTembok && (L & 3) !== 1 && this.medan(this.sel(darat[0].x, darat[0].z), L | 256).d[c[1] * n + c[0]] < JAUH) { for (const e of darat) beri(e, { k, x, z, g: c[1] * n + c[0], n: darat.length }); return; } c = this.petakKosong(x, z, (L & 3) === 1 ? 70 : 40, capai, L) || c; } const g = c[1] * n + c[0];
    if (darat.length === 1) return beri(darat[0], { k, x: c[0] === floor(x) && c[1] === floor(z) ? x : c[0] + .5, z: c[0] === floor(x) && c[1] === floor(z) ? z : c[1] + .5, g, n: 1 });
    // Tempat berhenti dibagi melingkar dari titik tujuan: kendaraan satu petak, infanteri empat per petak.
    const urut = darat.sort((a, b) => (a.S.jarak || 99) - (b.S.jarak || 99) || hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z)), petak = []; for (let r = 0; r < 24 && petak.length < urut.length * 1.3 + 2; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (max(abs(i), abs(j)) === r && !((L & 3) === 1 && (i & 1 || j & 1))) { const X = c[0] + i, Z = c[1] + j; if (this.dalam(X, Z) && this.lewat(Z * n + X, L) && capai(X, Z)) petak.push([X, Z, hypot(i, j)]); } petak.sort((a, b) => a[2] - b[2]);
    let q = 0, kaki = 0; for (const e of urut) { if (e.S.tab === 'inf') { const s = petak[min(petak.length - 1, q)] || c; beri(e, { k, x: s[0] + .28 + (kaki & 1) * .44, z: s[1] + .28 + (kaki >> 1) * .44, g, n: urut.length }); if (++kaki > 3) { kaki = 0; q++; } } else { if (kaki) { kaki = 0; q++; } const s = petak[min(petak.length - 1, q++)] || c; beri(e, { k, x: s[0] + .5, z: s[1] + .5, g, n: urut.length }); } }
  }
  perintah(o, m) {
    const p = this.p[o]; if (!p || p.kalah || this.selesai || !m || typeof m !== 'object') return; const angka = v => typeof v === 'number' && Number.isFinite(v), x = m.x, z = m.z, titik = angka(x) && angka(z) && x >= 0 && z >= 0 && x < this.n && z < this.n;
    const us = Array.isArray(m.id) ? [...new Set(m.id.slice(0, 400))].map(i => this.e.get(i)).filter(e => e && e.u && e.o === o) : [], bs = Array.isArray(m.id) ? m.id.slice(0, 200).map(i => this.e.get(i)).filter(e => e && !e.u && e.o === o && (e.S.senj || e.huni)) : [], s = this.e.get(m.s), beri = (e, q) => { if (m.a && e.p.k !== 'diam') e.q.push(q); else { e.q = []; e.p = q; e.macet = 0; } };
    switch (m.c) {
      case 'gerak': if (titik) this.perintahGerak(us, x, z, 'gerak', !!m.a); break;
      case 'sapu': if (titik) { this.perintahGerak(us.filter(e => e.S.w), x, z, 'sapu', !!m.a); this.perintahGerak(us.filter(e => !e.S.w), x, z, 'gerak', !!m.a); } break;
      case 'serang': if (!s || !m.paksa && this.sekutu(o, s.o) || !this.terlihat(o, s) && s.u) break; for (const b of bs) if (b !== s) { b.tuju = { id: s.id, paksa: m.paksa ? 1 : 0 }; b.sas = 0; } for (const e of us) { if (e.t === 'tek' && !s.u && !(s.S.netral && s.huni)) beri(e, { k: 'rebut', id: s.id }); else if (this.bisa(e, s) || m.paksa && e.S.w || e.S.c4 && !s.u) beri(e, { k: 'serang', id: s.id, paksa: m.paksa ? 1 : 0 }); else if (!m.a && !e.S.kendali) this.perintahGerak([e], s.x, s.z, 'gerak'); } break;
      case 'huni': { const l = us.filter(e => this.bisaHuni(e, s)); for (const e of l) beri(e, { k: 'huni', id: s.id }); if (l.length && s.S.bawa && s.o === o && !m.a) this.jemput(s, l); break; }
      case 'tanam': { const l = us.filter(e => e.S.gali), semua = l.every(e => e.tanam); for (const e of l) if (semua) this.cabut(e); else this.tanam(e); break; }
      case 'jago': for (const e of us) if (e.S.jago) this.jago(e, titik ? x : e.x, titik ? z : e.z); break;
      case 'riset': case 'batalriset': case 'doktrin': this.perintahRiset(p, m); break;
      case 'alatjembatan': if (Number.isInteger(m.n) && this.jembatan[m.n]) this.alatJembatan(o, m.n); break;
      case 'jembatan': if (Number.isInteger(m.n) && this.perluPerbaikan(m.n)) for (const e of us) if (e.t === 'tek' || e.t === 'mcv') beri(e, { k: 'jembatan', n: m.n, x: this.jembatan[m.n].x, z: this.jembatan[m.n].z }); break;
      case 'rebut': if (s && !s.u) for (const e of us) if (e.t === 'tek') beri(e, { k: 'rebut', id: s.id }); break;
      case 'paksa': if (titik) for (const b of bs) b.tuju = { x, z }; if (titik) for (const e of us) if (e.S.w) beri(e, { k: 'paksa', x, z, pohon: this.peta.jenis[this.sel(x, z)] === HUTAN ? this.sel(x, z) : 0 }); break;
      case 'henti': for (const b of bs) { b.tuju = null; b.sas = 0; } for (const e of us) { e.q = []; e.sas = 0; e.p = { k: e.S.udara === 'jet' && e.terbang ? 'pulang' : 'diam' }; } break;
      case 'jaga': { const q = s && this.sekutu(o, s.o) && !(s.S.netral && s.o < 0) ? s : null; for (const e of us) if (e !== q && e.S.udara !== 'jet') beri(e, { k: 'jaga', id: q?.id || 0, x: titik ? x : e.x, z: titik ? z : e.z }); break; }
      // Patroli: titik-titiknya dilalui berulang-ulang. Yang bersenjata melawan siapa pun yang ditemui di jalan.
      case 'ronda': { const l = (Array.isArray(m.l) ? m.l.slice(0, 24) : []).filter(q => Array.isArray(q) && angka(q[0]) && angka(q[1]) && q[0] >= 0 && q[1] >= 0 && q[0] < this.n && q[1] < this.n); if (l.length < 2) break; const w = us.filter(e => e.S.w), t = us.filter(e => !e.S.w); l.forEach(([a, b], i) => { this.perintahGerak(w, a, b, 'sapu', i > 0); this.perintahGerak(t, a, b, 'gerak', i > 0); }); for (const e of us) for (const q of [e.p, ...e.q]) q.ulang = 1; break; }
      case 'lihat': p.lihat = Array.isArray(m.id) ? m.id.slice(0, 80).filter(Number.isInteger) : []; break;
      case 'ikut': if (s && s.u) for (const e of us) if (e !== s) beri(e, { k: 'ikut', id: s.id }); break;
      case 'sebar': for (const e of us) { const a = this.rnd() * 6.283, r = 1.5 + this.rnd() * 1.5; this.perintahGerak([e], e.x + cos(a) * r, e.z + sin(a) * r); } break;
      case 'panen': if (titik) for (const e of us) if (e.t === 'panen') { e.q = []; const i = this.sel(x, z); e.p = { k: 'panen', sel: this.min[i] ? i : undefined, dekat: i }; } break;
      case 'setor': if (s?.t === 'kilang' && s.o === o) for (const e of us) if (e.t === 'panen') { e.q = []; e.p = { k: 'panen', pulang: true, kilang: s.id }; } break;
      case 'bengkel': if (s?.t === 'galangan' && this.sekutu(o, s.o)) this.perintahGerak(us.filter(e => e.S.laut), s.x, s.z, 'gerak', !!m.a); if (s?.t === 'bengkel' && this.sekutu(o, s.o)) for (const e of us) if (e.S.tab === 'veh' && !e.S.udara) beri(e, { k: 'bengkel', id: s.id }); break;
      case 'pulang': { const l = s?.pad && s.o === o ? s : null; for (const e of us) if (e.S.udara === 'jet') { let pindah = 0; if (l && e.pangkalan !== l.id) { const k = l.pad.indexOf(0); if (k >= 0) { this.parkir(e, l, k); pindah = 1; } else this.lapor(o, { j: 'pad' }); } e.q = []; if (e.terbang) e.p = { k: 'pulang' }; else if (pindah) { const b = this.landasan(l); e.p = { k: 'gerak', x: min(max(b.x - sin(b.r) * 5, 2), this.n - 2), z: min(max(b.z - cos(b.r) * 5, 2), this.n - 2), putar: 7.5 }; e.amu = max(1, e.amu); if (e.S.vtol) { e.terbang = true; e.v = 0; } else { e.terbang = true; e.lurus = this.t + .5; e.v = 3; } } } break; }
      case 'buka': for (const e of us) if (e.t === 'mcv') this.bukaMarkas(e); else if (e.huni?.length) { if (e.S.bawa || m.a) beri(e, { k: 'turun' }); else this.usir(e); } if (s?.huni?.length && s.o === o) this.usir(s); if (this.opsi.lipat && s && !s.u && s.t === 'markas' && s.o === o) this.lipat(s); break;
      case 'bikin': { const q = this.uraikan(o, m.b); if (!q) break; const [t, n, S] = q; if (!this.boleh(o, t, n)) break; const a = p.antre[S.tab], baru = () => ({ t, ...(n && { n }), maju: 0, bayar: 0 }), sama = i => i.t === t && (i.n || '') === n; if (S.tab === 'bld' || S.tab === 'def') { if (a.length) { if (sama(a[0]) && a[0].tahan) a[0].tahan = false; break; } if (this.penuh(o, t, n)) break; a.push(baru()); } else { const d = a.find(i => sama(i) && i.tahan); if (d) { d.tahan = false; break; } for (let i = 0; i < (m.n === 5 ? 5 : 1); i++) if (a.length < 40 && !this.penuh(o, t, n)) a.push(baru()); } break; }
      case 'batal': { const q = this.uraikan(o, m.b), a = q && p.antre[q[2].tab]; if (!a) break; let i = a.length - 1; while (i >= 0 && (a[i].t !== q[0] || (a[i].n || '') !== q[1])) i--; if (i < 0) break; if (!a[i].tahan && !a[i].siap && a[i].maju > 0) a[i].tahan = true; else { p.uang += a[i].bayar; a.splice(i, 1); } break; }
      case 'pasang': { if (!Number.isInteger(x) || !Number.isInteger(z) || !this.uraikan(o, m.b)) break; const [t, n, S] = this.uraikan(o, m.b), a = p.antre[S.tab]; if (!BANGUNAN[t] || !a?.[0]?.siap || a[0].t !== t || (a[0].n || '') !== n) break; if (!this.bisaPasang(o, t, x, z) && !S.garis) { this.lapor(o, { j: 'takbisa' }); break; }
        if (S.garis) { let j = 0; const harga = S.harga * (1 - (p.negeri?.murah.def || 0)); for (const q of [[x, z], ...(Array.isArray(m.l) ? m.l.slice(0, S.garis - 1) : [])]) { if (!Array.isArray(q) || !Number.isInteger(q[0]) || !Number.isInteger(q[1]) || !this.bisaPasang(o, t, q[0], q[1])) continue; if (j && p.uang < harga) { this.lapor(o, { j: 'dana' }); break; } if (j) p.uang -= harga; j++; this.pasang(o, t, q[0], q[1], n); } if (!j) { this.lapor(o, { j: 'takbisa' }); break; } a.shift(); break; }
        a.shift(); this.pasang(o, t, x, z, n); break; }
      case 'perbaiki': if (s && !s.u && s.o === o) s.rawat = !s.rawat && s.hp < s.maks; break;
      case 'jual': if (s && !s.u && s.o === o && !s.S.netral) { if (s.t === 'markas' && p.kalah) break; p.uang += round(s.S.harga * .5 * s.hp / s.maks); this.e.delete(s.id); p.milik[s.t]--; for (const id of s.pad || []) { const j = this.e.get(id); if (j) { j.pangkalan = 0; if (!j.terbang) { j.terbang = true; j.fase = 0; j.v = 2; } j.p = { k: 'pulang' }; } } this.bersihkan(s); if (s.huni?.length) this.usir(s); this.kejadian.push({ j: 'jual', a: s.id, t: s.t, x: s.x, z: s.z }); if (s.t === 'markas' || s.S.harga >= 1000) for (let i = 0; i < 3; i++) this.tambahUnit('inf', o, s.x + i * .5 - .5, s.z); } break;
      case 'titik': if (s && !s.u && s.o === o && titik && PABRIK.includes(s.t)) s.titik = [x, z]; break;
      case 'utama': if (s && !s.u && s.o === o && [...PABRIK, 'silo'].includes(s.t)) p.utama[s.t] = p.utama[s.t] === s.id ? 0 : s.id; break;
      case 'jurus': if (titik && typeof m.j === 'string' && Object.hasOwn(JURUS, m.j)) this.jurus(o, m.j, x, z); break;
      case 'kirimuang': case 'beri': case 'minta': case 'jawab': this.perintahBantu(o, m, us, titik); break;
      case 'suar': if (titik && !(p.suarLagi > this.t)) { p.suarLagi = this.t + 1; for (const q of this.p) if (q.tim === p.tim) this.lapor(q.no, { j: 'suar', x, z, o }); } break;
      case 'menyerah': this.kalahkan(p); this.cekMenang(); break;
    }
  }
  // 'mbt@ru' jadi [jenis, negara, nilai]. Negara sendiri ditulis kosong.
  uraikan(o, b) { if (typeof b !== 'string') return null; let [t, n] = pecah(b); if (!(Object.hasOwn(PERAN, t) || Object.hasOwn(BANGUNAN, t)) || n && !Object.hasOwn(NEGARA, n)) return null; if (n === this.p[o].negara) n = ''; return [t, n, apa(n || this.p[o].negara, t)]; }
  // Superweapon mengikuti pembuat fasilitasnya. Kalau punya beberapa, yang dijadikan utama yang dipakai.
  siloDari(o) { const u = this.e.get(this.p[o].utama.silo); if (u?.t === 'silo' && u.o === o) return u; for (const e of this.e.values()) if (e.t === 'silo' && e.o === o) return e; return null; }
  jurusNeg(o, j) { return j === 'rudal' && this.siloDari(o)?.n || this.p[o].negara; }
  siapkanJurus(o, t) { const p = this.p[o]; for (const [j, J] of Object.entries(JURUS)) if (J.syarat === t && !p.jurus[j]) p.jurus[j] = this.t + jurusDari(this.jurusNeg(o, j), j, p.jenderal).jeda * (j === 'rudal' ? 1 : .4); }
  pasang(o, t, x, z, n = '') { const e = this.tambahBangunan(t, o, x, z, n); if (t === 'silo') this.lapor(-1, { j: 'fasilitas', o, x: e.x, z: e.z, n: e.n }); this.kejadian.push({ j: 'pasang', x: e.x, z: e.z }); if (t === 'kilang') { const m = this.cariMineral(e), N = this.n, [X, Z, r] = this.dok({ x: m < 0 ? e.x : m % N, z: m < 0 ? 1e4 : m / N, p: {}, S: apa(e.n, 'panen') }, e), c = this.petakKosong(X, Z, 8); if (c) this.tambahUnit('panen', o, c[0] + .5, c[1] + .5, r + PI, n); } this.siapkanJurus(o, t); return e; }
  bukaMarkas(e) { const x = round(e.x - 2), z = round(e.z - 2), n = this.n; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const c = (z + j) * n + x + i; if (!this.dalam(x + i, z + j) || !this.lewat(c) || this.min[c]) { this.lapor(e.o, { j: 'takbisa' }); return false; } } this.putusKendali(e); this.e.delete(e.id); this.p[e.o].milik.mcv--; this.kejadian.push({ j: 'masuk', a: e.id }); const b = this.pasang(e.o, 'markas', x, z, e.n); this.curi(e.o, b); b.hp = max(200, b.maks * e.hp / e.maks); return b; }
  lipat(s) { this.e.delete(s.id); const p = this.p[s.o]; p.milik.markas--; this.bersihkan(s); this.kejadian.push({ j: 'jual', a: s.id, t: s.t, x: s.x, z: s.z }); const e = this.tambahUnit('mcv', s.o, s.x, s.z, PI / 4, s.n); e.hp = e.maks * s.hp / s.maks; }
  jurus(o, j, x, z) {
    const p = this.p[o], J = jurusDari(this.jurusNeg(o, j), j, p.jenderal); if (j === 'jenderal' && !p.jenderal || !this.punya(o, J.syarat) || !(p.jurus[j] <= this.t) || j === 'rudal' && this.kurang(o)) return false; const sb = j === 'rudal' && this.siloDari(o)?.sb || 0; p.jurus[j] = this.t + J.jeda / (1 + sb); if (j === 'jenderal') this.kuasa(o, J, x, z);
    if (j === 'pindai') { this.sorot.push({ tim: p.tim, x, z, r: J.rad, sampai: this.t + 10 }); this.hitungLihat(); for (const q of this.p) if (q.tim === p.tim) this.lapor(q.no, { j: 'pindai', x, z, r: J.rad }); }
    if (j === 'payung') { const cara = { ov: 1, nx: 2 }[p.negara] || 0; this.kejadian.push({ j: 'payung', x, z, o }); this.nanti.push({ t: this.t + 4, f: () => { if (p.kalah) return; for (let i = 0; i < 7; i++) { const c = this.petakKosong(x + (this.rnd() - .5) * 4, z + (this.rnd() - .5) * 4, 10); if (c) { const e = this.tambahUnit(i < 5 ? 'inf' : 'at', o, c[0] + .3 + this.rnd() * .4, c[1] + .3 + this.rnd() * .4); this.kejadian.push({ j: 'terjun', a: e.id, x: e.x, z: e.z, k: cara }); } } } }); }
    if (j === 'rudal') this.pamungkas(o, J, x, z);
    return true;
  }

  // Superweapon: semua ledakannya dijadwalkan di sini. Tiap ledakan diumumkan sebentar sebelum kena supaya klien bisa menggambar yang datang.
  pamungkas(o, K, x, z) {
    const s = (K.diam ? [...this.e.values()].find(e => e.t === 'markas' && e.o === o) : this.siloDari(o)) || { x, z: z + 20 }, arah = atan2(x - s.x, z - s.z), jadwal = (t, f) => this.nanti.push({ t: this.t + t, f }), acak = () => { const a = this.rnd() * 2 * PI, k = Math.sqrt(this.rnd()) * K.rad; return [x + sin(a) * k, z + cos(a) * k]; };
    if (!K.diam) this.lapor(-1, { j: 'rudal', o, x, z, X: s.x, Z: s.z, l: K.tunda, k: K.jenis, r: K.rad, n: s.n });
    // Pemakai dan timnya melihat sasaran selama serangan berlangsung.
    const panjang = (K.lama && K.jenis !== 'emp' ? K.lama : (K.n || 1) * (K.sela || .14)) + 4, tim = this.p[o].tim; jadwal(max(0, K.tunda - 2), () => { this.sorot.push({ tim, x, z, r: K.rad + 4, sampai: this.t + panjang }); this.hitungLihat(); for (const q of this.p) if (q.tim === tim) this.lapor(q.no, { j: 'pindai', x, z, r: K.rad + 4, l: panjang }); });
    const gejala = (l, q) => this.kejadian.push({ j: 'gejala', k: K.jenis, x, z, r: K.rad, l, X: s.x, Z: s.z, h: round(arah * 1000) / 1000, ...q }), denyut = (dari, lama, sela, f) => { for (let i = 0, n = round(lama / sela); i < n; i++) jadwal(dari + i * sela, () => f(i / n, i)); };
    const area = (r, f) => { for (const e of [...this.e.values()]) if (!e.terbang) { const d = this.jarakKe({ x, z }, e); if (d < r) f(e, d / r); } }, bum = (a, b, r, d) => this.ledakan(a, b, r, d, null, o, 0, true);
    switch (K.jenis) {
      case 'sonik': for (let i = 0; i < K.n; i++) jadwal(K.tunda + i * K.sela, () => { gejala(1.3, { n: i }); this.rusakPohon(x, z, K.rad, 50); area(K.rad, (e, d) => this.sakiti(e, K.dmg * (e.u ? .5 : 1) * (1.15 - .45 * d), 0, o)); }); return;
      case 'gempa': jadwal(K.tunda - .3, () => gejala(K.lama + .3)); denyut(K.tunda, K.lama, .5, () => { this.rusakPohon(x, z, K.rad, 14); area(K.rad, (e, d) => this.sakiti(e, K.dmg * (e.u ? e.S.tab === 'inf' ? .15 : .55 : 1) * (1.1 - .4 * d), 0, o)); }); return;
      case 'gravitasi': jadwal(K.tunda, () => gejala(K.lama)); denyut(K.tunda, K.lama, .1, (u, i) => { for (const e of [...this.e.values()]) { if (!e.u || e.S.udara === 'jet') continue; const dx = x - e.x, dz = z - e.z, d = hypot(dx, dz); if (d > K.rad) continue; if (d < 1) this.sakiti(e, 26, 0, o); else { const v = .1 * (1.4 + 2.6 * (1 - d / K.rad)); this.dorong(e, dx / d * v, dz / d * v); } } if (i % 5 === 0) area(K.rad, (e, d) => { if (!e.u) this.sakiti(e, 26 * (1 - .5 * d), 0, o); }); }); jadwal(K.tunda + K.lama, () => { this.kejadian.push({ j: 'ledak', x, z, r: K.r, k: 'gravitasi' }); bum(x, z, K.r, K.dmg); }); return;
      case 'surya': jadwal(K.tunda - 1, () => gejala(K.lama + 1)); denyut(K.tunda, K.lama, .2, u => bum(...jalurBencana('surya', x, z, K.rad, arah, u), K.r, K.dmg)); return;
      case 'tornado': jadwal(K.tunda - 1, () => gejala(K.lama + 1)); denyut(K.tunda, K.lama, .2, u => { const [a, b] = jalurBencana('tornado', x, z, K.rad, arah, u); for (const e of this.e.values()) if (e.u && e.S.udara !== 'jet') { const dx = a - e.x, dz = b - e.z, d = hypot(dx, dz); if (d < 3.4 && d > .5) this.dorong(e, (dx - dz * .8) / d * .34, (dz + dx * .8) / d * .34); } bum(a, b, K.r, K.dmg); }); return;
      case 'trisula': jadwal(K.tunda - .6, () => gejala(K.lama + .6)); denyut(K.tunda, K.lama, .16, u => { for (let i = 0; i < 3; i++) bum(...jalurBencana('trisula', x, z, K.rad, arah, u, i), K.r, K.dmg); }); jadwal(K.tunda + K.lama, () => { this.kejadian.push({ j: 'ledak', x, z, r: K.akhir[0], k: 'trisula' }); bum(x, z, ...K.akhir); }); return;
      case 'termo': jadwal(K.tunda - 2.4, () => gejala(K.lama + 2.4)); jadwal(K.tunda, () => { this.kejadian.push({ j: 'ledak', x, z, r: K.rad, k: 'termo' }); bum(x, z, K.rad, K.dmg); }); denyut(K.tunda + .5, K.lama - .5, .5, () => bum(x, z, K.rad, K.bakar)); return;
      case 'vulkan': jadwal(K.tunda - 1.4, () => gejala(K.lama + 1.4)); denyut(K.tunda, K.lama, .4, () => bum(x, z, ...K.inti)); for (let i = 0; i < K.n; i++) jadwal(K.tunda + i * (K.lama - 1.4) / K.n, () => { const [a, b] = acak(); this.kejadian.push({ j: 'datang', k: 'lava', a: 0, x: a, z: b, X: x, Z: z, l: 1.3, b: 0 }); jadwal(1.3, () => { this.kejadian.push({ j: 'ledak', x: a, z: b, r: K.r, k: 'lava' }); bum(a, b, K.r, K.dmg); }); }); return;
      case 'bor': gejala(K.tunda); break;
      case 'petir': jadwal(K.tunda - 1.6, () => gejala(1.6 + K.n * K.sela)); break;
    }
    if (K.jenis === 'emp') return jadwal(K.tunda, () => { const id = []; for (const e of this.e.values()) if (e.o >= 0 && !this.sekutu(o, e.o) && !e.S.wilayah && this.jarakKe({ x, z }, e) < K.rad) { e.emp = this.t + K.lama; e.per = 0; if (e.u) { e.jalur = null; } id.push(e.id); } this.kejadian.push({ j: 'emp', x, z, r: K.rad, l: K.lama, id }); for (const p of this.p) this.hitungListrik(p.no); });
    if (K.jenis === 'bala') return jadwal(K.tunda, () => { if (this.p[o].kalah) return; for (const [t, n] of Object.entries(K.isi)) for (let i = 0; i < n; i++) { const [a, b] = acak(), c = this.petakKosong(a, b, 12); if (c) { const e = this.tambahUnit(t, o, c[0] + .5, c[1] + .5); this.kejadian.push({ j: 'terjun', a: e.id, x: e.x, z: e.z }); } } });
    // Dominasi: unit lawan berpindah pihak selamanya. Yang kebal dan pesawat bersayap tidak kena.
    if (K.jenis === 'dominasi') return jadwal(K.tunda, () => { if (this.p[o].kalah) return; const id = []; for (const e of [...this.e.values()]) { if (e.o < 0 || !this.musuh(o, e.o) || this.jarakKe({ x, z }, e) > K.rad) continue; if (!e.u) { this.sakiti(e, K.dmg, 0, o); continue; } if (e.S.kebal || e.S.udara === 'jet') continue; this.putusKendali(e); this.pindah(e, o); id.push(e.id); } this.kejadian.push({ j: 'dominasi', x, z, r: K.rad, id }); });
    // Sinar kapal induk: berputar dari tengah ke luar. Klien menghitung lintasan yang sama dari n, sela, dan rad.
    if (K.jenis === 'sinar') { jadwal(K.tunda - 3, () => this.kejadian.push({ j: 'induk', x, z, r: K.rad, l: 3, k: K.n * K.sela, n: K.n })); for (let i = 0; i < K.n; i++) jadwal(K.tunda + i * K.sela, () => { const a = i * .8, q = K.rad * Math.sqrt(i / K.n); this.ledakan(x + sin(a) * q, z + cos(a) * q, K.r, K.dmg, null, o, 0, true); }); return; }
    const buru = K.jenis === 'jelajah' || K.jenis === 'pandu' || K.jenis === 'kawanan' || K.jenis === 'rel' || K.jenis === 'tongkat' || K.jenis === 'bor', awal = { hulu: .9, bom: .7, jelajah: 1.4, pandu: .5, kawanan: 2, rel: .12, hujan: .6, tongkat: .5, bor: 1.3, petir: .1, meteor: 1.1 }[K.jenis], rata = !buru, kena = new Map();
    const pilih = () => { let k = null, bn = -1; for (const e of this.e.values()) { if (e.o < 0 || this.sekutu(o, e.o) || e.terbang || K.bangunan && e.u || this.jarakKe({ x, z }, e) > K.rad) continue; const sudah = kena.get(e.id) || 0, sisa = e.hp - sudah; if (sisa <= 0 && this.rnd() < .9) continue; const v = K.jenis === 'rel' ? e.hp : K.jenis === 'pandu' || K.jenis === 'petir' || K.jenis === 'kawanan' && !K.besar ? this.rnd() : K.besar ? (e.S.w && e.u || e.S.senj ? 3000 : 0) + e.S.harga : e.S.harga; if (v > bn) { bn = v; k = e; } } if (k) kena.set(k.id, (kena.get(k.id) || 0) + K.dmg); return k; };
    for (let i = 0; i < K.n; i++) { const t = K.tunda + i * (K.sela || (K.jenis === 'bom' ? .14 : 0)); let X = x, Z = z, id = 0; if (K.jenis === 'bom') { const d = (i / (K.n - 1) - .5) * K.pj; X = x + sin(arah) * d; Z = z + cos(arah) * d; } else if (K.petak) { X = x + (i & 1 ? 1.9 : -1.9); Z = z + (i & 2 ? 1.9 : -1.9); } else if (K.n > 1 && !buru) { if (K.jenis === 'hulu') { const a = i * 2 * PI / (K.n - 1) + arah; X = i ? x + sin(a) * (K.rad - K.r * .8) : x; Z = i ? z + cos(a) * (K.rad - K.r * .8) : z; } else [X, Z] = acak(); }
      jadwal(t - awal, () => { if (buru || K.jenis === 'petir' && this.rnd() < .6) { const e = pilih(); if (e) { X = e.u ? e.x : max(e.cx, min(e.cx + e.S.w, e.x + (this.rnd() - .5) * e.S.w)); Z = e.u ? e.z : max(e.cz, min(e.cz + e.S.h, e.z + (this.rnd() - .5) * e.S.h)); id = e.id; } else [X, Z] = acak(); } this.kejadian.push({ j: 'datang', k: K.jenis, a: id, x: X, z: Z, X: s.x, Z: s.z, l: awal, b: K.besar ? 1 : 0 }); });
      jadwal(t, () => { const e = this.e.get(id); if (e?.u) { X = e.x; Z = e.z; } this.kejadian.push({ j: 'ledak', x: X, z: Z, r: K.r, k: K.jenis }); if (K.n === 1 || rata) this.ledakan(X, Z, K.r, K.dmg, null, o, 0, true); else { if (e) this.sakiti(e, K.dmg, 0, o); this.ledakan(X, Z, K.r, K.dmg * .35, null, o, 0); } if (K.susul) { const [r, d] = K.susul; jadwal(.7, () => { this.kejadian.push({ j: 'ledak', x: X, z: Z, r: 2 }); this.ledakan(X, Z, r, d, null, o, 0, true); }); } }); }
  }

  // ---------- kabar untuk klien ----------
  data(e) { return e.u ? [e.id, e.t, e.o, round(e.x * 256), round(e.z * 256), sudut(e.r), arahB(e), hp8(e), this.tanda(e), ...this.asal(e)] : [e.id, e.t, e.o, e.cx, e.cz, round((this.t - e.jadi) * 10) / 10, sudut(e.tr), hp8(e), this.tanda(e), ...this.asal(e)]; }
  // Pemilik asal (yang dikuasai atau direbut) dan nomor negara pembuatnya, hanya kalau berbeda dari pemiliknya.
  asal(e) { const a = e.asal >= 0 && e.asal !== e.o ? e.asal : -1; return e.o >= 0 && e.n && e.n !== this.p[e.o].negara ? [a, DAFTAR_NEGARA.indexOf(e.n)] : a >= 0 ? [a] : []; }
  gerbangBuka(e) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const u of this.ember.get((e.x >> 1) + i + ((e.z >> 1) + j) * 256) || []) if ( !u.S.udara && this.sekutu(u.o, e.o) && abs(u.x - e.x) < 1.25 && abs(u.z - e.z) < 1.25) return true; return false; }
  tanda(e) { return (e.jln ? 1 : 0) | (this.t - (e.nembak ?? -9) < .3 ? 2 : 0) | e.vet << 2 | (e.terbang ? 16 : 0) | (e.rawat || this.t - (e.dirawat ?? -9) < 1.2 ? 32 : 0) | (e.u ? (e.S.siluman || e.S.rimba || e.au?.bayang && this.au(e, 'bayang') === 2) && this.p.every(q => q.kalah || q.tim === this.p[e.o].tim || this.samar(e, q.tim)) || e.muat > 0 || e.S.amunisi && e.amu > 0 ? 64 : 0 : e.t === 'gerbang' ? this.gerbangBuka(e) ? 64 : 0 : e.o >= 0 && this.kurang(e.o) ? 64 : 0) | (e.tanam || this.t - (e.gali ?? -9) < .3 ? 128 : 0); }
  // Hanya yang terlihat oleh pemain itu yang dikirim. Bangunan musuh yang pernah terlihat tetap diingat klien sampai tempatnya terlihat lagi.
  kabar(o, semua = false) {
    const p = this.p[o] || { tahu: this.tahuPenonton ||= new Map(), kalah: true, no: -1, tim: -1 }, buka = semua || this.intip || p.kalah || !!this.selesai, v = this.vis.get(p.tim), n = this.n, baru = [], hilang = [], ubah = [];
    const tampak = (x, z) => buka || v && v[floor(min(max(z, 0), n - 1)) * n + floor(min(max(x, 0), n - 1))] > 0;
    for (const e of this.e.values()) { const l = e.o >= 0 && p.no >= 0 && this.p[e.o].tim === p.tim || tampak(e.x, e.z) && (buka || !this.samar(e, p.tim)) || !e.u && !e.S.ranjau && !e.S.siluman && (tampak(e.cx, e.cz) || tampak(e.cx + e.S.w - .1, e.cz + e.S.h - .1)); const k = p.tahu.get(e.id); if (!l) { if (k && (e.u || e.S.ranjau || e.S.siluman)) { p.tahu.delete(e.id); hilang.push(e.id); } continue; }
      if (!k || k.t !== e.t || k.o !== e.o) { baru.push(this.data(e)); p.tahu.set(e.id, { t: e.t, o: e.o, x: e.x, z: e.z, s: 0 }); continue; }
      const X = round(e.x * 256), Z = round(e.z * 256), r = sudut(e.r), tr = arahB(e), h = hp8(e), f = this.tanda(e), s = X * 7 + Z * 65537 + r * 31 + tr * 1009 + h * 100003 + f * 1000003; if (s !== k.s) { k.s = s; ubah.push(e.id, X, Z, r, tr, h, f); } k.x = e.x; k.z = e.z; }
    for (const [id, k] of p.tahu) if (!this.e.has(id) && (!BANGUNAN[k.t] || k.o === p.no || tampak(k.x, k.z))) { p.tahu.delete(id); hilang.push(id); }
    const b = Buffer.allocUnsafe(9 + ubah.length / 7 * 10); b[0] = 1; b.writeDoubleLE(this.t, 1); for (let i = 0, q = 9; i < ubah.length; i += 7, q += 10) { b.writeUInt16LE(ubah[i], q); b.writeUInt16LE(ubah[i + 1], q + 2); b.writeUInt16LE(ubah[i + 2], q + 4); b[q + 6] = ubah[i + 3]; b[q + 7] = ubah[i + 4]; b[q + 8] = ubah[i + 5]; b[q + 9] = ubah[i + 6]; }
    const ev = this.kejadian.filter(k => k.ke === undefined ? tampak(k.x ?? -1, k.z ?? -1) || k.X !== undefined && tampak(k.X, k.Z) || k.j === 'mati' && k.o === p.no || k.a && k.x === undefined && p.tahu.has(k.a) : k.ke === -1 || k.ke === p.no).map(({ ke, ...k }) => { for (const q of ['x', 'z', 'X', 'Z', 'l', 'm', 'r']) if (typeof k[q] === 'number') k[q] = round(k[q] * 100) / 100; return k; });
    const tmb = []; for (const i of this.minBaru) tmb.push(i, this.min[i]);
    return { bin: b, js: baru.length || hilang.length || ev.length || tmb.length || this.tumbang.length ? { t: 'k', w: this.t, ...(baru.length && { b: baru }), ...(hilang.length && { h: hilang }), ...(ev.length && { e: ev }), ...(tmb.length && { m: tmb }), ...(this.tumbang.length && { p: this.tumbang }) } : null };
  }
  // Rencana satu unit untuk digambar jadi garis: [id, berulang, [jenis, x, z], ...]. Jenis: 0 jalan, 1 serang sambil jalan, 2 serang, 3 jaga, 4 kerja.
  rencana(e) {
    const satu = q => { const s = q.id && this.e.get(q.id), b = v => round(v * 10) / 10; if (q.k === 'panen') { const c = q.pulang || e.muat >= MUATAN ? this.e.get(q.kilang) : null; return c ? [4, b(c.x), b(c.z)] : q.sel !== undefined ? [4, q.sel % this.n + .5, (q.sel / this.n | 0) + .5] : null; } if (q.k === 'pulang') { const l = this.e.get(e.pangkalan); return l ? [0, b(l.x), b(l.z)] : null; } if (q.id && !s) return null; const x = s ? s.x : q.x, z = s ? s.z : q.z; return x === undefined ? null : [{ gerak: 0, sapu: 1, serang: 2, kejar: 2, paksa: 2, jaga: 3, jembatan: 4 }[q.k] ?? 4, b(x), b(z)]; };
    const l = (e.u ? [e.p, ...e.q] : [{ k: 'serang', ...e.tuju }]).slice(0, 26).map(satu).filter(Boolean); return l.length ? [e.id, e.u && e.p.ulang | 0, ...l] : null;
  }
  bersihKabar() { this.kejadian = []; this.minBaru.clear(); this.tumbang = []; }
  hud(o) {
    const p = this.p[o]; if (!p) return null; const semua = this.barang ||= Object.keys(BANGUNAN).concat(URUT_INF, URUT_VEH, URUT_LAUT), dari = f => ['', ...Object.keys(p.curi)].flatMap(n => semua.filter(t => f(t, n)).map(t => gabung(t, n))), sn = this.jurusNeg(o, 'rudal'), milikku = [...this.e.values()].filter(e => e.o === o), titik = milikku.filter(e => e.titik).map(e => [e.id, ...e.titik]);
    return { t: 'hud', u: floor(p.uang), h: p.hasil, g: p.guna, a: Object.fromEntries(Object.entries(p.antre).map(([k, v]) => [k, v.map(i => [gabung(i.t, i.n), round(i.maju * 200) / 200, i.siap ? 2 : i.tahan ? 1 : i.kosong ? 3 : 0])])), b: dari((t, n) => this.boleh(o, t, n)), x: dari((t, n) => apa(n || p.negara, t).batas && this.penuh(o, t, n)), ...(sn !== p.negara && { sn }), j: Object.fromEntries(Object.entries(JURUS).filter(([j, J]) => (j !== 'jenderal' || p.jenderal) && this.punya(o, J.syarat)).map(([j, J]) => [j, max(0, Math.ceil(p.jurus[j] - this.t))])), k: titik, r: this.misi?.radar || this.punya(o, 'radar') && !this.kurang(o) ? 1 : 0, ...(this.misi && { ms: this.misi.hud() }), m: Object.values(p.utama).filter(i => this.e.get(i)?.o === o), rt: (p.lihat || []).map(i => this.e.get(i)).filter(e => e && e.o === o && (e.u || e.tuju)).map(e => this.rencana(e)).filter(Boolean), jg: milikku.filter(e => e.u && e.p.k === 'jaga').map(e => e.id), rs: [...p.riset], dk: p.doktrin, wl: this.wilayah.map(b => [b.id, b.o, round(min(1, b.rb?.v || 0) * 20) / 20, b.rb?.v > 0 ? b.rb.tim : -1, b.ribut || 0, b.x, b.z]), lk: this.lk, ...(p.negeri && { ng: p.negeri.murah }), ...(this.gel && { gl: this.gel.hud() }), i: milikku.filter(e => e.huni).map(e => [e.id, terisi(e), ...(e.u && e.huni.length ? [e.huni.map(u => gabung(u.t, u.n, p.negara))] : [])]), l: p.kalah ? 1 : 0, jp: this.sisaJago(o), amu: milikku.filter(e => e.S.amunisi).map(e => [e.id, e.amu]) };
  }
}
const sudut = r => round((r % (2 * PI) + 2 * PI) % (2 * PI) / (2 * PI) * 256) & 255, hp8 = e => max(1, min(255, Math.ceil(e.hp / e.maks * 255)));
const arahB = e => e.S.udara === 'jet' ? round(min(1, max(0, e.alt || 0)) * 120) : sudut(e.tr);   // jet tidak punya menara: baitnya dipakai untuk ketinggian
Object.assign(Sim.prototype, Sistem, Istimewa, Bantuan, Jagoan);
