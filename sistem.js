// Sistem tambahan simulasi: riset dan doktrin, bangunan yang tersambung, titik wilayah, jembatan, ranjau, cuaca, kemampuan jenderal, dan penerbangan jet.
import { SENJATA, BANGUNAN, SAMBUNG, celah, RISET, DOKTRIN, JENDERAL, NEGARA, naikkan, daftarUbah, bertahan, dariGedung, URUT_RISET, kali, saatIni, CUACA } from './public/data.js';
const { hypot, atan2, cos, sin, abs, min, max, floor, round, PI } = Math;
const beda = (a, b) => { let d = (a - b) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; }, putarKe = (a, b, s) => { const d = beda(b, a); return abs(d) <= s ? b : a + Math.sign(d) * s; };

export const Sistem = {
  // ---------- sifat unit: nilai dasar ditambah riset, doktrin, dan jenderal pemiliknya ----------
  sifat(e) {
    if (!e.S0) e.S0 = e.S; let S = e.S0; if (e.o >= 0) { const p = this.p[e.o]; S = naikkan(S, p.kunci, p.ubah); if (e.t === 'hanud' && e.sb > 0) S = naikkan(S, p.kunci + '~', [...p.ubah, { bgn: { jarak: S.jarak * e.sb } }]); }
    if (e.tanam) { e.Sa = S; e.S = bertahan(S); } else if (e.rumah) { e.Sa = S; e.S = e.lebarRumah ? dariGedung(S, e.lebarRumah) : S; } else e.S = S; for (const u of e.huni || []) this.sifat(u); return e;
  },
  // Dipanggil setiap kali daftar pengubah pemain bertambah. Timnya diberi tahu supaya klien menghitung angka yang sama.
  segarkanSifat(p, kabari = true) {
    const l = [...p.riset].map(k => 'r:' + k); if (p.doktrin) l.push('d:' + p.doktrin); if (p.jenderal) l.push('j:' + p.jenderal); p.daftar = l; p.kunci = l.join(); p.ubah = daftarUbah(l); const mod = { ...NEGARA[p.negara].mod['*'] };
    for (const m of [...[...p.riset].map(k => RISET[k].mod), DOKTRIN[p.doktrin]?.mod, JENDERAL[p.jenderal]?.mod]) for (const k in m || {}) mod[k] = (mod[k] || 1) * m[k]; p.mod = mod;
    for (const e of this.e.values()) if (e.o === p.no) this.sifat(e); if (kabari) for (const q of this.p) if (q.tim === p.tim) this.lapor(q.no, { j: 'sifat', o: p.no, l });
  },
  bolehRiset(p, k) { return Object.hasOwn(RISET, k) && this.punya(p.no, 'lab') && !p.riset.has(k) && (!RISET[k].syarat || p.riset.has(RISET[k].syarat)); },
  langkahRiset(p, dt) {
    const a = p.antre.riset, it = a[0]; if (!it || it.tahan) return; const S = RISET[it.t]; let v = 0; for (const e of this.e.values()) if (e.t === 'lab' && e.o === p.no) v = max(v, 1 + (e.sb || 0)); if (!v) return; if (!this.bolehRiset(p, it.t)) { p.uang += it.bayar; a.shift(); return; }
    this.cicil(p, it, S, dt * v * (1 + (p.negeri?.cepat.riset || 0)) * (this.kurang(p.no) ? .5 : 1)); if (it.maju >= 1) { a.shift(); p.riset.add(it.t); this.segarkanSifat(p); this.hitungListrik(p.no); this.lapor(p.no, { j: 'riset', t: it.t }); }
  },
  perintahRiset(p, m) {
    const a = p.antre.riset; if (m.c === 'riset') { const lama = a.find(i => i.t === m.b); if (lama) { lama.tahan = false; return; } if (typeof m.b === 'string' && a.length < 6 && Object.hasOwn(RISET, m.b) && this.punya(p.no, 'lab') && !p.riset.has(m.b) && (!RISET[m.b].syarat || p.riset.has(RISET[m.b].syarat) || a.some(i => i.t === RISET[m.b].syarat))) a.push({ t: m.b, maju: 0, bayar: 0 }); }
    else if (m.c === 'batalriset') { const i = a.findIndex(q => q.t === m.b); if (i < 0) return; if (!a[i].tahan && a[i].maju > 0) a[i].tahan = true; else { p.uang += a[i].bayar; const k = a[i].t; a.splice(i, 1); p.antre.riset = a.filter(q => { if (RISET[q.t].syarat !== k) return true; p.uang += q.bayar; return false; }); } }
    else if (m.c === 'doktrin' && !p.doktrin && typeof m.d === 'string' && Object.hasOwn(DOKTRIN, m.d) && this.punya(p.no, 'lab')) { p.doktrin = m.d; this.segarkanSifat(p); for (const q of this.p) if (q.tim === p.tim) this.lapor(q.no, { j: 'doktrin', o: p.no, d: m.d }); }
  },

  // ---------- bangunan berdempetan ----------
  hitungSambung(o) {
    const l = [...this.e.values()].filter(e => !e.u && e.o === o && !e.S.remeh); for (const e of l) { let v = 0; for (const [t, dgn, tb, maks] of SAMBUNG) { if (t !== e.t) continue; let n = 0; for (const q of l) if (q !== e && q.t === dgn && celah(e.cx, e.cz, e.S.w, e.S.h, q.cx, q.cz, q.S.w, q.S.h) <= 1) n++; v += tb * min(maks, n); } const lama = e.sb; e.sb = v; if (e.t === 'hanud' && lama !== v) this.sifat(e); }
  },

  // ---------- titik wilayah ----------
  // Tiap detik: satu tim saja yang berdiri di dekatnya, penguasaannya naik. Ada dua tim, macet. Kosong, turun lagi.
  detikWilayah() {
    for (const b of this.wilayah) {
      const hadir = new Map(); for (const u of this.e.values()) if (u.u && !u.S.udara && !u.S.sekali && !!u.S.laut === !!b.S.apung && abs(u.x - b.x) < 8 && abs(u.z - b.z) < 8 && this.jarakKe(u, b) < (b.S.apung ? 4.6 : 3.6)) { const t = this.p[u.o].tim; hadir.set(t, [...(hadir.get(t) || []), u.o]); }
      const tim = b.o >= 0 ? this.p[b.o].tim : -1, k = b.rb ||= { tim: -1, v: 0 }; b.ribut = hadir.size > 1 ? 1 : 0;
      if (hadir.size === 1) { const [[t, os]] = hadir; if (t === tim) k.v = 0; else { if (k.tim !== t) { k.tim = t; k.v = 0; } k.v += (.08 + .02 * min(4, os.length)); if (k.v >= 1) { const n = {}; for (const o of os) n[o] = (n[o] || 0) + 1; const o = +Object.keys(n).sort((a, c) => n[c] - n[a])[0], lama = b.o; k.v = 0; k.tim = -1; this.alih(b, o); for (const q of this.p) if (q.tim === t) this.lapor(q.no, { j: 'wilayah', t: b.t, o, x: b.x, z: b.z }); else if (lama >= 0 && q.tim === tim) this.lapor(q.no, { j: 'lepaswilayah', t: b.t, x: b.x, z: b.z }); } } } else if (!hadir.size) k.v = max(0, k.v - .05);
      if (b.o < 0) continue; const p = this.p[b.o]; if (b.S.wilayah === 'uang') { const u = round(18 * (p.mod.uang || 1)); p.uang += u; p.stat.wilayah = (p.stat.wilayah || 0) + u; } else for (const j in p.jurus) if (p.jurus[j] > this.t) p.jurus[j] -= .2;
    }
  },

  // ---------- jembatan ----------
  rusakJembatan(x, z, r, dmg) {
    const kena = new Set(); for (let b = floor(z - r); b <= floor(z + r); b++) for (let a = floor(x - r); a <= floor(x + r); a++) { const k = this.jbtDi.get(b * this.n + a); if (k !== undefined && hypot(a + .5 - x, b + .5 - z) <= r + .6) kena.add(k); }
    for (const k of kena) { const j = this.jembatan[k]; if (j.rusak) continue; j.hp -= dmg; if (j.hp <= 0) this.ubahJembatan(k, true); else this.kabarJembatan(k); }
  },
  // Sisa kekuatan jembatan dan kemajuan perbaikannya, dikirim tiap berubah seperduabelas bagian. l: sisa perbaikan 0 sampai 1, 0 kalau tidak sedang diperbaiki.
  kabarJembatan(k) { const j = this.jembatan[k], h = Math.ceil(j.hp / j.maks * 12), l = j.kerja ? max(1, Math.ceil(j.kerja.sisa / j.kerja.lama * 12)) : 0; if (j.kh === h && j.kl === l) return; j.kh = h; j.kl = l; this.lapor(-1, { j: 'jbthp', n: k, h: j.rusak ? 0 : h, k: l }); },
  ubahJembatan(k, rusak) {
    const j = this.jembatan[k]; j.rusak = rusak; j.hp = j.maks; j.kerja = null; j.kh = 12; j.kl = 0; for (const i of j.sel) this.darat[i] = rusak ? 0 : 1; this.versi++; this.lapor(-1, { j: 'jembatan', n: k, r: rusak ? 1 : 0, x: j.x, z: j.z }); if (!rusak) return;
    const di = new Set(j.sel); for (const e of [...this.e.values()]) if (e.u && !e.S.udara && !e.S.laut && !e.S.amfibi && di.has(this.sel(e.x, e.z))) this.hancur(e, null);
  },
  perbaikiJembatan(e, p, dt) {
    const j = this.jembatan[p.n]; if (!j || !this.perluPerbaikan(p.n)) return this.berikut(e); let d = 1e9; for (const i of j.sel) d = min(d, hypot(i % this.n + .5 - e.x, (i / this.n | 0) + .5 - e.z));
    if (d > 1.9) { if (!p.di) { let b = null, bn = 1e9; const m = this.medan(this.sel(e.x, e.z), this.Lx(e)).d; for (const i of j.sel) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const q = i + c * this.n + a; if (m[q] < bn) { bn = m[q]; b = q; } } if (!b || bn === 65535) return this.berikut(e); p.di = [b % this.n + .5, (b / this.n | 0) + .5]; } this.menuju(e, ...p.di, dt); return; }
    if (!this.mulaiPerbaikan(e.o, p.n)) return this.berikut(e); e.gali = this.t; if (this.majuPerbaikan(p.n, dt)) this.berikut(e);
  },
  perluPerbaikan(n) { const j = this.jembatan[n]; return !!j && (j.rusak || j.hp < j.maks); },
  // Dibayar sekali di awal dan dikerjakan bersama: makin banyak insinyur makin cepat.
  mulaiPerbaikan(o, n) {
    const j = this.jembatan[n], p = this.p[o]; if (j.kerja) return true; const luka = j.rusak ? 1 : 1 - j.hp / j.maks, b = j.rusak ? 500 : max(50, round(luka * 300)); if (p.uang < b) { this.lapor(o, { j: 'dana' }); return false; }
    p.uang -= b; j.kerja = { o, lama: 1 + 4 * luka, sisa: 1 + 4 * luka, alat: 0 }; this.kabarJembatan(n); return true;
  },
  majuPerbaikan(n, dt) { const j = this.jembatan[n]; j.kerja.sisa -= dt; if (j.kerja.sisa <= 0) { this.ubahJembatan(n, false); return true; } this.kabarJembatan(n); return false; },
  // Alat perbaikan: tanpa insinyur, setengah kecepatan, asal ada unit darat atau bangunan sendiri di dekatnya.
  alatJembatan(o, n) {
    const j = this.jembatan[n]; if (!this.perluPerbaikan(n)) return; let dekat = false; for (const e of this.e.values()) if (e.o === o && !e.S.udara && !e.S.laut && !e.S.ranjau && hypot(e.x - j.x, e.z - j.z) < 14) { dekat = true; break; }
    if (!dekat) { this.lapor(o, { j: 'jbtjauh', x: j.x, z: j.z }); return; } if (this.mulaiPerbaikan(o, n)) j.kerja.alat = 1;
  },
  langkahJembatan(dt) { for (let n = 0; n < this.jembatan.length; n++) if (this.jembatan[n].kerja?.alat) this.majuPerbaikan(n, dt * .5); },

  // ---------- heli angkut dan kapal pendarat ----------
  // Petak mendarat yang lapang di dekat (x, z) dan tidak dipakai heli angkut lain.
  tempatDarat(e, x, z, R = 16) {
    const lain = [...this.e.values()].filter(q => q !== e && q.S.bawa && q.S.udara && (!q.terbang || (q.p.k === 'darat' || q.p.k === 'turun') && q.p.x !== undefined)).map(q => q.terbang ? q.p : q), n = this.n, sepi = (X, Z) => !lain.some(q => hypot(q.x - X - .5, q.z - Z - .5) < 1.9);
    const c = this.petakKosong(x, z, R, (X, Z) => { if (!sepi(X, Z)) return false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!this.lewat((Z + j) * n + X + i)) return false; return true; }) || this.petakKosong(x, z, R, sepi); return c && [c[0] + .5, c[1] + .5];
  },
  // Angkutan mendatangi calon penumpangnya: heli mendarat di dekat mereka, kapal merapat ke pantai terdekat.
  jemput(s, l) {
    const x = l.reduce((a, e) => a + e.x, 0) / l.length, z = l.reduce((a, e) => a + e.z, 0) / l.length, d = hypot(s.x - x, s.z - z); s.jemputT = this.t + 5;
    if (s.S.laut) { if (d > 5) this.perintahGerak([s], x, z); return; } if (!s.terbang && d < 7) { s.q = []; s.p = { k: 'darat', x: s.x, z: s.z }; return; }
    const c = this.tempatDarat(s, x, z); if (!c) { this.lapor(s.o, { j: 'takturun', x, z }); return; } s.q = []; s.p = { k: 'darat', x: c[0], z: c[1] };
  },
  naik(e, s, dt) {
    const d = hypot(s.x - e.x, s.z - e.z), diam = s.p.k === 'diam';
    if (s.terbang) { if (diam && !(s.jemputT > this.t)) this.jemput(s, [e]); const q = s.p.k === 'darat' ? s.p : s; if (hypot(q.x - e.x, q.z - e.z) > 2) this.menuju(e, q.x, q.z, dt); return; }
    if (d < (s.S.laut ? 3.9 : 1.6)) { if (s.sentuh > this.t || s.naikT > this.t) return; s.naikT = this.t + .12; this.huni(e, s); return; }
    if (!s.S.laut || e.S.amfibi) return this.menuju(e, s.x, s.z, dt);
    // Tepi pantai yang terdekat dari kapal, dihitung sekali untuk semua penumpang selama kapalnya tidak pindah.
    if (!s.tepi || hypot(s.tepi[2] - s.x, s.tepi[3] - s.z) > 1 || s.tepi[4] !== this.versi) { const m = this.medan(this.sel(e.x, e.z), this.Lx(e)).d, c = this.petakKosong(s.x, s.z, 9, (X, Z) => m[Z * this.n + X] < 65535); s.tepi = [c ? c[0] + .5 : 0, c ? c[1] + .5 : 0, s.x, s.z, this.versi]; }
    if (s.tepi[0] && hypot(s.tepi[0] - s.x, s.tepi[1] - s.z) < 3.7) this.menuju(e, s.tepi[0], s.tepi[1], dt); else if (diam && !(s.jemputT > this.t)) this.jemput(s, [e]); if (!e.jln) e.macet += dt;
  },
  // Turun ke (p.x, p.z), lalu menunggu sampai semua yang dipanggil sudah naik.
  mendarat(e, p, dt) {
    if (e.terbang) { if (hypot(p.x - e.x, p.z - e.z) > .15) this.maju(e, p.x, p.z, dt); else { e.terbang = false; e.sentuh = this.t + .9; p.batas = this.t + 60; } return; }
    if (this.t < max(e.sentuh || 0, p.tunggu || 0)) return; if (this.t < (p.batas ??= this.t + 60)) for (const u of this.e.values()) if (u.u && u.o === e.o && u.p.k === 'huni' && u.p.id === e.id) { p.tunggu = this.t + .6; return; } this.berikut(e);
  },
  turunkan(e, p, dt) {
    if (!e.huni?.length) { if (e.S.udara && !e.terbang && this.t < e.sentuh) return; return this.berikut(e); } const gagal = () => { this.lapor(e.o, { j: 'takturun', x: e.x, z: e.z }); this.berikut(e); };
    if (e.S.udara) { if (p.x === undefined) { const c = this.tempatDarat(e, e.x, e.z); if (!c) return gagal(); [p.x, p.z] = c; } if (e.terbang) { if (hypot(p.x - e.x, p.z - e.z) > .15) this.maju(e, p.x, p.z, dt); else { e.terbang = false; e.sentuh = this.t + .9; } return; } if (this.t < e.sentuh) return; this.usir(e); if (e.huni.length) this.berikut(e); e.sentuh = this.t + .7; return; }
    if (e.S.laut) {
      const bisa = () => !!this.petakKosong(e.x, e.z + 1, 4, null, e.huni[0].S.L);
      if (p.x === undefined) { if (bisa()) { this.usir(e); return this.berikut(e); } const m = this.medan(this.sel(e.x, e.z), this.Lx(e)).d, n = this.n, c = this.petakKosong(e.x, e.z, 60, (X, Z) => m[Z * n + X] < 65535 && !!this.petakKosong(X, Z, 3, null, 0), 1); if (!c) return gagal(); p.x = c[0] + .5; p.z = c[1] + .5; p.n = 1; }
      if (!this.sampai(e, p, dt)) return;
    }
    this.usir(e); this.berikut(e);
  },

  // ---------- ranjau ----------
  langkahRanjau() {
    for (const [c, id] of this.ranjau) { const m = this.e.get(id); if (!m) { this.ranjau.delete(c); continue; } let kena = 0; for (let j = -1; j <= 1 && !kena; j++) for (let i = -1; i <= 1 && !kena; i++) for (const u of this.ember.get((m.x >> 1) + i + ((m.z >> 1) + j) * 256) || []) { if (u.S.udara || !m.S.apung !== !u.S.laut || !this.e.has(u.id) || !this.musuh(m.o, u.o)) continue; const d = hypot(u.x - m.x, u.z - m.z); if (u.t === 'tek') { if (d < 1.3) { this.kejadian.push({ j: 'jinak', x: m.x, z: m.z }); this.hancur(m, u.o); this.ranjau.delete(c); kena = 2; break; } } else if (d < .55 + u.S.rad * .5) { kena = 1; break; } }
      if (kena === 1) { this.ranjau.delete(c); const { x, z, o } = m; const { r, dmg } = m.S.ranjau; this.hancur(m, null); this.kejadian.push({ j: 'ledak', x, z, r: r + .1 }); this.ledakan(x, z, r, dmg, null, o, 0); } }
  },

  // ---------- cuaca dan waktu ----------
  // Malam dan badai mengurangi jarak pandang. Perhitungan siang malam sama di klien (saatIni di data.js).
  urusCuaca() {
    if (!this.opsi.cuaca) return; if (!(this.cuaca.sampai > this.t)) { const l = CUACA[this.peta.tema], k = this.cuaca.k === 'cerah' && this.t > 60 && this.rnd() < .75 ? l[this.rnd() * l.length | 0] : 'cerah'; this.cuaca = { k, mulai: this.t, sampai: this.t + (k === 'cerah' ? 90 + this.rnd() * 110 : 60 + this.rnd() * 60) }; this.lapor(-1, { j: 'cuaca', k, l: this.cuaca.sampai - this.t }); }
    const lk = round((1 - .28 * saatIni(this.t).gelap) * (this.cuaca.k === 'cerah' ? 1 : this.cuaca.k === 'hujan' ? .86 : .74) * 20) / 20; this.lk = lk;
  },
  pandang(e) { return e.S.lihat * (e.u ? this.lk : (1 + this.lk) / 2); },

  // ---------- kemampuan jenderal ----------
  kuasa(o, K, x, z) {
    const p = this.p[o], kawan = (r, f) => { for (const e of [...this.e.values()]) if (e.o >= 0 && this.sekutu(o, e.o) && this.jarakKe({ x, z }, e) < r) f(e); }; if (K.jenis !== 'dana') this.kejadian.push({ j: 'kuasa', k: K.jenis, x, z, r: K.rad, l: K.lama || 0, o });
    switch (K.jenis) {
      case 'pulih': kawan(K.rad, e => { if (e.u) { e.hp = min(e.maks, e.hp + e.maks * .6); e.dirawat = this.t; } }); break;
      case 'aegis': kawan(K.rad, e => { e.aegis = this.t + K.lama; }); break;
      case 'semangat': kawan(K.rad, e => { if (e.u) e.semangat = this.t + K.lama; }); break;
      case 'dana': p.uang += K.dana; this.lapor(o, { j: 'bonus', n: K.dana }); break;
      case 'emp': this.pamungkas(o, { jenis: 'emp', rad: K.rad, lama: K.lama, tunda: 1, n: 1, diam: 1 }, x, z); break;
      case 'bom': this.pamungkas(o, { jenis: 'bom', rad: K.rad, n: 18, r: 1.3, dmg: 210, tunda: 3.2, sela: .09, pj: 11, diam: 1 }, x, z); break;
    }
  },

  // ---------- pesawat bersayap ----------
  // Tempat parkir ke-s di pangkalan, perluasan bandara, atau geladak kapal induk.
  padPos(l, s) {
    if (l.u) { const c = cos(l.r), k = sin(l.r), lx = .5, lz = -1.75 + s * .95; return [l.x + c * lx + k * lz, l.z - k * lx + c * lz]; }
    if (l.t === 'apron') return [l.cx + .75 + (s % 2) * 1.5, l.cz + .75 + (s >> 1) * 1.5]; return s > 3 ? [l.cx + 5, l.cz + .8 + (s - 4) * 1.45] : [l.cx + .75 + (s % 2) * 1.35, l.cz + .85 + (s >> 1) * 1.4];
  },
  bebasPad(o) { let kapal = null; for (const l of this.e.values()) if (l.pad && l.o === o) { const s = l.pad.indexOf(0); if (s >= 0) { if (!l.u) return [l, s]; kapal ||= [l, s]; } } return kapal; },
  parkir(e, l, s) { const b = this.e.get(e.pangkalan); if (b?.pad && b.pad[e.slot] === e.id) b.pad[e.slot] = 0; e.pangkalan = l.id; e.slot = s; l.pad[s] = e.id; },
  // Landasan: ujung awal, arah, dan panjang. Perluasan bandara memakai landasan pangkalan terdekat. Yang menempel ke tepi peta dipakai dari ujung satunya.
  landasan(b) {
    if (b.u) { const c = cos(b.r), s = sin(b.r); return { x: b.x - c * .3 - s * 2.1, z: b.z + s * .3 - c * 2.1, r: b.r, l: 4.5, b }; }
    let l = b; if (b.t !== 'lanud') { let d = 1e9; for (const e of this.e.values()) if (e.t === 'lanud' && e.o === b.o) { const q = hypot(e.x - b.x, e.z - b.z); if (q < d) { d = q; l = e; } } }
    const w = l.S.w, z = l.cz + l.S.h - .5; return l.cx < 9 ? { x: l.cx + w - .4, z, r: -PI / 2, l: w - .8, b: l } : { x: l.cx + .4, z, r: PI / 2, l: w - .8, b: l };
  },
  taksi(e, X, Z, dt) { const dx = X - e.x, dz = Z - e.z, d = hypot(dx, dz); if (d < .1) return true; const a = atan2(dx, dz); e.r = putarKe(e.r, a, 5 * dt); if (abs(beda(a, e.r)) < .8) { const v = min(d, 1.9 * dt); e.x += dx / d * v; e.z += dz / d * v; } return false; },
  gerakJet(e, dt) {
    const S = e.S, p = e.p, V = S.vtol, b = this.e.get(e.pangkalan), mau = () => ['serang', 'gerak', 'sapu', 'paksa'].includes(p.k) && e.amu > 0; e.alt ??= 0;
    if (!e.terbang) {
      if (!b) { e.terbang = true; e.fase = 0; e.v = 2; } else {
        if (b.u) { if (e.bx !== undefined) { e.x += b.x - e.bx; e.z += b.z - e.bz; } e.bx = b.x; e.bz = b.z; } e.alt = max(0, e.alt - dt * (V ? .8 : 2)); const R = e.fase ? this.landasan(b) : null, maju = () => { e.r = R.r; e.x += sin(R.r) * e.v * dt; e.z += cos(R.r) * e.v * dt; return (e.x - R.x) * sin(R.r) + (e.z - R.z) * cos(R.r); };
        if (e.fase === 1) { if (!mau()) e.fase = 4, e.v = 0; else if (this.taksi(e, R.x, R.z, dt)) { e.x = R.x; e.z = R.z; e.r = putarKe(e.r, R.r, 3.5 * dt); if (abs(beda(e.r, R.r)) < .05 && !(R.b.sibuk > this.t)) { R.b.sibuk = this.t + 1.2; e.fase = 2; e.v = .4; } } }
        else if (e.fase === 2) { e.v = min(S.laju * .9, e.v + dt * 6); if (maju() > R.l * .9) { e.terbang = true; e.fase = 0; e.lurus = this.t + .55; e.bx = undefined; } }
        else if (e.fase === 4) { if (e.v > 1.4) { e.v = max(1.4, e.v - dt * 5); if (maju() > R.l) e.v = 1.4; } else if (this.taksi(e, ...this.padPos(b, e.slot), dt)) { e.fase = 0; e.v = 0; } }
        else {
          const [x, z] = this.padPos(b, e.slot); e.x = x; e.z = z; e.r = putarKe(e.r, b.u ? b.r : 0, 3 * dt); if (e.hp < e.maks) e.hp = min(e.maks, e.hp + e.maks * .03 * dt); if (e.amu < S.amunisi && !(b.u ? 0 : this.kurang(e.o))) { e.isi += dt * (this.p[e.o].mod.isiJet || 1) * (1 + (b.sb || 0)); if (e.isi > 3.5) { e.isi = 0; e.amu++; } }
          if (mau()) { if (V) { e.terbang = true; e.v = 0; e.lurus = this.t + .7; e.bx = undefined; } else e.fase = 1; } else if (S.siaga && p.k === 'diam' && e.amu >= S.amunisi && this.tik % 20 === e.id % 20) { const m = this.sasaranDekat(e, 20); if (m) e.p = { k: 'serang', id: m.id }; }
        }
        return;
      }
    }
    let naik = 1, X, Z, s = null, belok = p.k === 'pulang' ? 3.4 : 2.5; e.bx = undefined; e.v = min(S.laju, (e.v || 0) + dt * (V && e.alt < .5 ? .6 : 6));
    if (e.amu <= 0 || p.k === 'pulang' || p.k === 'diam') { if (e.amu <= 0 && p.k !== 'diam') e.p = { k: 'pulang' };
      if (!b) { e.pangkalan = 0; e.dekat = 0; const k = this.bebasPad(e.o); if (k) this.parkir(e, ...k); if (!e.pangkalan) { e.lapar = (e.lapar || 0) + dt; if (e.lapar > 25) return this.hancur(e, null); } X = e.x + sin(e.r + .8) * 3; Z = e.z + cos(e.r + .8) * 3; }
      else {
        const turun = () => { e.terbang = false; e.fase = 4; e.p = { k: 'diam' }; e.q = []; e.lapar = e.dekat = e.antri = 0; }; e.antri = (e.antri || 0) + dt;
        if (V || e.antri > 40) { [X, Z] = this.padPos(b, e.slot); const d = hypot(X - e.x, Z - e.z); if (d < 4) e.v = max(1.2, S.laju * d / 4); if (d < .35) { e.x = X; e.z = Z; e.v = 0; turun(); e.fase = 0; return; } if (d < 2.5) { e.r = putarKe(e.r, atan2(X - e.x, Z - e.z), 9 * dt); naik = max(.55, d / 2.5); } }
        else {
          const R = this.landasan(b), hx = sin(R.r), hz = cos(R.r), dx = e.x - R.x, dz = e.z - R.z, k = dx * hx + dz * hz, sisi = abs(dx * hz - dz * hx), J = 7;
          if (!e.dekat) { X = min(max(R.x - hx * J, 1), this.n - 1); Z = min(max(R.z - hz * J, 1), this.n - 1); const d = hypot(X - e.x, Z - e.z); e.v = min(e.v, max(3.6, 3 + d)); belok = 4; if (d < 1.5) e.dekat = 1; }
          else { e.v = max(3.4, e.v - dt * 7); belok = 4; X = R.x + hx * (k + 1.8); Z = R.z + hz * (k + 1.8); naik = min(1, max(0, -k / 6)); if (k > -.2) { if (sisi < .4 && abs(beda(e.r, R.r)) < .5) { const q = R.b; q.sibuk = max(q.sibuk || 0, this.t + .5); e.x = R.x + hx * max(0, k); e.z = R.z + hz * max(0, k); turun(); return; } e.dekat = 0; } }
        }
      } }
    else if (p.k === 'serang') { s = this.e.get(p.id); if (!s || !this.terlihat(e.o, s) && s.u || !this.bisa(e, s)) { this.berikut(e); if (e.p.k === 'diam') e.p = { k: 'pulang' }; return; } X = s.x; Z = s.z; }
    else { X = p.x; Z = p.z; const d = hypot(X - e.x, Z - e.z); if (p.k === 'sapu' || p.k === 'gerak') { const m = p.k === 'sapu' ? this.sasaranDekat(e, S.jarak + 4) : null; if (m) { s = m; X = m.x; Z = m.z; } else if (d < 3) { p.putar = (p.putar || 0) + dt; if (p.putar > (p.ulang ? .1 : 8)) { this.berikut(e); if (e.p.k === 'diam') e.p = { k: 'pulang' }; } X = e.x + sin(e.r + 1.1) * 3; Z = e.z + cos(e.r + 1.1) * 3; } } }
    if (p.k !== 'pulang' && p.k !== 'diam') e.antri = e.dekat = 0; e.alt += min(dt * (V && !b ? 1 : 1.1), max(-dt * 1.6, naik - e.alt));
    const d = hypot(X - e.x, Z - e.z), serbu = s || p.k === 'paksa' && e.amu > 0; if (serbu && e.jauh) { if (d > 6.5) e.jauh = false; else { X = e.x + sin(e.r) * 5; Z = e.z + cos(e.r) * 5; } } else if (serbu && d < 1.6) e.jauh = true;
    const a = atan2(X - e.x, Z - e.z); if (!(e.lurus > this.t)) e.r = putarKe(e.r, a, belok * dt); const kc = e.v * (this.cuaca.k === 'badai' ? .85 : 1); e.x = min(max(e.x + sin(e.r) * kc * dt, .5), this.n - .5); e.z = min(max(e.z + cos(e.r) * kc * dt, .5), this.n - .5); e.tr = e.r;
    if (serbu && !e.jauh && d < S.jarak && abs(beda(a, e.r)) < .3 && e.cd <= 0 && this.tembak(e, s, X, Z, dt)) { e.amu--; e.isi = 0; }
  },
  // Drone tidak pernah diam: berputar di sekitar titiknya, atau di sekitar sasaran sambil menembak.
  putari(e, x, z, R, dt) { const a = atan2(e.x - x, e.z - z) + .55, k = min(R, hypot(e.x - x, e.z - z) + .5), m = this.n - 1.5; this.maju(e, min(max(x + sin(a) * max(k, R * .7), 1.5), m), min(max(z + cos(a) * max(k, R * .7), 1.5), m), dt * .62); },

  // Menembus tembok lawan kalau tidak ada jalan memutar.
  terobos(e, i) {
    const L = this.Lx(e) | 256, d = this.medan(i, L).d, n = this.n, c = this.sel(e.x, e.z); if (d[c] === 65535) return null; let b = d[c], q = c; for (let j = -1; j <= 1; j++) for (let a = -1; a <= 1; a++) { const v = c + j * n + a; if ((j && a) || d[v] >= b) continue; b = d[v]; q = v; }
    if (q !== c && this.dinding[q] && !this.lewat(q, this.Lx(e))) { e.halang = this.blok[q]; e.halangT = this.tik; return null; } return q === c ? null : [q % n + .5, (q / n | 0) + .5];
  },
  bongkarHalangan(e, dt) {
    const s = this.e.get(e.halang), w = e.S.w; if (!s || !w || this.sekutu(e.o, s.o) || kali(w, 'bangunan') <= 0 && !SENJATA[w].cakram) return; e.macet = 0; if (this.jarakKe(e, s) <= e.S.jarak) this.tembak(e, s, s.x, s.z, dt);
  },
};
