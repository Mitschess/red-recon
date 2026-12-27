// Satu room: lobi, lalu pertandingan.
import { randomBytes, randomInt } from 'node:crypto'; import { Sim } from './sim.js'; import { Bot } from './bot.js'; import { Bertahan } from './bertahan.js'; import { SIDIK, tulis, rekor } from './simpanan.js'; import { rakitPeta, maksPeta, PETA, TEMA, UKURAN, MAKS_PETA } from './peta.js';
import { TICK, WARNA, NEGARA, DAFTAR_NEGARA, JENDERAL, MAKS_PEMAIN } from './public/data.js';
const LAJU = [.6, .8, 1, 1.2, 1.45, 1.75, 2.1], SAKLAR = ['super', 'laut', 'singkat', 'lipat', 'peti', 'sekutuBangun', 'wilayah', 'cuaca', 'kabut', 'penonton'], bulat = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, TINGKAT = ['mudah', 'sedang', 'sulit'], MAKS_PENONTON = 8, NAMA_BOT = ['Falcon', 'Tempest', 'Granite', 'Komodo', 'Wolf', 'Shadow', 'Viper', 'Thunder', 'Raven', 'Titan', 'Cobra', 'Blizzard', 'Phantom', 'Jaguar', 'Onyx'], JEN = Object.keys(JENDERAL);
export class Room {
  constructor(kode, umum = true) { this.kode = kode; this.umum = umum; this.anggota = []; this.penonton = []; this.host = 0; this.idBaru = 1; this.fase = 'lobi'; this.atur = { peta: 'penjuru4', tema: 'tropis', ukuran: 'sedang', maks: 4, benih: randomInt(1e9), laut: true, uang: 10000, laju: 2, unitAwal: 6, super: true, singkat: true, lipat: true, peti: true, sekutuBangun: true, wilayah: true, cuaca: true, kabut: false, penonton: true, mode: '', tingkat: 'sedang' }; this.kosong = 0; }
  // ---------- lobi ----------
  bebasWarna() { return WARNA.findIndex((_, i) => !this.anggota.some(a => a.warna === i)); }
  bebasTim() { for (let i = 0; i < MAKS_PEMAIN; i++) if (!this.anggota.some(a => a.tim === i)) return i; return 0; }
  tambah(nama, ws, bot = null) { const a = { id: this.idBaru++, nama, negara: bot ? DAFTAR_NEGARA[randomInt(DAFTAR_NEGARA.length)] : 'id', jenderal: bot ? JEN[randomInt(JEN.length)] : 'baja', warna: this.bebasWarna(), tim: this.bebasTim(), tempat: -1, siap: !!bot, bot, ws, token: randomBytes(12).toString('hex'), hilang: 0, no: -1 }; this.anggota.push(a); if (!this.host && !bot) this.host = a.id; return a; }
  buang(a) { this.anggota = this.anggota.filter(q => q !== a); this.penonton = this.penonton.filter(q => q !== a); if (this.host === a.id) this.host = this.manusia()[0]?.id || 0; this.kabarkan(); }
  // Semua orang yang tersambung, penonton di urutan belakang.
  semuaOrang() { return [...this.anggota, ...this.penonton]; }
  manusia() { return this.semuaOrang().filter(a => !a.bot && a.ws); }
  // ---------- penonton: tidak punya pasukan, melihat seluruh peta, tidak bisa memberi perintah ----------
  tambahPenonton(nama, ws) { const a = this.jadiPenonton({ id: this.idBaru++, nama, ws, token: randomBytes(12).toString('hex'), hilang: 0 }); if (!this.host) this.host = a.id; return a; }
  jadiPenonton(a) { this.anggota = this.anggota.filter(q => q !== a); Object.assign(a, { nonton: true, bot: null, no: -1, tim: -1, warna: -1, tempat: -1, siap: true, sudut: 0, tahu: new Map() }); this.penonton.push(a); return a; }
  jadiPemain(a) { this.penonton = this.penonton.filter(q => q !== a); Object.assign(a, { nonton: false, negara: a.negara || 'id', jenderal: a.jenderal || 'baja', warna: this.bebasWarna(), tim: this.bebasTim(), siap: false, no: -1 }); this.anggota.push(a); }
  kirim(a, m) { const ws = a.ws; if (!ws || ws.readyState !== 1) return; if (ws.bufferedAmount > 3e6) return ws.terminate(); ws.send(m instanceof Uint8Array ? m : typeof m === 'string' ? m : JSON.stringify(m)); }
  semua(m) { const s = JSON.stringify(m); for (const a of this.semuaOrang()) this.kirim(a, s); }
  kabarkan() { this.semua({ t: 'ruang', kode: this.kode, host: this.host, fase: this.fase, atur: this.atur, a: this.anggota.map(a => ({ id: a.id, nama: a.nama, negara: a.negara, jenderal: a.jenderal, warna: a.warna, tim: a.tim, tempat: a.tempat, siap: a.siap, bot: a.bot, putus: !a.bot && !a.ws })), n: this.penonton.map(a => ({ id: a.id, nama: a.nama, putus: !a.ws })) }); }
  lobi(a, m) {
    const host = a.id === this.host;
    if (m.t === 'kursi') { if (m.n) { if (a.nonton) return; if (!host && this.atur.penonton === false) return this.kirim(a, { t: 'info', s: 'The host has turned spectators off.' }); if (this.penonton.length >= MAKS_PENONTON) return this.kirim(a, { t: 'info', s: 'There are too many spectators already.' }); this.jadiPenonton(a); } else { if (!a.nonton) return; if (this.anggota.length >= maksPeta(this.atur)) return this.kirim(a, { t: 'info', s: 'All seats are taken.' }); this.jadiPemain(a); } return this.kabarkan(); }
    if (a.nonton && m.t === 'ubah' && (m.id === undefined || m.id === a.id)) return;
    if (m.t === 'ubah') { const q = m.id === undefined || m.id === a.id ? a : host ? this.anggota.find(b => b.id === m.id && b.bot) : null; if (!q) return; if (typeof m.negara === 'string' && Object.hasOwn(NEGARA, m.negara)) q.negara = m.negara; if (typeof m.jenderal === 'string' && Object.hasOwn(JENDERAL, m.jenderal)) q.jenderal = m.jenderal; if (Number.isInteger(m.warna) && WARNA[m.warna] && !this.anggota.some(b => b !== q && b.warna === m.warna)) q.warna = m.warna; if (Number.isInteger(m.tim) && m.tim >= 0 && m.tim < MAKS_PEMAIN) q.tim = m.tim; if (m.tempat === -1 || bulat(m.tempat, 0, maksPeta(this.atur) - 1) && !this.anggota.some(b => b !== q && b.tempat === m.tempat)) q.tempat = m.tempat; if (q === a && typeof m.nama === 'string') { const nm = m.nama.replace(/\p{C}/gu, '').trim().slice(0, 14); if (nm) q.nama = nm; } if (q.bot && TINGKAT.includes(m.bot)) q.bot = m.bot; if (typeof m.siap === 'boolean' && !q.bot) q.siap = m.siap; }
    else if (!host) return; else if (m.t === 'bot') { if (this.anggota.length < maksPeta(this.atur)) this.tambah(NAMA_BOT.find(n => !this.anggota.some(q => q.nama === n)), null, TINGKAT.includes(m.bot) ? m.bot : 'sedang'); }
    else if (m.t === 'keluarkan') { const q = this.semuaOrang().find(b => b.id === m.id && b !== a); if (!q) return; this.kirim(q, { t: 'err', why: 'The host removed you from the room.', keluar: 1 }); const ws = q.ws; q.ws = null; this.buang(q); if (ws) { ws.ganti = true; ws.close(); } return; }
    else if (m.t === 'atur') { const s = this.atur; if (m.peta === 'acak' || typeof m.peta === 'string' && Object.hasOwn(PETA, m.peta)) s.peta = m.peta; if (Object.hasOwn(TEMA, m.tema ?? '')) s.tema = m.tema; if (Object.hasOwn(UKURAN, m.ukuran ?? '')) s.ukuran = m.ukuran; if (MAKS_PETA.includes(m.maks)) s.maks = m.maks; if (bulat(m.benih, 0, 1e9)) s.benih = m.benih; if (bulat(m.uang, 5000, 50000)) s.uang = m.uang; if (bulat(m.laju, 0, 6)) s.laju = m.laju; if (bulat(m.unitAwal, 0, 10)) s.unitAwal = m.unitAwal; if (m.mode === '' || m.mode === 'bertahan') s.mode = m.mode; if (TINGKAT.includes(m.tingkat)) s.tingkat = m.tingkat; for (const k of SAKLAR) if (typeof m[k] === 'boolean') s[k] = m[k];
      const n = maksPeta(s); for (const q of this.anggota) if (q.tempat >= n) q.tempat = -1; }
    else if (m.t === 'mulai') { const why = this.kenapaBelum(); if (why) return this.kirim(a, { t: 'info', s: why }); return this.mulai(); } else return;
    this.kabarkan();
  }
  kenapaBelum() { const T = this.atur.mode === 'bertahan'; if (!this.anggota.length) return 'Someone has to play. Add a computer player or take a seat.'; if (!T && this.anggota.length < 2) return 'Add a computer player or wait for a friend to join.'; if (this.anggota.length > maksPeta(this.atur)) return `This map only fits ${maksPeta(this.atur)} players. Choose another map or remove players.`; if (!T && new Set(this.anggota.map(a => a.tim)).size < 2) return 'There must be at least two different teams.'; const b = this.anggota.find(a => !a.bot && a.id !== this.host && !a.siap); return b ? `${b.nama} is not ready yet.` : ''; }
  // ---------- pertandingan ----------
  mulai() {
    const benih = randomInt(1e9), M = maksPeta(this.atur), dipakai = new Set(this.anggota.map(a => a.tempat)), sisa = Array.from({ length: M }, (_, i) => i).filter(i => !dipakai.has(i)); for (let i = sisa.length; i--;) { const j = randomInt(i + 1); [sisa[i], sisa[j]] = [sisa[j], sisa[i]]; } const tempat = this.anggota.map(a => a.tempat >= 0 ? a.tempat : sisa.pop());
    const T = this.atur.mode === 'bertahan', pemain = this.anggota.map((a, i) => ({ nama: a.nama, negara: a.negara, jenderal: a.jenderal, warna: a.warna, tim: T ? 0 : a.tim, bot: a.bot || '', tempat: tempat[i], ...(a.bekal && { bekal: a.bekal }), ...(a.modal && { modal: a.modal }) }));
    if (T) pemain.push({ nama: 'Invaders', negara: DAFTAR_NEGARA[randomInt(DAFTAR_NEGARA.length)], jenderal: '', warna: (w => w < 0 ? 13 : w)(this.bebasWarna()), tim: MAKS_PEMAIN + 1, bot: this.atur.tingkat, tempat: 0, gelombang: true });
    this.anggota.forEach((a, i) => { a.no = i; a.muat = !!a.bot || !a.ws; });
    this.jalankan({ sidik: SIDIK, benih, mode: this.atur.mode, atur: { ...this.atur }, namaPeta: PETA[this.atur.peta]?.nama || 'Random map', host: this.anggota.findIndex(a => a.id === this.host), pemain, cmd: [], tik: 0, ...(this.kampanye && { kampanye: 1 }) });
    this.kabarkan(); for (const a of this.semuaOrang()) if (a.ws) { if (a.nonton) a.sudut = 0; this.kirimAwal(a); }
  }
  // Menyiapkan pertandingan dari catatan. Pertandingan baru, simpanan, dan tayangan ulang semuanya lewat sini, jadi hasil hitungannya sama.
  jalankan(rek) {
    this.rek = rek; this.peta = rakitPeta(rek.atur); this.sim = new Sim(this.peta, rek.pemain.map(p => ({ ...p, bot: !!p.bot })), { ...rek.atur, benih: rek.benih }); this.bot = new Map(); this.gel = null; rek.pemain.forEach((p, i) => { if (p.gelombang) this.gel = new Bertahan(this.sim, i, p.bot); else if (p.bot) this.bot.set(i, new Bot(this.sim, i, p.bot)); });
    this.fase = 'main'; this.jeda = false; this.akhir = null; this.sisa = 0; this.tungguMuat = Date.now() + 25000; this.hitung = 0; this.iCmd = 0; this.simpanLagi = 0; this.maju = 0; this.lajuT = 1;
  }
  catat(...q) { if (!this.putar) this.rek.cmd.push([this.hitung, ...q]); }
  // Satu perintah catatan: c = perintah pemain, b = komputer mengambil alih, x = pemain kembali, k = uang.
  terapkan([, j, no, isi]) { const s = this.sim; if (j === 'c') s.perintah(no, JSON.parse(isi)); else if (j === 'b') this.bot.set(no, new Bot(s, no, 'sedang')); else if (j === 'x') this.bot.delete(no); else if (j === 'k') s.p[no].uang = Math.min(99999999, s.p[no].uang + isi); }
  tikSim() { const c = this.rek.cmd; if (this.putar || this.maju) while (this.iCmd < c.length && c[this.iCmd][0] <= this.hitung) this.terapkan(c[this.iCmd++]); this.sim.langkah(); for (const b of this.bot.values()) b.langkah(); this.gel?.langkah(); this.hitung++; }
  // Room dari berkas: simpanan dilanjutkan, tayangan ulang ditonton.
  bukaBerkas(rek, a, putar) {
    this.atur = { ...rek.atur }; this.kampanye = !!rek.kampanye; this.putar = putar; this.lajuT = 1;
    if (putar) { a.no = Math.max(0, rek.host || 0); a.muat = true; this.jalankan(rek); this.akhirTik = rek.tik; this.maju = 0; this.sim.intip = true; this.kabarkan(); this.kirimAwal(a); return; }
    const nonton = rek.host < 0, h = nonton ? -1 : rek.host || 0; this.anggota = []; rek.pemain.forEach((p, i) => { if (p.gelombang) return; const q = i === h ? a : { id: this.idBaru++, ws: null, token: randomBytes(12).toString('hex'), hilang: Date.now(), nama: p.nama }; Object.assign(q, { negara: p.negara, jenderal: p.jenderal, warna: p.warna, tim: p.tim, tempat: p.tempat, bot: p.bot || null, siap: true, no: i, muat: true }); if (i === h) q.nama = p.nama; this.anggota.push(q); }); this.host = a.id;
    if (nonton) this.jadiPenonton(a); this.jalankan(rek); this.muatan = true; this.maju = Math.max(1, rek.tik); this.kabarkan(); this.kirim(a, { t: 'maju', v: 0, nama: rek.namaPeta });
  }
  // Tempat kosong di simpanan yang dimuat: yang namanya sama didahulukan.
  tempatKosong(nama) { if (this.fase !== 'main' || !this.muatan) return null; const l = this.anggota.filter(q => !q.bot && !q.ws && !this.sim.p[q.no].kalah); return l.find(q => q.nama === nama) || l[0] || null; }
  simpan(id) { const r = this.rek; r.tik = this.hitung; if (this.gel) r.gel = this.gel.n; return tulis(id, r); }
  kirimAwal(a) {
    const s = this.sim, N = a.nonton, no = N ? a.sudut : a.no, p = s.p[no]; if (N) a.tahu = new Map(); else p.tahu = new Map(); a.hudLama = ''; const k = b => Buffer.from(b).toString('base64');
    const T = this.putar, b01 = v => { const n = v.length, b = new Uint8Array(Math.ceil(n / 8)); for (let i = 0; i < n; i++) if (v[i]) b[i >> 3] |= 1 << (i & 7); return k(b); };
    this.kirim(a, { t: 'mulai', no, mode: this.rek.mode, kampanye: this.kampanye ? 1 : 0, kabut: !!this.atur.kabut, cuaca: this.atur.cuaca ? s.cuaca : null, jembatan: s.jembatan.map((q, i) => q.rusak ? i : -1).filter(i => i >= 0), jbthp: s.jembatan.map((q, i) => [i, q.rusak ? 0 : q.kh ?? 12, q.kl || 0]).filter(q => q[1] < 12 || q[2]), sifat: s.p.filter(q => T || N || q.tim === p.tim).map(q => [q.no, q.daftar]), ...(s.t > 1 && !T && !N && { lihat: b01(s.vis.get(p.tim)) }), ...(T && { tonton: { total: this.akhirTik * TICK, laju: this.lajuT } }), ...(N && { tonton: { langsung: 1 } }), n: s.n, tema: this.peta.tema, jenis: k(this.peta.jenis), tinggi: k(this.peta.tinggi), mineral: k(s.min), asal: p.asal, laju: LAJU[this.atur.laju] * (T ? this.lajuT : 1), super: this.atur.super, lipat: this.atur.lipat, sekutuBangun: this.atur.sekutuBangun, namaPeta: PETA[this.atur.peta]?.nama || 'Random map', peti: [...s.peti].map(([i, [x, z]]) => [i, x, z]), w: s.t, jeda: this.jeda, p: s.p.map(q => ({ nama: q.nama, negara: q.negara, warna: q.warna, tim: q.tim, bot: q.bot, jenderal: q.jenderal, ...(q.gelombang && { gelombang: 1 }), kalah: q.kalah })) });
  }
  // Paket voice chat: [0 = semua, 1 = tim saja, isi]. Diteruskan sebagai [86, id pembicara, tim, isi], dilewati untuk pemain yang sambungannya sedang tersendat.
  suara(a, b) {
    if (b.length < 6 || b.length > 330 || b[0] > 1) return; const tim = this.fase === 'main' && b[0] === 1, isi = Buffer.concat([Buffer.from([86, a.id & 255, tim ? 1 : 0]), b.subarray(1)]);
    for (const q of this.semuaOrang()) if (q !== a && !q.bot && q.ws?.readyState === 1 && q.ws.bufferedAmount < 48000 && (!tim || q.tim === a.tim)) q.ws.send(isi);
  }
  // Hanya untuk pemilik komputer ini. Tanpa jumlah: cuma bertanya apakah boleh.
  tambahKas(a, n) { const p = this.fase === 'main' && !this.akhir && this.sim.p[a.no]; if (!p || p.kalah || this.putar) return false; if (Number.isInteger(n) && n > 0) { p.uang = Math.min(99999999, p.uang + n); this.catat('k', a.no, n); } return true; }
  pesan(a, m) {
    if (m.t === 'obrol') { const s = String(m.s || '').replace(/\p{C}/gu, '').trim().slice(0, 160); if (s) for (const b of this.semuaOrang()) if (!m.tim || this.fase !== 'main' || b.tim === a.tim) this.kirim(b, { t: 'obrol', dari: a.nama, w: a.warna, tim: m.tim ? a.nonton ? 2 : 1 : 0, s }); return; }
    if (this.fase === 'lobi') return this.lobi(a, m);
    if (this.maju) return; if (this.putar) return this.pesanTonton(a, m);
    if (a.nonton && m.t === 'sudut') { if (bulat(m.no, 0, this.sim.p.length - 1) && m.no !== a.sudut) { a.sudut = m.no; this.kirimAwal(a); if (this.akhir) this.kirim(a, this.akhir); } return; }
    if (m.t === 'cmd') { if (a.nonton) return; if (m.c === 'lihat') this.sim.perintah(a.no, m); else if (!this.jeda && !this.akhir) { const { t, ...c } = m; this.catat('c', a.no, JSON.stringify(c)); this.sim.perintah(a.no, m); } } else if (m.t === 'muat') a.muat = true; else if (m.t === 'segar') this.kirimAwal(a);
    else if (m.t === 'jeda') { if (a.id === this.host || this.manusia().length === 1) { this.jeda = !!m.n; this.semua({ t: 'jeda', n: this.jeda, oleh: a.nama }); } }
    else if (m.t === 'simpan') { if (a.id !== this.host || this.akhir) return; this.simpan('save-' + Date.now().toString(36)).then(() => this.kirim(a, { t: 'kabar', s: 'Match saved. Load it from the main menu under Saves and replays.', ok: 1 }), e => { console.error('Gagal menyimpan:', e.message); this.kirim(a, { t: 'kabar', s: 'The match could not be saved.' }); }); }
    else if (m.t === 'lobi' && !this.kampanye && (a.id === this.host) && (this.akhir || this.manusia().length === 1)) this.keLobi();
  }
  // Penonton tayangan ulang: jeda, laju, lompat maju, dan ganti sudut pandang pemain.
  pesanTonton(a, m) {
    if (m.t === 'cmd' && m.c === 'lihat') this.sim.perintah(a.no, m); else if (m.t === 'segar') this.kirimAwal(a); else if (m.t === 'jeda') { this.jeda = !!m.n; this.semua({ t: 'jeda', n: this.jeda, oleh: '' }); }
    else if (m.t === 'laju' && [1, 2, 4, 8].includes(m.v)) { this.lajuT = m.v; this.semua({ t: 'laju', v: LAJU[this.atur.laju] * m.v, x: m.v }); } else if (m.t === 'sudut' && bulat(m.no, 0, this.sim.p.length - 1)) { a.no = m.no; this.kirimAwal(a); }
    else if (m.t === 'lompat' && Number.isFinite(m.w)) { const k = Math.min(this.akhirTik, Math.round(m.w / TICK)); if (k < this.hitung) { const j = this.lajuT, rek = this.rek; this.jalankan(rek); this.lajuT = j; this.sim.intip = true; } if (k > this.hitung) { this.maju = k; this.kirim(a, { t: 'maju', v: 0, nama: this.rek.namaPeta }); } else this.kirimAwal(a); }
  }
  keLobi() { this.muatan = false; this.fase = 'lobi'; this.sim = this.bot = this.peta = null; for (const a of [...this.anggota]) { if (!a.bot) { a.siap = false; if (!a.ws) this.anggota.splice(this.anggota.indexOf(a), 1); } } this.penonton = this.penonton.filter(a => a.ws); this.kabarkan(); }
  detak(dt) {
    if (this.fase !== 'main') return; const s = this.sim, now = Date.now();
    // Mengejar ke titik simpanan: dihitung per potong supaya server tetap menjawab.
    if (this.maju) { if (!this.manusia().length) return; while (this.hitung < this.maju && !s.selesai && Date.now() - now < 45) { this.tikSim(); s.bersihKabar(); } if (this.hitung < this.maju && !s.selesai) { if (now - (this.majuL || 0) > 200) { this.majuL = now; this.semua({ t: 'maju', v: this.hitung / this.maju, nama: this.rek.namaPeta }); } return; } if (!this.putar) { while (this.iCmd < this.rek.cmd.length) this.terapkan(this.rek.cmd[this.iCmd++]); this.jeda = true; } this.maju = 0; for (const a of this.semuaOrang()) { if (!a.ws && !a.bot) a.hilang = now; if (a.ws) this.kirimAwal(a); } return; }
    if (this.tungguMuat) { if (this.anggota.some(a => a.ws && !a.muat) && now < this.tungguMuat) return; this.tungguMuat = 0; this.semua({ t: 'jalan' }); }
    if (!this.manusia().length || this.jeda) return;
    for (const a of this.anggota) if (!a.bot) { if (this.putar) break; else if (!a.ws && a.hilang && now - a.hilang > 45000 && !this.bot.has(a.no) && !s.p[a.no].kalah) { this.bot.set(a.no, new Bot(s, a.no, 'sedang')); this.catat('b', a.no); this.semua({ t: 'obrol', dari: '', w: a.warna, s: `${a.nama} disconnected. The computer took over.` }); } else if (a.ws && this.bot.has(a.no)) { this.bot.delete(a.no); this.catat('x', a.no); } }
    if (this.putar && this.hitung >= this.akhirTik && !s.selesai) { this.jeda = true; this.semua({ t: 'jeda', n: true, oleh: '', habis: 1 }); return; }
    if (!this.putar && !this.akhir && this.hitung > 1200 && now > this.simpanLagi) { if (this.simpanLagi) this.simpan('save-auto').catch(e => console.error('Simpan otomatis gagal:', e.message)); this.simpanLagi = now + 120000; }
    const T = this.putar ? this.lajuT : 1; this.sisa = Math.min(this.sisa + dt * LAJU[this.atur.laju] * T, TICK * 5 * T); let ada = false;
    while (this.sisa >= TICK) { this.sisa -= TICK; this.tikSim(); if (this.hitung % (T > 2 ? 4 : 2) === 0) { this.sebar(); ada = true; } }
    if (s.selesai && !this.akhir) { if (!ada) this.sebar(); this.akhir = { t: 'akhir', tim: s.selesai.tim, w: s.t, p: s.p.map(p => ({ ...p.stat, uang: Math.floor(p.uang) })) }; if (this.gel) { this.akhir.gel = this.gel.n; if (!this.putar) this.akhir.rekor = rekor(`${this.rek.atur.peta}|${this.rek.atur.tingkat}`, this.gel.n).baru ? 1 : 0; } if (this.kampanye) this.akhir.vet = this.veteran(this.rek.host); this.semua(this.akhir); if (!this.putar) { this.rek.menang = s.selesai.tim; this.simpan('replay-' + Date.now().toString(36)).catch(e => console.error('Tayangan ulang gagal ditulis:', e.message)); } }
  }
  // Unit berpangkat yang selamat, untuk dibawa ke pertempuran kampanye berikutnya.
  veteran(o) { const l = []; for (const e of this.sim.e.values()) { if (e.o !== o) continue; if (e.u && e.vet && !e.tuan && !e.S.udara && !e.S.laut && e.t !== 'panen' && e.t !== 'mcv') l.push([e.t, e.vet, e.S.harga]); for (const u of e.huni || []) if (u.vet) l.push([u.t, u.vet, u.S.harga]); } return l.sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 12).map(q => q.slice(0, 2)); }
  // Kampanye: satu pertempuran dengan lawan yang ditentukan peta dunia, langsung mulai tanpa lobi.
  mulaiKampanye(a, k) {
    if (!k || typeof k !== 'object' || !Object.hasOwn(PETA, k.peta ?? '') || !Array.isArray(k.lawan)) return false; const N = v => typeof v === 'string' && Object.hasOwn(NEGARA, v); this.kampanye = true; Object.assign(this.atur, { peta: k.peta, uang: 10000, laju: bulat(k.laju, 0, 6) ? k.laju : 2, unitAwal: 6 }); if (N(k.negara)) a.negara = k.negara; if (Object.hasOwn(JENDERAL, k.jenderal ?? '')) a.jenderal = k.jenderal; if (bulat(k.warna, 0, WARNA.length - 1)) a.warna = k.warna; a.tim = 0; a.modal = bulat(k.modal, 5000, 40000) ? k.modal : 10000;
    a.bekal = (Array.isArray(k.bekal) ? k.bekal : []).filter(q => Array.isArray(q) && typeof q[0] === 'string' && bulat(q[1], 1, 2)).slice(0, 12).map(q => [q[0].slice(0, 12), q[1]]); for (const L of k.lawan.slice(0, maksPeta(this.atur) - 1)) { const b = this.tambah(NAMA_BOT.find(n => !this.anggota.some(q => q.nama === n)), null, TINGKAT.includes(L?.tingkat) ? L.tingkat : 'sedang'); if (N(L?.negara)) b.negara = L.negara; b.tim = 1; } if (this.anggota.length < 2) return false; this.mulai(); return true;
  }
  sebar() {
    const s = this.sim; for (const a of this.anggota) { if (!a.ws || a.bot) { if (!a.bot) s.p[a.no].tahu.clear(); continue; } if (a.ws.bufferedAmount > 400000) continue; const k = s.kabar(a.no); if (k.js) this.kirim(a, k.js); this.kirim(a, k.bin); if (this.hitung % 4 === 0) { const h = JSON.stringify(s.hud(a.no)); if (h !== a.hudLama) { a.hudLama = h; this.kirim(a, h); } } }
    for (const a of this.penonton) { if (!a.ws || a.ws.bufferedAmount > 400000) continue; s.tahuPenonton = a.tahu; const k = s.kabar(-1); if (k.js) this.kirim(a, k.js); this.kirim(a, k.bin); if (this.hitung % 4 === 0) { const h = JSON.stringify(s.hud(a.sudut)); if (h !== a.hudLama) { a.hudLama = h; this.kirim(a, h); } } }
    s.bersihKabar();
  }
}
