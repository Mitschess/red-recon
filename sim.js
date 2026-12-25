// Simulasi permainan. Seluruhnya berjalan di komputer host; klien hanya mengirim perintah dan menampilkan hasilnya.
import { TICK, SENJATA, kali, unit, bangunan, apa, PERAN, BANGUNAN, NEGARA, JURUS, SUPER, jurusDari, URUT_INF, URUT_VEH, URUT_LAUT } from './public/data.js';
import { acak, TANAH, JALAN, AIR, JEMBATAN } from './peta.js';
const JAUH = 65535, { hypot, atan2, cos, sin, abs, min, max, floor, round, PI } = Math;
const beda = (a, b) => { let d = (a - b) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
const putarKe = (a, b, s) => { const d = beda(b, a); return abs(d) <= s ? b : a + Math.sign(d) * s; };
const BAL = 35, MUATAN = 20;                       // harga satu bal mineral, isi penuh satu truk

const AWAL = [['ifv', -3, 1], ['ifv', 3, 1], ['inf', -2, 3], ['inf', -1, 3], ['inf', 1, 3], ['inf', 2, 3], ['mbt', -3, -2], ['mbt', 3, -2], ['at', 0, 3], ['at', 0, 4]]; // unit awal, diambil dari depan
export class Sim {
  constructor(peta, pemain, opsi = {}) {
    Object.assign(this, { peta, n: peta.n, opsi: { uang: 10000, super: true, unitAwal: 6, singkat: true, lipat: true, peti: false, sekutuBangun: true, ...opsi }, peti: new Map(), idPeti: 0, t: 0, tik: 0, e: new Map(), idBaru: 1, pel: [], nanti: [], sorot: [], kejadian: [], selesai: null, rnd: acak(opsi.benih || 7), versi: 1, medanCache: new Map(), jatahMedan: 0 });
    const N2 = this.n * this.n; this.darat = new Uint8Array(N2); for (let i = 0; i < N2; i++) this.darat[i] = peta.jenis[i] <= JALAN || peta.jenis[i] === JEMBATAN ? 1 : 0; this.laut = peta.laut; this.basah = new Uint8Array(N2); for (let i = 0; i < N2; i++) { const x = i % this.n, z = i / this.n | 0; this.basah[i] = this.darat[i] || peta.laut[i] || peta.jenis[i] === AIR && x > 1 && z > 1 && x < this.n - 2 && z < this.n - 2 ? 1 : 0; } this.adaLaut = this.laut.some(v => v);
    this.blok = new Uint16Array(N2); this.min = peta.mineral.slice(); this.minBaru = new Set(); this.ember = new Map();
    this.p = pemain.map((q, i) => ({ ...q, no: i, tim: q.tim ?? i, uang: this.opsi.uang, kalah: false, hasil: 1, guna: 0, antre: { bld: [], def: [], inf: [], veh: [], laut: [] }, utama: {}, jurus: {}, stat: { bunuh: 0, rugi: 0, bangun: 0, tambang: 0 }, tahu: new Map(), warta: {}, mod: NEGARA[q.negara].mod['*'] || {}, milik: {} }));
    this.tim = [...new Set(this.p.map(q => q.tim))]; this.vis = new Map(this.tim.map(t => [t, new Uint8Array(N2)]));
    for (const [x, z] of peta.minyak) this.tambahBangunan('minyak', -1, x, z);
    this.p.forEach((q, i) => { const [x, z] = peta.mulai[q.tempat ?? i]; q.asal = [x, z]; this.tambahUnit('mcv', i, x + .5, z + .5); for (const [t, a, b] of AWAL.slice(0, this.opsi.unitAwal)) this.tambahUnit(t, i, x + a + .5, z + b + .5); });
    this.hitungLihat();
  }
  // ---------- dasar ----------
  sel(x, z) { return floor(z) * this.n + floor(x); }
  dalam(x, z) { return x >= 1 && z >= 1 && x < this.n - 1 && z < this.n - 1; }
  // L = 1 untuk kapal, 0 untuk unit darat.
  // L: 0 darat, 1 laut, 2 keduanya (amfibi)
  lewat(i, L = 0) { return (L === 2 ? this.basah[i] : L ? this.laut[i] : this.darat[i]) && !this.blok[i]; }
  // Kapal selam baru terlihat kalau baru menembak atau tertangkap sonar lawan (dihitung di hitungLihat).
  samar(s, tim) { return s.S.selam && !(this.t - (s.nembak ?? -9) < 3) && !(s.ketahuan >> tim & 1); }
  sekutu(a, b) { return a === b || a >= 0 && b >= 0 && this.p[a].tim === this.p[b].tim; }
  musuh(a, b) { return a >= 0 && b >= 0 && this.p[a].tim !== this.p[b].tim; }
  terlihat(o, e) { return o < 0 || this.sekutu(o, e.o) || !this.samar(e, this.p[o].tim) && this.vis.get(this.p[o].tim)[this.sel(min(max(e.x, 0), this.n - 1), min(max(e.z, 0), this.n - 1))] > 0; }
  id() { do { this.idBaru = this.idBaru % 65000 + 1; } while (this.e.has(this.idBaru)); return this.idBaru; }
  lapor(o, isi) { this.kejadian.push({ ke: o, ...isi }); }
  tambahUnit(t, o, x, z, r = PI / 4) {
    const S = unit(this.p[o].negara, t), e = { id: this.id(), u: true, t, o, S, x, z, r, tr: r, hp: S.hp, maks: S.hp, per: S.perisai || 0, cd: this.rnd() * .5, p: { k: 'diam' }, q: [], xp: 0, vet: 0, muat: 0, terbang: S.udara === 'heli', pindai: this.rnd() * .4, macet: 0, sas: 0, jejak: 0 };
    if (S.udara === 'jet') { e.amu = S.amunisi; e.isi = 0; } if (t === 'panen') e.p = { k: 'panen' };
    this.e.set(e.id, e); this.p[o].milik[t] = (this.p[o].milik[t] || 0) + 1; return e;
  }
  tambahBangunan(t, o, x, z) {
    const S = bangunan(t, this.p[o]?.negara), e = { id: this.id(), u: false, t, o, S, cx: x, cz: z, x: x + S.w / 2, z: z + S.h / 2, r: 0, tr: PI / 4, hp: S.hp, maks: S.hp, cd: 0, pindai: this.rnd() * .4, sas: 0, vet: 0, xp: 0, jadi: this.t };
    if (o >= 0 && S.hp && this.p[o]) this.p[o].stat.bangun++;
    for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) this.blok[(z + j) * this.n + x + i] = e.id;
    this.versi++; this.e.set(e.id, e); if (o >= 0) { this.p[o].milik[t] = (this.p[o].milik[t] || 0) + 1; this.hitungListrik(o); }
    if (t === 'lanud') e.pad = [0, 0, 0, 0];
    for (const u of this.e.values()) if (u.u && !u.terbang && this.blok[this.sel(u.x, u.z)] === e.id) this.keluarkan(u);
    return e;
  }
  keluarkan(u) { const c = this.petakKosong(u.x, u.z, 12, null, u.S.L); if (c) { u.x = c[0] + .5; u.z = c[1] + .5; } }
  petakKosong(x, z, R = 8, cek = null, L = 0) { x = floor(x); z = floor(z); for (let r = 0; r <= R; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (max(abs(i), abs(j)) !== r) continue; const X = x + i, Z = z + j; if (this.dalam(X, Z) && this.lewat(Z * this.n + X, L) && (!cek || cek(X, Z))) return [X, Z]; } return null; }
  hitungListrik(o) { const p = this.p[o]; let h = 0, g = 0; for (const e of this.e.values()) if (!e.u && e.o === o) { const l = e.emp > this.t ? min(0, e.S.listrik) : e.S.listrik; if (l > 0) h += l * (.4 + .6 * e.hp / e.maks); else g -= l; } p.hasil = round(h); p.guna = g; }
  kurang(o) { const p = this.p[o]; return p.guna > p.hasil; }
  punya(o, t) { return (this.p[o].milik[t] || 0) > 0; }
  boleh(o, t) { const S = apa(this.p[o].negara, t); if (!S.tab || S.kosong || S.super && !this.opsi.super || (S.air || S.laut) && !this.adaLaut) return false; return (S.syarat || []).every(s => this.punya(o, s)); }
  penuh(o, t) { const S = apa(this.p[o].negara, t); if (S.batas) { const a = this.p[o].antre[S.tab].filter(i => i.t === t).length; return (this.p[o].milik[t] || 0) + a >= S.batas; } return false; }

  // Tempat bongkar truk: sisi kilang yang paling dekat dan bisa dilewati. Kalau hanya satu sisi, markas yang mineralnya di sisi seberang selalu kalah cepat.
  dok(e, b) {
    const p = e.p; if (p.dok?.id === b.id && this.t < p.dok.sampai) return p.dok.di; const { cx, cz, S } = b, L = [[cx + 1.6, cz + S.h + .45, PI], [cx + 1.6, cz - .45, 0], [cx - .45, cz + S.h / 2, PI / 2], [cx + S.w + .45, cz + S.h / 2, -PI / 2]]; let di = L[0], bn = 1e9;
    for (const q of L) { if (!this.dalam(floor(q[0]), floor(q[1])) || !this.lewat(this.sel(q[0], q[1]), e.S.L)) continue; const d = hypot(q[0] - e.x, q[1] - e.z); if (d < bn) { bn = d; di = q; } } p.dok = { id: b.id, di, sampai: this.t + 6 }; return di;
  }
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
    const LR = [[1, 10], [-1, 10], [n, 10], [-n, 10]], M = [[1, n], [1, -n], [-1, n], [-1, -n]];
    for (let j = 0; isi > 0; j++) { const e = ember[j & 15]; while (e.length) { const c = e.pop(); isi--; if (d[c] !== j) continue;
      for (const [a, w] of LR) { const k = c + a; if (this.lewat(k, L) && j + w < d[k]) { d[k] = j + w; ember[j + w & 15].push(k); isi++; } }
      for (const [a, b] of M) { const k = c + a + b; if (this.lewat(k, L) && this.lewat(c + a, L) && this.lewat(c + b, L) && j + 14 < d[k]) { d[k] = j + 14; ember[j + 14 & 15].push(k); isi++; } } } if (j > 60000) break; }
    m = { d, v: this.versi }; this.medanCache.delete(kunci); this.medanCache.set(kunci, m); if (this.medanCache.size > 90) this.medanCache.delete(this.medanCache.keys().next().value); return m;
  }
  lurus(x, z, X, Z, L = 0) { const d = hypot(X - x, Z - z), s = Math.ceil(d * 2.5); for (let i = 1; i <= s; i++) if (!this.lewat(this.sel(x + (X - x) * i / s, z + (Z - z) * i / s), L)) return false; return true; }
  // Titik yang dituju sekarang supaya sampai di petak tujuan.
  arahkan(e, i) {
    const n = this.n, L = e.S.L, d = this.medan(i, L).d; let c = this.sel(e.x, e.z);
    if (d[c] === JAUH) { const k = this.petakKosong(e.x, e.z, 6, (x, z) => d[z * n + x] < JAUH, L); return k ? [k[0] + .5, k[1] + .5] : null; }
    let X = e.x, Z = e.z; for (let k = 0; k < 4; k++) { let b = d[c], q = c; for (let j = -1; j <= 1; j++) for (let i2 = -1; i2 <= 1; i2++) { const v = c + j * n + i2; if (d[v] < b && (!(i2 && j) || this.lewat(c + i2, L) && this.lewat(c + j * n, L))) { b = d[v]; q = v; } } if (q === c) break; const x = q % n + .5, z = (q / n | 0) + .5; if (k && !this.lurus(e.x, e.z, x, z, L)) break; c = q; X = x; Z = z; }
    return [X, Z];
  }
  jarakJalan(e, i) { return this.medan(i, e.S.L).d[this.sel(e.x, e.z)]; }

  // ---------- langkah ----------
  langkah() {
    const dt = TICK; this.t += dt; this.tik++; this.jatahMedan = 5; const t = this.tik;
    if (t % 8 === 0) this.hitungLihat(); if (t % 20 === 0) { for (const p of this.p) this.hitungListrik(p.no); this.detik(); }
    // ember posisi untuk mencari tetangga
    this.ember.clear(); for (const e of this.e.values()) if (e.u) { const k = (e.x >> 1) + (e.z >> 1) * 256, b = this.ember.get(k); b ? b.push(e) : this.ember.set(k, [e]); }
    for (const p of this.p) if (!p.kalah) this.produksi(p, dt);
    for (const e of [...this.e.values()]) if (this.e.has(e.id)) e.emp > this.t ? e.jln = false : e.u ? this.gerakUnit(e, dt) : this.jalanBangunan(e, dt);
    this.pisahkan(dt); this.peluru(); if (this.opsi.peti && t % 4 === 0) this.urusPeti();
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
    for (const e of this.e.values()) {
      if (e.u) { if (e.S.perisai && e.per < e.S.perisai && !(this.t - (e.kena ?? -9) < 5) && !(e.emp > this.t)) e.per = min(e.S.perisai, e.per + e.S.perisai * .08); if (e.vet >= 2 || e.S.pulih === undefined && this.p[e.o].mod.pulih && e.S.tab !== 'inf') e.hp = min(e.maks, e.hp + e.maks * (e.vet >= 2 ? .012 : .005)); continue; }
      if (e.t === 'minyak' && e.o >= 0) { const u = round(12 * (this.p[e.o].mod.uang || 1)); this.p[e.o].uang += u; }
      if ((e.t === 'bengkel' || e.t === 'galangan') && e.o >= 0 && !this.kurang(e.o)) for (const u of this.e.values()) if (u.u && u.hp < u.maks && u.S.tab === (e.t === 'bengkel' ? 'veh' : 'laut') && !u.terbang && this.sekutu(u.o, e.o) && hypot(u.x - e.x, u.z - e.z) < (e.t === 'bengkel' ? 3.6 : 5.5)) { const p = this.p[u.o], b = u.S.harga * .012; if (p.uang >= b) { p.uang -= b; u.hp = min(u.maks, u.hp + u.maks * .05); u.dirawat = this.t; } }
      if (e.rawat) { const p = this.p[e.o], b = e.S.harga * .008; if (e.hp >= e.maks) e.rawat = false; else if (p.uang >= b) { p.uang -= b; e.hp = min(e.maks, e.hp + e.maks * .025); } }
    }
    if (this.tik % 400 === 0) { const n = this.n; for (let i = 0; i < n * n; i++) if (this.min[i] && this.min[i] < 16 && !this.blok[i]) { this.min[i]++; this.minBaru.add(i); if (this.min[i] > 11 && this.rnd() < .04) { const k = i + [1, -1, n, -n][this.rnd() * 4 | 0]; if (!this.min[k] && this.lewat(k) && this.peta.jenis[k] === TANAH) { this.min[k] = 2; this.minBaru.add(k); } } } }
    this.sorot = this.sorot.filter(s => s.sampai > this.t); this.cekMenang();
  }
  cekMenang() {
    if (this.selesai) return;
    for (const p of this.p) if (!p.kalah && !Object.entries(p.milik).some(([t, n]) => n > 0 && t !== 'minyak' && (!this.opsi.singkat || BANGUNAN[t] || t === 'mcv'))) this.kalahkan(p);
    const h = [...new Set(this.p.filter(p => !p.kalah).map(p => p.tim))]; if (h.length <= 1 && this.tim.length > 1) { this.selesai = { tim: h[0] ?? -1, t: this.t }; this.lapor(-1, { j: 'akhir', tim: h[0] ?? -1 }); }
  }
  kalahkan(p) { p.kalah = true; p.antre = { bld: [], def: [], inf: [], veh: [], laut: [] }; this.lapor(-1, { j: 'kalah', o: p.no }); for (const e of [...this.e.values()]) if (e.o === p.no) this.hancur(e, null); }
  hitungLihat() {
    const n = this.n; for (const v of this.vis.values()) v.fill(0);
    const cap = (v, x, z, r) => { const a = max(0, floor(z - r)), b = min(n - 1, floor(z + r)), r2 = r * r; for (let j = a; j <= b; j++) { const dz = j + .5 - z, w2 = r2 - dz * dz; if (w2 <= 0) continue; const w = Math.sqrt(w2), s = j * n; v.fill(1, s + max(0, round(x - w)), s + min(n, round(x + w))); } };
    for (const e of this.e.values()) if (e.o >= 0) cap(this.vis.get(this.p[e.o].tim), e.x, e.z, e.S.lihat + (e.u ? 0 : e.S.w / 2)); for (const s of this.sorot) cap(this.vis.get(s.tim), s.x, s.z, s.r);
    const sonar = [], selam = []; for (const e of this.e.values()) { if (e.S.sonar) sonar.push(e); if (e.S.selam) { e.ketahuan = 0; selam.push(e); } } for (const s of selam) for (const e of sonar) if (this.musuh(e.o, s.o) && hypot(e.x - s.x, e.z - s.z) < e.S.sonar) s.ketahuan |= 1 << this.p[e.o].tim;
  }

  // ---------- sasaran dan tembakan ----------
  senjata(e) { return e.u ? e.S.w : e.S.senj; }
  zirah(s) { return s.u && s.S.udara && !s.terbang ? 'ringan' : s.S.zirah; }
  // Senjata yang cocok untuk sasaran itu. Kapal punya dua: misalnya rudal jelajah untuk permukaan dan rudal hanud untuk udara.
  pakai(e, s) { const w = this.senjata(e), S = e.S; return S.s2 && s && !kali(w, this.zirah(s)) && kali(S.s2.w, this.zirah(s)) ? S.s2 : S; }
  raih(e, s) { return this.pakai(e, s).jarak; }
  bisa(e, s) { const w = this.senjata(e); if (!w || !s || s.o === e.o && !e.p?.paksa) return false; if (w === 'pikir') return this.rentan(s); const z = this.zirah(s); return kali(w, z) > 0 || !!e.S.s2 && kali(e.S.s2.w, z) > 0; }
  // ---------- kendali pikiran ----------
  // Yang bisa dikendalikan: unit di darat yang tidak kebal dan belum dipegang pengendali lain.
  rentan(s) { return !!s.u && !s.tuan && !s.S.kebal && !s.terbang && s.S.udara !== 'jet' && kali('pikir', s.S.zirah) > 0; }
  kuasai(e, s) {
    if (!s || !this.rentan(s) || !this.musuh(e.o, s.o)) return; e.budak ||= []; if (e.budak.length >= e.S.kendali) this.bebaskan(this.e.get(e.budak[0])); s.tuan = e.id; e.budak.push(s.id); this.pindah(s, e.o); this.kejadian.push({ j: 'kuasai', a: s.id, b: e.id, x: s.x, z: s.z });
  }
  pindah(s, o) { const lama = s.o; s.asal ??= lama; this.p[lama].milik[s.t]--; this.p[o].milik[s.t] = (this.p[o].milik[s.t] || 0) + 1; s.o = o; s.q = []; s.sas = s.balas = 0; s.macet = 0; s.p = { k: s.t === 'panen' ? 'panen' : 'diam' }; if (this.p[lama].warta.kuasa === undefined || this.p[lama].warta.kuasa < this.t) { this.p[lama].warta.kuasa = this.t + 8; this.lapor(lama, { j: 'dikuasai', t: s.t, x: s.x, z: s.z }); } }
  // Pengendalinya hilang atau melepasnya: unit pulang ke pemilik asal, kecuali pemiliknya sudah kalah.
  bebaskan(s) { if (!s?.tuan) return; const e = this.e.get(s.tuan); if (e?.budak) e.budak = e.budak.filter(i => i !== s.id); s.tuan = 0; if (this.e.has(s.id) && !this.p[s.asal].kalah) this.pindah(s, s.asal); this.kejadian.push({ j: 'lepas', a: s.id, x: s.x, z: s.z }); }
  putusKendali(e) { for (const i of e.budak || []) { const s = this.e.get(i); if (s) this.bebaskan(s); } e.budak = []; if (e.tuan) { const t = this.e.get(e.tuan); if (t?.budak) t.budak = t.budak.filter(i => i !== e.id); e.tuan = 0; } }
  jarakKe(e, s) { if (s.u) return hypot(e.x - s.x, e.z - s.z); const dx = max(s.cx - e.x, 0, e.x - s.cx - s.S.w), dz = max(s.cz - e.z, 0, e.z - s.cz - s.S.h); return hypot(dx, dz); }
  cari(e, R) {
    const w = this.senjata(e); if (!w) return 0; if (w === 'pikir' && (e.budak?.length || 0) >= e.S.kendali) return 0; let b = 0, bn = 1e9; const v = this.vis.get(this.p[e.o].tim), n = this.n, S2 = e.S.s2, tim = this.p[e.o].tim;
    for (const s of this.e.values()) { if (s.o < 0 || s.o === e.o || !this.musuh(e.o, s.o)) continue; const dx = s.x - e.x, dz = s.z - e.z; if (abs(dx) > R + 3 || abs(dz) > R + 3) continue; let k = kali(w, this.zirah(s)), J = R; if (!k && S2) { k = kali(S2.w, this.zirah(s)); J = R + S2.jarak - e.S.jarak; } if (!k || w === 'pikir' && !this.rentan(s) || this.samar(s, tim) || !v[floor(max(0, s.z)) * n + floor(max(0, s.x))]) continue;
      const d = this.jarakKe(e, s); if (d > J || e.S.min && d < e.S.min) continue; let nilai = d / k + (s.id === e.sas ? -1 : 0); if (!s.u && !s.S.senj) nilai += 14; else if (s.u && !s.S.w) nilai += 5; if (w === 'pikir') nilai -= s.S.harga * .003; if (nilai < bn) { bn = nilai; b = s.id; } }
    return b;
  }
  tembak(e, s, x, z, dt) {
    const S = e.S, A = this.pakai(e, s), a = atan2(x - e.x, z - e.z), putar = e.u ? (S.udara === 'heli' || S.tab === 'inf' ? 7 : 4) : 4.5; e.tr = putarKe(e.tr, a, putar * dt);
    if (e.u && (S.tab === 'inf' || S.udara)) e.r = e.tr; if (e.cd > 0 || abs(beda(a, e.tr)) > .16) return false;
    const w = A === S ? this.senjata(e) : A.w, W = SENJATA[w], v = 1 + e.vet * .15; e.cd = A.jeda * (e.vet > 1 ? .8 : 1); e.nembak = this.t; e.beraksi = this.t; if (w === 'pikir') { this.kejadian.push({ j: 'tembak', a: e.id, s: s?.id || 0, w, x: e.x, z: e.z, X: x, Z: z, l: .1, m: 0 }); this.kuasai(e, s); return true; }
    for (let i = 0; i < (S.salvo || 1); i++) { const sebar = W.cakram ? (S.salvo ? 1.5 : .5) : 0, X = x + (this.rnd() - .5) * 2 * sebar, Z = z + (this.rnd() - .5) * 2 * sebar, d = hypot(X - e.x, Z - e.z), lama = d / W.v + (W.lengkung ? .5 : 0), mulai = i * .22;
      this.pel.push({ t: this.t + mulai + lama, dmg: A.dmg * v, w, o: e.o, dari: e.id, ke: W.cakram ? 0 : s?.id || 0, x: X, z: Z }); this.kejadian.push({ j: 'tembak', a: e.id, s: W.cakram ? 0 : s?.id || 0, w, x: e.x, z: e.z, X, Z, l: lama, m: mulai }); }
    return true;
  }
  peluru() {
    if (!this.pel.length) return; const sisa = []; for (const q of this.pel) { if (q.t > this.t) { sisa.push(q); continue; } const W = SENJATA[q.w];
      if (W.cakram) this.ledakan(q.x, q.z, W.cakram, q.dmg, q.w, q.o, q.dari); else { const s = this.e.get(q.ke); if (s) { if (s.S.aps && (q.w === 'atgm' || q.w === 'hellfire' || q.w === 'asm') && !(s.apsSiap > this.t)) { s.apsSiap = this.t + 12; this.kejadian.push({ j: 'aps', a: s.id, x: s.x, z: s.z }); continue; } this.sakiti(s, q.dmg * kali(q.w, s.u && s.S.udara && !s.terbang ? 'ringan' : s.S.zirah), q.dari, q.o); } else if (q.ke === 0) this.ledakan(q.x, q.z, .8, q.dmg * .7, q.w, q.o, q.dari); } } this.pel = sisa;
  }
  ledakan(x, z, r, dmg, w, o, dari, semua = false) { for (const s of [...this.e.values()]) { if (s.terbang || !semua && s.o >= 0 && this.sekutu(o, s.o)) continue; const d = this.jarakKe({ x, z }, s); if (d < r + (s.u ? s.S.rad : 0)) this.sakiti(s, dmg * (w ? kali(w, s.u && s.S.udara ? 'ringan' : s.S.zirah) : 1) * (1 - .6 * min(1, d / r)), dari, o); } }
  sakiti(s, n, dari, o) {
    if (n <= 0 || !this.e.has(s.id)) return; if (s.per > 0) { const m = min(s.per, n); s.per -= m; n -= m; if (!(s.perLapor > this.t) || s.per <= 0) { s.perLapor = this.t + .2; this.kejadian.push({ j: 'perisai', a: s.id, x: s.x, z: s.z, v: round(s.per / s.S.perisai * 100) / 100 }); } } s.hp -= n / (1 + s.vet * .15); s.kena = this.t; const a = this.e.get(dari);
    if (s.o >= 0) { const p = this.p[s.o]; if (o >= 0 && this.musuh(o, s.o)) { p.diserang = { x: s.x, z: s.z, t: this.t, o }; const j = s.t === 'panen' ? 'truk' : s.u ? 'unit' : 'markas'; if (!(p.warta[j] > this.t)) { p.warta[j] = this.t + (j === 'unit' ? 25 : 12); this.lapor(s.o, { j: 'serang', apa: j, x: s.x, z: s.z }); }
      if (s.u && a && s.hp > 0 && (s.p.k === 'diam' || s.p.k === 'jaga') && !s.sas && this.bisa(s, a) && this.terlihat(s.o, a) && this.jarakKe(s, a) < s.S.lihat + 4 && !s.S.min && s.S.udara !== 'jet') s.balas = a.id; } }
    if (s.hp <= 0) { if (a && this.musuh(a.o, s.o)) { a.xp += s.S.harga; const v = a.xp > a.S.harga * 6 ? 2 : a.xp > a.S.harga * 2.5 ? 1 : 0; if (a.u && v > a.vet) { a.vet = v; this.lapor(a.o, { j: 'naik', a: a.id, v }); } } if (o >= 0 && s.o >= 0 && this.musuh(o, s.o)) this.p[o].stat.bunuh++; this.hancur(s, o); }
  }
  hancur(e, o) {
    if (!this.e.delete(e.id)) return; this.kejadian.push({ j: 'mati', a: e.id, t: e.t, o: e.o, x: e.x, z: e.z, r: e.r, udara: e.terbang ? 1 : 0, ...(e.asal >= 0 && e.asal !== e.o && { n: e.asal }) });
    if (e.o >= 0) { const p = this.p[e.o]; p.milik[e.t]--; p.stat.rugi++; } this.bersihkan(e);
  }
  bersihkan(e) {
    this.putusKendali(e);
    if (!e.u) { for (let j = 0; j < e.S.h; j++) for (let i = 0; i < e.S.w; i++) { const c = (e.cz + j) * this.n + e.cx + i; if (this.blok[c] === e.id) this.blok[c] = 0; } this.versi++; if (e.o >= 0) this.hitungListrik(e.o); }
    else if (e.pangkalan) { const b = this.e.get(e.pangkalan); if (b?.pad) b.pad[e.slot] = 0; }
  }

  // ---------- bangunan ----------
  jalanBangunan(e, dt) {
    if (!e.S.senj || e.o < 0) return; e.cd -= dt; if (e.t !== 'senmes' && this.kurang(e.o)) return;
    e.pindai -= dt; let s = this.e.get(e.sas); if (s && (!this.musuh(e.o, s.o) || !this.bisa(e, s) || this.jarakKe(e, s) > e.S.jarak || !this.terlihat(e.o, s))) s = null;
    if (!s && e.pindai <= 0) { e.pindai = .3; s = this.e.get(this.cari(e, e.S.jarak)); } e.sas = s?.id || 0; if (s) this.tembak(e, s, s.x, s.z, dt);
  }
  bisaPasang(o, t, x, z, longgar = 0) {
    const S = bangunan(t), n = this.n, jen = this.peta.jenis; if (!(x >= 2 && z >= 2 && x + S.w <= n - 2 && z + S.h <= n - 2)) return false;
    for (let j = -longgar; j < S.h + longgar; j++) for (let i = -longgar; i < S.w + longgar; i++) { const c = (z + j) * n + x + i, dl = i >= 0 && j >= 0 && i < S.w && j < S.h; if (S.air ? dl ? jen[c] !== AIR || this.blok[c] : this.blok[c] : dl ? !this.lewat(c) || this.min[c] || jen[c] === JEMBATAN : this.blok[c]) return false; }
    // Galangan harus menempel ke daratan yang bisa dilewati dan punya jalan keluar ke laut utama.
    if (S.air) { let pantai = false, laut = false; for (let j = -1; j <= S.h; j++) for (let i = -1; i <= S.w; i++) { const c = (z + j) * n + x + i; if ((i < 0 || i === S.w) && (j < 0 || j === S.h)) continue; if (this.darat[c] && jen[c] !== JEMBATAN) pantai = true; if (this.laut[c]) laut = true; } if (!pantai || !laut) return false; }
    let dekat = false; for (const e of this.e.values()) { if (!e.u) { if ((e.o === o || this.opsi.sekutuBangun && this.sekutu(o, e.o)) && e.t !== 'minyak' && !dekat) { const dx = max(e.cx - (x + S.w), x - (e.cx + e.S.w), 0), dz = max(e.cz - (z + S.h), z - (e.cz + e.S.h), 0); if (max(dx, dz) <= (S.air ? 11 : 4)) dekat = true; } } else if (!e.terbang && e.x > x - .2 && e.z > z - .2 && e.x < x + S.w + .2 && e.z < z + S.h + .2 && e.o !== o) return false; }
    return dekat;
  }

  // ---------- produksi ----------
  produksi(p, dt) {
    const lambat = this.kurang(p.no) ? .5 : 1;
    for (const tab of ['bld', 'def', 'inf', 'veh', 'laut']) {
      const a = p.antre[tab], it = a[0]; if (!it || it.tahan || it.siap) continue; const S = apa(p.negara, it.t);
      if (!this.boleh(p.no, it.t)) { p.uang += it.bayar; a.shift(); continue; }
      if (it.maju < 1) { const pb = tab === 'inf' ? 'barak' : tab === 'laut' ? 'galangan' : tab === 'veh' ? S.udara ? 'lanud' : 'pabrik' : 'markas', k = 1 + .35 * (min(4, p.milik[pb] || 1) - 1), c = (tab === 'veh' || tab === 'laut' ? p.mod.cepatVeh : tab === 'inf' ? 1 : p.mod.cepatBld) || 1, d = min(1 - it.maju, dt / S.waktu * k * lambat * c), b = S.harga * d; if (p.uang < b) { it.kosong = true; if (!(p.warta.dana > this.t)) { p.warta.dana = this.t + 20; this.lapor(p.no, { j: 'dana' }); } continue; } it.kosong = false; p.uang -= b; it.bayar += b; it.maju += d; if (it.maju > .9999) it.maju = 1; }
      if (it.maju >= 1) { if (tab === 'bld' || tab === 'def') { it.siap = true; this.lapor(p.no, { j: 'siap', t: it.t }); } else if (this.keluar(p, it.t)) { a.shift(); this.lapor(p.no, { j: 'jadi', t: it.t }); } }
    }
  }
  pabrikUtama(o, t) { const b = this.e.get(this.p[o].utama[t]); if (b && b.o === o && b.t === t) return b; for (const e of this.e.values()) if (e.o === o && e.t === t) return e; return null; }
  keluar(p, t) {
    const S = unit(p.negara, t), b = this.pabrikUtama(p.no, S.tab === 'inf' ? 'barak' : S.laut ? 'galangan' : S.udara ? 'lanud' : 'pabrik'); if (!b) return false; let e;
    if (S.udara === 'jet') { for (const l of this.e.values()) if (l.t === 'lanud' && l.o === p.no) { const s = l.pad.indexOf(0); if (s >= 0) { const [x, z] = this.padPos(l, s); e = this.tambahUnit(t, p.no, x, z, 0); e.pangkalan = l.id; e.slot = s; l.pad[s] = e.id; return true; } } if (!(p.warta.pad > this.t)) { p.warta.pad = this.t + 25; this.lapor(p.no, { j: 'pad' }); } return false; }
    if (S.udara) { e = this.tambahUnit(t, p.no, b.x, b.z + 1, 0); }
    else if (S.laut) { const c = this.petakKosong(b.x, b.z, 14, (x, z) => ![...this.e.values()].some(u => u.u && u.S.laut && hypot(u.x - x - .5, u.z - z - .5) < 1.2), 1) || this.petakKosong(b.x, b.z, 14, null, 1); if (!c) return false; e = this.tambahUnit(t, p.no, c[0] + .5, c[1] + .5, atan2(c[0] - b.x, c[1] - b.z)); if (b.titik) this.perintahGerak([e], ...b.titik); return true; }
    else { const c = this.petakKosong(b.x, b.cz + b.S.h, 8, (x, z) => z >= b.cz + b.S.h || x < b.cx || x >= b.cx + b.S.w); if (!c) return false; e = this.tambahUnit(t, p.no, c[0] + .5, c[1] + .5, 0); }
    if (t === 'panen') return true; const k = b.titik || [b.x + (this.rnd() - .5) * 3, b.cz + b.S.h + 2.5 + this.rnd() * 1.5]; this.perintahGerak([e], k[0], k[1], S.udara || !b.titik ? 'gerak' : 'gerak'); return true;
  }
  padPos(l, s) { return [l.cx + .75 + (s % 2) * 1.35 + (s > 1 ? 0 : 0), l.cz + .85 + (s >> 1) * 1.4]; }

  // ---------- unit ----------
  gerakUnit(e, dt) {
    e.cd -= dt; e.pindai -= dt; e.jln = false; const S = e.S;
    if (S.udara === 'jet') return this.gerakJet(e, dt);
    const p = e.p; let s = null;
    switch (p.k) {
      case 'diam': case 'jaga': {
        if (e.balas) { const b = this.e.get(e.balas); e.balas = 0; if (b && p.k === 'diam' && this.jarakKe(e, b) > this.raih(e, b)) { e.p = { k: 'kejar', id: b.id, x: e.x, z: e.z, batas: this.t + 7 }; break; } }
        if (!S.w) break; s = this.sasaranDekat(e, p.k === 'jaga' ? max(S.jarak, S.lihat) : S.jarak); if (s) { if (this.jarakKe(e, s) > this.raih(e, s)) this.menuju(e, s.x, s.z, dt, s); else this.tembak(e, s, s.x, s.z, dt); } else { if (p.k === 'jaga' && hypot(p.x - e.x, p.z - e.z) > 2) this.menuju(e, p.x, p.z, dt); else this.luruskan(e, dt); } break; }
      case 'gerak': if (this.sampai(e, p, dt)) this.berikut(e); else if (S.w && !S.min && S.tab !== 'inf') { s = this.sasaranDekat(e, S.jarak); if (s) this.tembak(e, s, s.x, s.z, dt); else this.luruskan(e, dt); } else this.luruskan(e, dt); break;
      case 'sapu': if (S.w) { s = this.sasaranDekat(e, max(S.jarak, min(S.lihat + 1, S.jarak + 3))); if (s) { const d = this.jarakKe(e, s); if (d > this.raih(e, s)) this.menuju(e, s.x, s.z, dt, s); else this.tembak(e, s, s.x, s.z, dt); break; } } this.luruskan(e, dt); if (this.sampai(e, p, dt)) this.berikut(e); break;
      case 'kejar': case 'serang': {
        s = this.e.get(p.id); if (!s || !p.paksa && this.sekutu(s.o, e.o) || !this.terlihat(e.o, s) && s.u || p.k === 'kejar' && this.t > p.batas) { if (p.k === 'kejar') this.perintahGerak([e], p.x, p.z); else this.berikut(e); break; }
        if (S.c4 && !s.u) { if (this.jarakKe(e, s) < 1.1) { this.kejadian.push({ j: 'c4', x: s.x, z: s.z, a: s.id }); const id = s.id, o = e.o, dari = e.id; this.nanti.push({ t: this.t + 1.6, f: () => { const b = this.e.get(id); if (b) this.sakiti(b, 1600, dari, o); } }); this.berikut(e); e.p = { k: 'diam' }; } else this.menuju(e, s.x, s.z, dt, s); break; }
        if (!this.bisa(e, s)) { this.berikut(e); break; } const d = this.jarakKe(e, s); if (S.min && d < S.min) { this.mundur(e, s, dt); break; } if (d > this.raih(e, s) * .97) { this.menuju(e, s.x, s.z, dt, s); this.luruskan(e, dt); } else this.tembak(e, s, s.x, s.z, dt); break; }
      case 'paksa': { const d = hypot(p.x - e.x, p.z - e.z); if (!S.w || kali(S.w, 'bangunan') === 0) { this.berikut(e); break; } if (d > S.jarak) this.menuju(e, p.x, p.z, dt); else if (!S.min || d >= S.min) this.tembak(e, null, p.x, p.z, dt); break; }
      case 'rebut': { s = this.e.get(p.id); if (!s || s.u) { this.berikut(e); break; } if (this.jarakKe(e, s) > .95) { this.menuju(e, s.x, s.z, dt, s); break; } this.rebut(e, s); return; }
      case 'ikut': { s = this.e.get(p.id); if (!s) { this.berikut(e); break; } if (this.jarakKe(e, s) > 2.2) this.menuju(e, s.x, s.z, dt, s); const m = this.sasaranDekat(e, S.jarak); if (m) this.tembak(e, m, m.x, m.z, dt); break; }
      case 'bengkel': { s = this.e.get(p.id); if (!s) { this.berikut(e); break; } if (this.jarakKe(e, s) > 1.3) this.menuju(e, s.x, s.z, dt, s); else if (e.hp >= e.maks) this.perintahGerak([e], s.x, s.cz + s.S.h + 3); break; }
      case 'panen': this.panen(e, dt); break;
    }
    if (!e.jln) e.macet = 0;
  }
  sasaranDekat(e, R) { if (!e.S.w) return null; let s = this.e.get(e.sas); if (s && (!this.musuh(e.o, s.o) || !this.bisa(e, s) || this.jarakKe(e, s) > R + this.raih(e, s) - e.S.jarak || e.S.min && this.jarakKe(e, s) < e.S.min || !this.terlihat(e.o, s))) s = null; if (e.pindai <= 0) { e.pindai = .35 + this.rnd() * .15; s = this.e.get(this.cari(e, R)) || null; } e.sas = s?.id || 0; return s; }
  luruskan(e, dt) { if (e.S.tab !== 'inf' && !e.S.udara && this.t - (e.nembak || -9) > 1.2) e.tr = putarKe(e.tr, e.r, 2.5 * dt); }
  mundur(e, s, dt) { const a = atan2(e.x - s.x, e.z - s.z), X = e.x + sin(a) * 3, Z = e.z + cos(a) * 3; if (this.dalam(X, Z) && this.lewat(this.sel(X, Z), e.S.L)) this.maju(e, X, Z, dt); }
  berikut(e) { const q = e.q.shift(); e.sas = 0; e.p = q || { k: e.t === 'panen' && e.p.k !== 'gerak' ? 'panen' : 'diam' }; }
  sampai(e, p, dt) {
    const d = hypot(p.x - e.x, p.z - e.z); if (d < .18 || e.S.udara && d < .5) return true; if (e.macet > 1.3 && d < 2 + Math.sqrt(p.n || 1) * .9 || e.macet > 9) { e.macet = 0; return true; }
    this.menuju(e, p.x, p.z, dt, null, p.g); return false;
  }
  // Mendekati titik. g: petak tujuan bersama satu rombongan.
  menuju(e, x, z, dt, s = null, g = 0) {
    if (e.S.udara) return this.maju(e, x, z, dt); const d = hypot(x - e.x, z - e.z); let k;
    if (s && !s.u) k = this.arahkan(e, this.sel(s.x, s.z)); else if (d < 7 && this.lurus(e.x, e.z, x, z, e.S.L)) k = [x, z]; else k = this.arahkan(e, g && d > 9 ? g : this.sel(min(max(x, 1), this.n - 2), min(max(z, 1), this.n - 2)));
    if (!k) { e.macet += dt; return; } if (hypot(k[0] - e.x, k[1] - e.z) < .05) k = [x, z];
    if (e.belok > this.t) { const a = atan2(k[0] - e.x, k[1] - e.z) + e.sisi; k = [e.x + sin(a), e.z + cos(a)]; } else if (e.macet > .9 && !(e.belok > this.t - .8)) { e.belok = this.t + .6; e.sisi = this.rnd() < .5 ? 1.3 : -1.3; }
    this.maju(e, k[0], k[1], dt);
  }
  maju(e, x, z, dt) {
    const S = e.S, L = S.L, a = atan2(x - e.x, z - e.z), d = hypot(x - e.x, z - e.z); e.jln = true; e.beraksi = this.t; const kaki = S.tab === 'inf', bel = kaki ? 12 : S.udara ? 4 : L === 1 ? 1.7 : 3.6; if (!(S.udara && this.t - (e.nembak || -9) < .8)) e.r = putarKe(e.r, a, bel * dt); if (kaki || S.udara) e.tr = e.r; else if (this.t - (e.nembak || -9) > 1.2) e.tr += beda(e.r, e.tr) * min(1, dt * 4);
    const b = abs(beda(a, e.r)), v = S.laju * (kaki || S.udara ? 1 : L ? b > 1 ? .2 : b > .4 ? .6 : 1 : b > 1 ? .08 : b > .4 ? .5 : 1) * (this.peta.jenis[this.sel(e.x, e.z)] === JALAN && !S.udara ? 1.15 : 1) * (e.t === 'panen' && e.muat > 10 ? .85 : 1), l = min(d, v * dt), h = kaki || S.udara ? a : e.r, X = e.x + sin(h) * l, Z = e.z + cos(h) * l, x0 = e.x, z0 = e.z;
    if (S.udara) { e.x = min(max(X, 1), this.n - 1); e.z = min(max(Z, 1), this.n - 1); return; }
    const kini = this.lewat(this.sel(e.x, e.z), L); if (!kini || this.lewat(this.sel(X, Z), L)) { e.x = X; e.z = Z; } else if (this.lewat(this.sel(X, e.z), L)) e.x = X; else if (this.lewat(this.sel(e.x, Z), L)) e.z = Z;
    e.niat = v * dt; e.x0 = x0; e.z0 = z0;
  }
  pisahkan(dt) {
    for (const e of this.e.values()) { if (!e.u || e.S.udara === 'jet') continue; const S = e.S, bx = e.x >> 1, bz = e.z >> 1;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const b = this.ember.get(bx + i + (bz + j) * 256); if (!b) continue; for (const s of b) { if (s.id <= e.id || s.S.udara === 'jet' || !s.S.udara !== !S.udara || this.diAir(s) !== this.diAir(e) || !this.e.has(s.id)) continue; const dx = s.x - e.x, dz = s.z - e.z, R = S.rad + s.S.rad, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
        if (this.musuh(e.o, s.o) && !S.udara) { const [a, k] = S.gilas && s.S.tab === 'inf' ? [e, s] : s.S.gilas && S.tab === 'inf' ? [s, e] : []; if (a && a.jln) { this.sakiti(k, 9999, a.id, a.o); continue; } }
        if (e.t === 'panen' && s.t === 'panen' && e.o === s.o && (e.p.k === 'panen' && s.p.k === 'panen')) continue;
        const d = Math.sqrt(d2) || .01, l = (R - d) * .5, ux = d2 ? dx / d : this.rnd() - .5, uz = d2 ? dz / d : this.rnd() - .5, be = S.tab === 'inf' ? 1 : 5, bs = s.S.tab === 'inf' ? 1 : 5, k = bs / (be + bs), diamE = !e.jln && s.jln, diamS = !s.jln && e.jln; this.dorong(e, -ux * l * (diamE ? 1.2 : 1) * k * 1.6, -uz * l * k * 1.6); this.dorong(s, ux * l * (1 - k) * 1.6, uz * l * (1 - k) * 1.6);
        if (diamS || diamE) { const q = diamS ? s : e, t = diamS ? 1 : -1; this.dorong(q, -uz * l * .5 * t, ux * l * .5 * t); } } }
      if (e.jln && !S.udara && e.niat) { const g = hypot(e.x - e.x0, e.z - e.z0); e.macet = g < e.niat * .3 ? e.macet + dt : max(0, e.macet - dt * 2); }
    }
  }
  diAir(e) { return !!e.S.laut || !!e.S.amfibi && !this.darat[this.sel(e.x, e.z)]; }
  dorong(e, x, z) { const X = e.x + x, Z = e.z + z; if (e.S.udara) { e.x = min(max(X, 1), this.n - 1); e.z = min(max(Z, 1), this.n - 1); } else if (this.dalam(X, Z)) { const L = e.S.L; if (this.lewat(this.sel(X, Z), L) || !this.lewat(this.sel(e.x, e.z), L)) { e.x = X; e.z = Z; } else if (this.lewat(this.sel(X, e.z), L)) e.x = X; else if (this.lewat(this.sel(e.x, Z), L)) e.z = Z; } }

  rebut(e, s) {
    if (s.o >= 0 && this.sekutu(e.o, s.o)) { if (s.hp >= s.maks) { this.berikut(e); return; } s.hp = s.maks; this.kejadian.push({ j: 'pulih', x: s.x, z: s.z }); }
    else { const lama = s.o; if (lama >= 0) { this.p[lama].milik[s.t]--; this.lapor(lama, { j: 'direbut', t: s.t, x: s.x, z: s.z }); if (s.pad) { for (const id of s.pad) { const j = this.e.get(id); if (j) this.hancur(j, e.o); } s.pad = [0, 0, 0, 0]; } this.putusKendali(s); s.asal ??= lama; } s.o = e.o; s.rawat = false; s.titik = null; const p = this.p[e.o]; p.milik[s.t] = (p.milik[s.t] || 0) + 1; this.hitungListrik(e.o); if (lama >= 0) this.hitungListrik(lama); this.lapor(e.o, { j: 'merebut', t: s.t, x: s.x, z: s.z }); this.kejadian.push({ j: 'ganti', a: s.id }); }
    this.putusKendali(e); this.e.delete(e.id); this.p[e.o].milik[e.t]--; this.kejadian.push({ j: 'masuk', a: e.id });
  }
  // ---------- truk tambang ----------
  panen(e, dt) {
    const n = this.n, p = e.p;
    if (p.bongkar) { p.bongkar -= dt; if (p.bongkar <= 0) { p.bongkar = 0; const q = this.p[e.o], u = round(e.muat * BAL * (q.mod.uang || 1)); q.uang += u; q.stat.tambang += u; e.muat = 0; p.k2 = 0; } return; }
    if (e.muat >= MUATAN || p.pulang || e.muat && p.habis) {
      let b = this.e.get(p.kilang); if (!b || b.t !== 'kilang' || b.o !== e.o) { b = null; let d = 1e9; for (const s of this.e.values()) if (s.t === 'kilang' && s.o === e.o) { const k = hypot(s.x - e.x, s.z - e.z); if (k < d) { d = k; b = s; } } p.kilang = b?.id || 0; } if (!b) return;
      const [X, Z, hadap] = this.dok(e, b); if (hypot(X - e.x, Z - e.z) < .55 || this.jarakKe(e, b) < .6 && e.macet > 1) { p.pulang = p.habis = false; if (e.muat) p.bongkar = 2.6; e.r = hadap; p.kilang = 0; p.dok = null; } else this.menuju(e, X, Z, dt); return;
    }
    const c = this.sel(e.x, e.z); if (p.sel === undefined || !this.min[p.sel]) { if (this.t < (p.tunggu || 0)) return; p.sel = this.cariMineral(e, p.dekat); if (p.sel < 0) { p.sel = undefined; p.tunggu = this.t + 3; if (e.muat) p.habis = true; return; } }
    if (c === p.sel || hypot(p.sel % n + .5 - e.x, (p.sel / n | 0) + .5 - e.z) < .6) { p.gali = (p.gali || 0) + dt; e.gali = this.t; if (p.gali > .42) { p.gali = 0; this.min[p.sel]--; this.minBaru.add(p.sel); e.muat++; p.dekat = p.sel; } } else { this.menuju(e, p.sel % n + .5, (p.sel / n | 0) + .5, dt); if (e.macet > 2.5) { p.sel = undefined; e.macet = 0; p.dekat = undefined; } }
  }
  cariMineral(e, dekat) {
    const n = this.n; let ax = e.x, az = e.z; if (dekat !== undefined) { ax = dekat % n; az = dekat / n | 0; } else for (const s of this.e.values()) if (s.t === 'kilang' && s.o === e.o) { ax = s.x; az = s.z; break; }
    const dipakai = new Set(); for (const s of this.e.values()) if (s.t === 'panen' && s !== e && s.p.sel !== undefined) dipakai.add(s.p.sel); let b = -1, bd = 1e9; const d = this.medan(this.sel(e.x, e.z), e.S.L).d;
    for (let i = 0; i < n * n; i++) if (this.min[i] && this.lewat(i) && !dipakai.has(i) && d[i] < JAUH) { const k = hypot(i % n - ax, (i / n | 0) - az) - this.min[i] * .06; if (k < bd) { bd = k; b = i; } } return b;
  }
  // ---------- jet ----------
  gerakJet(e, dt) {
    const S = e.S, p = e.p, b = this.e.get(e.pangkalan);
    if (!e.terbang) { if (!b) { e.terbang = true; } else { const [x, z] = this.padPos(b, e.slot); e.x = x; e.z = z; e.r = putarKe(e.r, 0, 3 * dt); if (e.hp < e.maks) e.hp = min(e.maks, e.hp + e.maks * .03 * dt); if (e.amu < S.amunisi && !this.kurang(e.o)) { e.isi += dt; if (e.isi > 3.5) { e.isi = 0; e.amu++; } } if ((p.k === 'serang' || p.k === 'gerak' || p.k === 'sapu' || p.k === 'paksa') && e.amu > 0) { e.terbang = true; e.v = 1; } else if (S.siaga && p.k === 'diam' && e.amu >= S.amunisi && this.tik % 20 === e.id % 20) { const m = this.sasaranDekat(e, 20); if (m) e.p = { k: 'serang', id: m.id }; } return; } }
    e.v = min(S.laju, (e.v || 1) + dt * 6); let X, Z, s = null;
    if (e.amu <= 0 || p.k === 'pulang' || p.k === 'diam') { if (e.amu <= 0 && p.k !== 'diam') e.p = { k: 'pulang' };
      if (!b) { e.pangkalan = 0; for (const l of this.e.values()) if (l.t === 'lanud' && l.o === e.o) { const k = l.pad.indexOf(0); if (k >= 0) { l.pad[k] = e.id; e.pangkalan = l.id; e.slot = k; break; } } if (!e.pangkalan) { e.lapar = (e.lapar || 0) + dt; if (e.lapar > 25) return this.hancur(e, null); } X = e.x + sin(e.r + .8) * 3; Z = e.z + cos(e.r + .8) * 3; }
      else { [X, Z] = this.padPos(b, e.slot); const d = hypot(X - e.x, Z - e.z); if (d < 4) e.v = max(1.6, S.laju * d / 4); if (d < .35) { e.terbang = false; e.x = X; e.z = Z; e.p = { k: 'diam' }; e.q = []; e.lapar = 0; return; } if (d < 2.5) { e.r = putarKe(e.r, atan2(X - e.x, Z - e.z), 9 * dt); } } }
    else if (p.k === 'serang') { s = this.e.get(p.id); if (!s || !this.terlihat(e.o, s) && s.u || !this.bisa(e, s)) { this.berikut(e); if (e.p.k === 'diam') e.p = { k: 'pulang' }; return; } X = s.x; Z = s.z; }
    else { X = p.x; Z = p.z; const d = hypot(X - e.x, Z - e.z); if (p.k === 'sapu' || p.k === 'gerak') { const m = p.k === 'sapu' ? this.sasaranDekat(e, S.jarak + 4) : null; if (m) { s = m; X = m.x; Z = m.z; } else if (d < 3) { p.putar = (p.putar || 0) + dt; if (p.putar > 8) { this.berikut(e); if (e.p.k === 'diam') e.p = { k: 'pulang' }; } X = e.x + sin(e.r + 1.1) * 3; Z = e.z + cos(e.r + 1.1) * 3; } } }
    const d = hypot(X - e.x, Z - e.z), serbu = s || p.k === 'paksa' && e.amu > 0; if (serbu && e.jauh) { if (d > 6.5) e.jauh = false; else { X = e.x + sin(e.r) * 5; Z = e.z + cos(e.r) * 5; } } else if (serbu && d < 1.6) e.jauh = true;
    const a = atan2(X - e.x, Z - e.z); e.r = putarKe(e.r, a, (p.k === 'pulang' ? 3.4 : 2.5) * dt); e.x = min(max(e.x + sin(e.r) * e.v * dt, .5), this.n - .5); e.z = min(max(e.z + cos(e.r) * e.v * dt, .5), this.n - .5); e.tr = e.r;
    if (serbu && !e.jauh && d < S.jarak && abs(beda(a, e.r)) < .3 && e.cd <= 0 && this.tembak(e, s, X, Z, dt)) { e.amu--; e.isi = 0; }
  }

  // ---------- perintah pemain ----------
  perintahGerak(us, x, z, k = 'gerak', antre = false) {
    if (!us.length) return; x = min(max(x, 1.5), this.n - 1.5); z = min(max(z, 1.5), this.n - 1.5); const n = this.n, darat = us.filter(e => !e.S.udara && !e.S.L), kapal = us.filter(e => e.S.laut), udara = us.filter(e => e.S.udara), beri = (e, o) => { if (antre && e.p.k !== 'diam') e.q.push(o); else { e.q = []; e.p = o; e.macet = 0; if (k !== 'gerak') e.sas = 0; } };
    udara.forEach((e, i) => { const a = i * 2.4, r = i ? .95 * Math.sqrt(i) : 0; beri(e, { k, x: x + cos(a) * r, z: z + sin(a) * r, n: udara.length }); }); this.bagiTempat(kapal, x, z, k, 1, beri); this.bagiTempat(darat, x, z, k, 0, beri); this.bagiTempat(us.filter(e => e.S.amfibi), x, z, k, 2, beri);
  }
  bagiTempat(darat, x, z, k, L, beri) {
    if (!darat.length) return; const n = this.n;
    let c = [floor(x), floor(z)]; const d = this.medan(this.sel(darat[0].x, darat[0].z), L).d, capai = (X, Z) => d[Z * n + X] < JAUH; if (!this.lewat(c[1] * n + c[0], L) || !capai(...c)) c = this.petakKosong(x, z, L === 1 ? 70 : 40, capai, L) || c; const g = c[1] * n + c[0];
    if (darat.length === 1) return beri(darat[0], { k, x: c[0] === floor(x) && c[1] === floor(z) ? x : c[0] + .5, z: c[0] === floor(x) && c[1] === floor(z) ? z : c[1] + .5, g, n: 1 });
    // Tempat berhenti dibagi melingkar dari titik tujuan: kendaraan satu petak, infanteri empat per petak.
    const urut = darat.sort((a, b) => (a.S.jarak || 99) - (b.S.jarak || 99) || hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z)), petak = []; for (let r = 0; r < 24 && petak.length < urut.length * 1.3 + 2; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (max(abs(i), abs(j)) === r && !(L === 1 && (i & 1 || j & 1))) { const X = c[0] + i, Z = c[1] + j; if (this.dalam(X, Z) && this.lewat(Z * n + X, L) && capai(X, Z)) petak.push([X, Z, hypot(i, j)]); } petak.sort((a, b) => a[2] - b[2]);
    let q = 0, kaki = 0; for (const e of urut) { if (e.S.tab === 'inf') { const s = petak[min(petak.length - 1, q)] || c; beri(e, { k, x: s[0] + .28 + (kaki & 1) * .44, z: s[1] + .28 + (kaki >> 1) * .44, g, n: urut.length }); if (++kaki > 3) { kaki = 0; q++; } } else { if (kaki) { kaki = 0; q++; } const s = petak[min(petak.length - 1, q++)] || c; beri(e, { k, x: s[0] + .5, z: s[1] + .5, g, n: urut.length }); } }
  }
  perintah(o, m) {
    const p = this.p[o]; if (!p || p.kalah || this.selesai || !m || typeof m !== 'object') return; const angka = v => typeof v === 'number' && Number.isFinite(v), x = m.x, z = m.z, titik = angka(x) && angka(z) && x >= 0 && z >= 0 && x < this.n && z < this.n;
    const us = Array.isArray(m.id) ? [...new Set(m.id.slice(0, 400))].map(i => this.e.get(i)).filter(e => e && e.u && e.o === o) : [], s = this.e.get(m.s), beri = (e, q) => { if (m.a && e.p.k !== 'diam') e.q.push(q); else { e.q = []; e.p = q; e.macet = 0; } };
    switch (m.c) {
      case 'gerak': if (titik) this.perintahGerak(us, x, z, 'gerak', !!m.a); break;
      case 'sapu': if (titik) { this.perintahGerak(us.filter(e => e.S.w), x, z, 'sapu', !!m.a); this.perintahGerak(us.filter(e => !e.S.w), x, z, 'gerak', !!m.a); } break;
      case 'serang': if (!s || !m.paksa && this.sekutu(o, s.o) || !this.terlihat(o, s) && s.u) break; for (const e of us) { if (e.t === 'tek' && !s.u) beri(e, { k: 'rebut', id: s.id }); else if (this.bisa(e, s) || m.paksa && e.S.w || e.S.c4 && !s.u) beri(e, { k: 'serang', id: s.id, paksa: m.paksa ? 1 : 0 }); else if (!m.a && !e.S.kendali) this.perintahGerak([e], s.x, s.z, 'gerak'); } break;
      case 'rebut': if (s && !s.u) for (const e of us) if (e.t === 'tek') beri(e, { k: 'rebut', id: s.id }); break;
      case 'paksa': if (titik) for (const e of us) if (e.S.w) beri(e, { k: 'paksa', x, z }); break;
      case 'henti': for (const e of us) { e.q = []; e.sas = 0; e.p = { k: e.S.udara === 'jet' && e.terbang ? 'pulang' : 'diam' }; } break;
      case 'jaga': for (const e of us) if (e.S.w) beri(e, { k: 'jaga', x: titik ? x : e.x, z: titik ? z : e.z }); break;
      case 'ikut': if (s && s.u) for (const e of us) if (e !== s) beri(e, { k: 'ikut', id: s.id }); break;
      case 'sebar': for (const e of us) { const a = this.rnd() * 6.283, r = 1.5 + this.rnd() * 1.5; this.perintahGerak([e], e.x + cos(a) * r, e.z + sin(a) * r); } break;
      case 'panen': if (titik) for (const e of us) if (e.t === 'panen') { e.q = []; const i = this.sel(x, z); e.p = { k: 'panen', sel: this.min[i] ? i : undefined, dekat: i }; } break;
      case 'setor': if (s?.t === 'kilang' && s.o === o) for (const e of us) if (e.t === 'panen') { e.q = []; e.p = { k: 'panen', pulang: true, kilang: s.id }; } break;
      case 'bengkel': if (s?.t === 'galangan' && this.sekutu(o, s.o)) this.perintahGerak(us.filter(e => e.S.laut), s.x, s.z, 'gerak', !!m.a); if (s?.t === 'bengkel' && this.sekutu(o, s.o)) for (const e of us) if (e.S.tab === 'veh' && !e.S.udara) beri(e, { k: 'bengkel', id: s.id }); break;
      case 'pulang': for (const e of us) if (e.S.udara === 'jet' && e.terbang) { e.q = []; e.p = { k: 'pulang' }; } break;
      case 'buka': for (const e of us) if (e.t === 'mcv') this.bukaMarkas(e); if (this.opsi.lipat && s && !s.u && s.t === 'markas' && s.o === o) this.lipat(s); break;
      case 'bikin': { if (typeof m.b !== 'string' || !(Object.hasOwn(PERAN, m.b) || Object.hasOwn(BANGUNAN, m.b))) break; const S = apa(p.negara, m.b); if (!this.boleh(o, m.b)) break; const a = p.antre[S.tab]; if (S.tab === 'bld' || S.tab === 'def') { if (a.length) { if (a[0].t === m.b && a[0].tahan) a[0].tahan = false; break; } if (this.penuh(o, m.b)) break; a.push({ t: m.b, maju: 0, bayar: 0 }); } else { const d = a.find(i => i.t === m.b); if (d === a[0] && d?.tahan) { d.tahan = false; break; } for (let i = 0; i < (m.n === 5 ? 5 : 1); i++) if (a.length < 40 && !this.penuh(o, m.b)) a.push({ t: m.b, maju: 0, bayar: 0 }); } break; }
      case 'batal': { if (typeof m.b !== 'string' || !(Object.hasOwn(PERAN, m.b) || Object.hasOwn(BANGUNAN, m.b))) break; const a = p.antre[apa(p.negara, m.b).tab]; if (!a) break; let i = a.length - 1; while (i >= 0 && a[i].t !== m.b) i--; if (i < 0) break; if (i === 0 && !a[0].tahan && !a[0].siap && a[0].maju > 0) a[0].tahan = true; else { p.uang += a[i].bayar; a.splice(i, 1); } break; }
      case 'pasang': { if (!Number.isInteger(x) || !Number.isInteger(z) || typeof m.b !== 'string' || !Object.hasOwn(BANGUNAN, m.b)) break; const a = p.antre[BANGUNAN[m.b].tab]; if (!a?.[0]?.siap || a[0].t !== m.b) break; if (!this.bisaPasang(o, m.b, x, z)) { this.lapor(o, { j: 'takbisa' }); break; } a.shift(); this.pasang(o, m.b, x, z); break; }
      case 'perbaiki': if (s && !s.u && s.o === o) s.rawat = !s.rawat && s.hp < s.maks; break;
      case 'jual': if (s && !s.u && s.o === o && s.t !== 'minyak') { p.uang += round(s.S.harga * .5 * s.hp / s.maks); this.e.delete(s.id); p.milik[s.t]--; for (const id of s.pad || []) { const j = this.e.get(id); if (j) { j.pangkalan = 0; j.terbang = true; j.p = { k: 'pulang' }; } } this.bersihkan(s); this.kejadian.push({ j: 'jual', a: s.id, t: s.t, x: s.x, z: s.z }); if (s.t === 'markas' || s.S.harga >= 1000) for (let i = 0; i < 3; i++) this.tambahUnit('inf', o, s.x + i * .5 - .5, s.z); } break;
      case 'titik': if (s && !s.u && s.o === o && titik && ['barak', 'pabrik', 'lanud', 'galangan'].includes(s.t)) s.titik = [x, z]; break;
      case 'utama': if (s && !s.u && s.o === o) p.utama[s.t] = s.id; break;
      case 'jurus': if (titik && typeof m.j === 'string' && Object.hasOwn(JURUS, m.j)) this.jurus(o, m.j, x, z); break;
      case 'suar': if (titik && !(p.suarLagi > this.t)) { p.suarLagi = this.t + 1; for (const q of this.p) if (q.tim === p.tim) this.lapor(q.no, { j: 'suar', x, z, o }); } break;
      case 'menyerah': this.kalahkan(p); this.cekMenang(); break;
    }
  }
  pasang(o, t, x, z) { const e = this.tambahBangunan(t, o, x, z); if (t === 'silo') this.lapor(-1, { j: 'fasilitas', o, x: e.x, z: e.z }); this.kejadian.push({ j: 'pasang', x: e.x, z: e.z }); if (t === 'kilang') { const m = this.cariMineral(e), n = this.n, [X, Z, r] = this.dok({ x: m < 0 ? e.x : m % n, z: m < 0 ? 1e4 : m / n, p: {}, S: apa(this.p[o].negara, 'panen') }, e), c = this.petakKosong(X, Z, 8); if (c) this.tambahUnit('panen', o, c[0] + .5, c[1] + .5, r + PI); } for (const [j, J] of Object.entries(JURUS)) if (J.syarat === t && !this.p[o].jurus[j]) this.p[o].jurus[j] = this.t + jurusDari(this.p[o].negara, j).jeda * (j === 'rudal' ? 1 : .4); return e; }
  bukaMarkas(e) { const x = round(e.x - 2), z = round(e.z - 2), n = this.n; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const c = (z + j) * n + x + i; if (!this.dalam(x + i, z + j) || !this.lewat(c) || this.min[c]) { this.lapor(e.o, { j: 'takbisa' }); return false; } } this.putusKendali(e); this.e.delete(e.id); this.p[e.o].milik.mcv--; this.kejadian.push({ j: 'masuk', a: e.id }); const b = this.pasang(e.o, 'markas', x, z); b.hp = max(200, b.maks * e.hp / e.maks); return b; }
  lipat(s) { this.e.delete(s.id); const p = this.p[s.o]; p.milik.markas--; this.bersihkan(s); this.kejadian.push({ j: 'jual', a: s.id, t: s.t, x: s.x, z: s.z }); const e = this.tambahUnit('mcv', s.o, s.x, s.z); e.hp = e.maks * s.hp / s.maks; }
  jurus(o, j, x, z) {
    const p = this.p[o], J = jurusDari(p.negara, j); if (!this.punya(o, J.syarat) || !(p.jurus[j] <= this.t) || j === 'rudal' && this.kurang(o)) return false; p.jurus[j] = this.t + J.jeda;
    if (j === 'pindai') { this.sorot.push({ tim: p.tim, x, z, r: J.rad, sampai: this.t + 10 }); this.hitungLihat(); for (const q of this.p) if (q.tim === p.tim) this.lapor(q.no, { j: 'pindai', x, z, r: J.rad }); }
    if (j === 'payung') { const cara = { ov: 1, nx: 2 }[p.negara] || 0; this.kejadian.push({ j: 'payung', x, z, o }); this.nanti.push({ t: this.t + 4, f: () => { if (p.kalah) return; for (let i = 0; i < 7; i++) { const c = this.petakKosong(x + (this.rnd() - .5) * 4, z + (this.rnd() - .5) * 4, 10); if (c) { const e = this.tambahUnit(i < 5 ? 'inf' : 'at', o, c[0] + .3 + this.rnd() * .4, c[1] + .3 + this.rnd() * .4); this.kejadian.push({ j: 'terjun', a: e.id, x: e.x, z: e.z, k: cara }); } } } }); }
    if (j === 'rudal') this.pamungkas(o, J, x, z);
    return true;
  }

  // Superweapon: semua ledakannya dijadwalkan di sini. Tiap ledakan diumumkan sebentar sebelum kena supaya klien bisa menggambar yang datang.
  pamungkas(o, K, x, z) {
    const s = [...this.e.values()].find(e => e.t === 'silo' && e.o === o), arah = atan2(x - s.x, z - s.z), jadwal = (t, f) => this.nanti.push({ t: this.t + t, f }), acak = () => { const a = this.rnd() * 2 * PI, k = Math.sqrt(this.rnd()) * K.rad; return [x + sin(a) * k, z + cos(a) * k]; };
    this.lapor(-1, { j: 'rudal', o, x, z, X: s.x, Z: s.z, l: K.tunda, k: K.jenis, r: K.rad, n: K.luncur || 1 });
    if (K.jenis === 'emp') return jadwal(K.tunda, () => { const id = []; for (const e of this.e.values()) if (e.o >= 0 && !this.sekutu(o, e.o) && this.jarakKe({ x, z }, e) < K.rad) { e.emp = this.t + K.lama; e.per = 0; if (e.u) { e.jalur = null; } id.push(e.id); } this.kejadian.push({ j: 'emp', x, z, r: K.rad, l: K.lama, id }); for (const p of this.p) this.hitungListrik(p.no); });
    if (K.jenis === 'bala') return jadwal(K.tunda, () => { if (this.p[o].kalah) return; for (const [t, n] of Object.entries(K.isi)) for (let i = 0; i < n; i++) { const [a, b] = acak(), c = this.petakKosong(a, b, 12); if (c) { const e = this.tambahUnit(t, o, c[0] + .5, c[1] + .5); this.kejadian.push({ j: 'terjun', a: e.id, x: e.x, z: e.z }); } } });
    // Dominasi: unit lawan berpindah pihak selamanya. Yang kebal dan pesawat bersayap tidak kena.
    if (K.jenis === 'dominasi') return jadwal(K.tunda, () => { if (this.p[o].kalah) return; const id = []; for (const e of [...this.e.values()]) { if (e.o < 0 || !this.musuh(o, e.o) || this.jarakKe({ x, z }, e) > K.rad) continue; if (!e.u) { this.sakiti(e, K.dmg, 0, o); continue; } if (e.S.kebal || e.S.udara === 'jet') continue; this.putusKendali(e); this.pindah(e, o); id.push(e.id); } this.kejadian.push({ j: 'dominasi', x, z, r: K.rad, id }); });
    // Sinar kapal induk: berputar dari tengah ke luar. Klien menghitung lintasan yang sama dari n, sela, dan rad.
    if (K.jenis === 'sinar') { jadwal(K.tunda - 3, () => this.kejadian.push({ j: 'induk', x, z, r: K.rad, l: 3, k: K.n * K.sela, n: K.n })); for (let i = 0; i < K.n; i++) jadwal(K.tunda + i * K.sela, () => { const a = i * .8, q = K.rad * Math.sqrt(i / K.n); this.ledakan(x + sin(a) * q, z + cos(a) * q, K.r, K.dmg, null, o, 0, true); }); return; }
    const buru = K.jenis === 'jelajah' || K.jenis === 'pandu' || K.jenis === 'kawanan' || K.jenis === 'rel', awal = { hulu: .9, bom: .7, jelajah: 1.4, pandu: .5, kawanan: 2, rel: .12, hujan: .6 }[K.jenis], kena = new Map();
    const pilih = () => { let k = null, bn = -1; for (const e of this.e.values()) { if (e.o < 0 || this.sekutu(o, e.o) || e.terbang || K.bangunan && e.u || this.jarakKe({ x, z }, e) > K.rad) continue; const sudah = kena.get(e.id) || 0, sisa = e.hp - sudah; if (sisa <= 0 && this.rnd() < .9) continue; const v = K.jenis === 'rel' ? e.hp : K.jenis === 'pandu' || K.jenis === 'kawanan' && !K.besar ? this.rnd() : K.besar ? (e.S.w && e.u || e.S.senj ? 3000 : 0) + e.S.harga : e.S.harga; if (v > bn) { bn = v; k = e; } } if (k) kena.set(k.id, (kena.get(k.id) || 0) + K.dmg); return k; };
    for (let i = 0; i < K.n; i++) { const t = K.tunda + i * (K.sela || (K.jenis === 'bom' ? .14 : 0)); let X = x, Z = z, id = 0; if (K.jenis === 'bom') { const d = (i / (K.n - 1) - .5) * K.pj; X = x + sin(arah) * d; Z = z + cos(arah) * d; } else if (K.petak) { X = x + (i & 1 ? 1.9 : -1.9); Z = z + (i & 2 ? 1.9 : -1.9); } else if (K.n > 1 && !buru) { if (K.jenis === 'hulu') { const a = i * 2 * PI / (K.n - 1) + arah; X = i ? x + sin(a) * (K.rad - K.r * .8) : x; Z = i ? z + cos(a) * (K.rad - K.r * .8) : z; } else [X, Z] = acak(); }
      jadwal(t - awal, () => { if (buru) { const e = pilih(); if (e) { X = e.u ? e.x : max(e.cx, min(e.cx + e.S.w, e.x + (this.rnd() - .5) * e.S.w)); Z = e.u ? e.z : max(e.cz, min(e.cz + e.S.h, e.z + (this.rnd() - .5) * e.S.h)); id = e.id; } else [X, Z] = acak(); } this.kejadian.push({ j: 'datang', k: K.jenis, a: id, x: X, z: Z, X: s.x, Z: s.z, l: awal, b: K.besar ? 1 : 0 }); });
      jadwal(t, () => { const e = this.e.get(id); if (e?.u) { X = e.x; Z = e.z; } this.kejadian.push({ j: 'ledak', x: X, z: Z, r: K.r }); if (K.n === 1 || K.jenis === 'hulu' || K.jenis === 'bom' || K.jenis === 'hujan') this.ledakan(X, Z, K.r, K.dmg, null, o, 0, true); else { if (e) this.sakiti(e, K.dmg, 0, o); this.ledakan(X, Z, K.r, K.dmg * .35, null, o, 0); } if (K.susul) { const [r, d] = K.susul; jadwal(.7, () => { this.kejadian.push({ j: 'ledak', x: X, z: Z, r: 2 }); this.ledakan(X, Z, r, d, null, o, 0, true); }); } }); }
  }

  // ---------- kabar untuk klien ----------
  data(e) { return e.u ? [e.id, e.t, e.o, round(e.x * 256), round(e.z * 256), sudut(e.r), sudut(e.tr), hp8(e), this.tanda(e), ...asal(e)] : [e.id, e.t, e.o, e.cx, e.cz, round((this.t - e.jadi) * 10) / 10, sudut(e.tr), hp8(e), this.tanda(e), ...asal(e)]; }
  tanda(e) { return (e.jln ? 1 : 0) | (this.t - (e.nembak ?? -9) < .3 ? 2 : 0) | e.vet << 2 | (e.terbang ? 16 : 0) | (e.rawat || this.t - (e.dirawat ?? -9) < 1.2 ? 32 : 0) | (e.u ? e.muat > 0 || e.S.amunisi && e.amu > 0 ? 64 : 0 : e.o >= 0 && this.kurang(e.o) ? 64 : 0) | (this.t - (e.gali ?? -9) < .3 ? 128 : 0); }
  // Hanya yang terlihat oleh pemain itu yang dikirim. Bangunan musuh yang pernah terlihat tetap diingat klien sampai tempatnya terlihat lagi.
  kabar(o, semua = false) {
    const p = this.p[o] || { tahu: this.tahuPenonton ||= new Map(), kalah: true, no: -1, tim: -1 }, buka = semua || p.kalah || !!this.selesai, v = this.vis.get(p.tim), n = this.n, baru = [], hilang = [], ubah = [];
    const tampak = (x, z) => buka || v && v[floor(min(max(z, 0), n - 1)) * n + floor(min(max(x, 0), n - 1))] > 0;
    for (const e of this.e.values()) { const l = e.o >= 0 && p.no >= 0 && this.p[e.o].tim === p.tim || tampak(e.x, e.z) && (buka || !this.samar(e, p.tim)) || !e.u && (tampak(e.cx, e.cz) || tampak(e.cx + e.S.w - .1, e.cz + e.S.h - .1)); const k = p.tahu.get(e.id); if (!l) { if (k && e.u) { p.tahu.delete(e.id); hilang.push(e.id); } continue; }
      if (!k || k.t !== e.t || k.o !== e.o) { baru.push(this.data(e)); p.tahu.set(e.id, { t: e.t, o: e.o, x: e.x, z: e.z, s: 0 }); continue; }
      const X = round(e.x * 256), Z = round(e.z * 256), r = sudut(e.r), tr = sudut(e.tr), h = hp8(e), f = this.tanda(e), s = X * 7 + Z * 65537 + r * 31 + tr * 1009 + h * 100003 + f * 1000003; if (s !== k.s) { k.s = s; ubah.push(e.id, X, Z, r, tr, h, f); } k.x = e.x; k.z = e.z; }
    for (const [id, k] of p.tahu) if (!this.e.has(id) && (!BANGUNAN[k.t] || k.o === p.no || tampak(k.x, k.z))) { p.tahu.delete(id); hilang.push(id); }
    const b = Buffer.allocUnsafe(9 + ubah.length / 7 * 10); b[0] = 1; b.writeDoubleLE(this.t, 1); for (let i = 0, q = 9; i < ubah.length; i += 7, q += 10) { b.writeUInt16LE(ubah[i], q); b.writeUInt16LE(ubah[i + 1], q + 2); b.writeUInt16LE(ubah[i + 2], q + 4); b[q + 6] = ubah[i + 3]; b[q + 7] = ubah[i + 4]; b[q + 8] = ubah[i + 5]; b[q + 9] = ubah[i + 6]; }
    const ev = this.kejadian.filter(k => k.ke === undefined ? tampak(k.x ?? -1, k.z ?? -1) || k.X !== undefined && tampak(k.X, k.Z) || k.j === 'mati' && k.o === p.no || k.a && k.x === undefined && p.tahu.has(k.a) : k.ke === -1 || k.ke === p.no).map(({ ke, ...k }) => { for (const q of ['x', 'z', 'X', 'Z', 'l', 'm', 'r']) if (k[q] !== undefined) k[q] = round(k[q] * 100) / 100; return k; });
    const tmb = []; for (const i of this.minBaru) tmb.push(i, this.min[i]);
    return { bin: b, js: baru.length || hilang.length || ev.length || tmb.length ? { t: 'k', w: this.t, ...(baru.length && { b: baru }), ...(hilang.length && { h: hilang }), ...(ev.length && { e: ev }), ...(tmb.length && { m: tmb }) } : null };
  }
  bersihKabar() { this.kejadian = []; this.minBaru.clear(); }
  hud(o) {
    const p = this.p[o]; if (!p) return null; const milikku = [...this.e.values()].filter(e => e.o === o), titik = milikku.filter(e => e.titik).map(e => [e.id, ...e.titik]);
    return { t: 'hud', u: floor(p.uang), h: p.hasil, g: p.guna, a: Object.fromEntries(Object.entries(p.antre).map(([k, v]) => [k, v.map(i => [i.t, round(i.maju * 200) / 200, i.siap ? 2 : i.tahan ? 1 : i.kosong ? 3 : 0])])), b: Object.keys(BANGUNAN).concat(URUT_INF, URUT_VEH, URUT_LAUT).filter(t => this.boleh(o, t)), x: Object.keys(BANGUNAN).concat(URUT_INF).filter(t => apa(p.negara, t).batas && this.penuh(o, t)), j: Object.fromEntries(Object.entries(JURUS).filter(([, J]) => this.punya(o, J.syarat)).map(([j, J]) => [j, max(0, Math.ceil(p.jurus[j] - this.t))])), k: titik, r: this.punya(o, 'radar') && !this.kurang(o) ? 1 : 0, m: Object.values(p.utama), l: p.kalah ? 1 : 0, amu: milikku.filter(e => e.S.amunisi).map(e => [e.id, e.amu]) };
  }
}
const asal = e => e.asal >= 0 && e.asal !== e.o ? [e.asal] : [], sudut = r => round((r % (2 * PI) + 2 * PI) % (2 * PI) / (2 * PI) * 256) & 255, hp8 = e => max(1, min(255, Math.ceil(e.hp / e.maks * 255)));
