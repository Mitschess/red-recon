// Satu room: lobi, lalu pertandingan.
import { randomBytes, randomInt } from 'node:crypto'; import { Sim } from './sim.js'; import { Bot } from './bot.js'; import { rakitPeta, maksPeta, PETA, TEMA, UKURAN } from './peta.js';
import { TICK, WARNA, NEGARA, DAFTAR_NEGARA } from './public/data.js';
const LAJU = [.6, .8, 1, 1.2, 1.45, 1.75, 2.1], SAKLAR = ['super', 'laut', 'singkat', 'lipat', 'peti', 'sekutuBangun'], bulat = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, TINGKAT = ['mudah', 'sedang', 'sulit'], NAMA_BOT = ['Elang', 'Badai', 'Rajawali', 'Granit', 'Komodo', 'Halilintar', 'Serigala', 'Bayangan'];
export class Room {
  constructor(kode, umum = true) { this.kode = kode; this.umum = umum; this.anggota = []; this.host = 0; this.idBaru = 1; this.fase = 'lobi'; this.atur = { peta: 'penjuru4', tema: 'tropis', ukuran: 'sedang', maks: 4, benih: randomInt(1e9), laut: true, uang: 10000, laju: 2, unitAwal: 6, super: true, singkat: true, lipat: true, peti: true, sekutuBangun: true }; this.kosong = 0; }
  // ---------- lobi ----------
  bebasWarna() { return WARNA.findIndex((_, i) => !this.anggota.some(a => a.warna === i)); }
  bebasTim() { for (let i = 0; i < 8; i++) if (!this.anggota.some(a => a.tim === i)) return i; return 0; }
  tambah(nama, ws, bot = null) { const a = { id: this.idBaru++, nama, negara: bot ? DAFTAR_NEGARA[randomInt(DAFTAR_NEGARA.length)] : 'id', warna: this.bebasWarna(), tim: this.bebasTim(), tempat: -1, siap: !!bot, bot, ws, token: randomBytes(12).toString('hex'), hilang: 0, no: -1 }; this.anggota.push(a); if (!this.host && !bot) this.host = a.id; return a; }
  buang(a) { this.anggota = this.anggota.filter(q => q !== a); if (this.host === a.id) this.host = this.anggota.find(q => !q.bot && q.ws)?.id || 0; this.kabarkan(); }
  manusia() { return this.anggota.filter(a => !a.bot && a.ws); }
  kirim(a, m) { const ws = a.ws; if (!ws || ws.readyState !== 1) return; if (ws.bufferedAmount > 3e6) return ws.terminate(); ws.send(m instanceof Uint8Array ? m : typeof m === 'string' ? m : JSON.stringify(m)); }
  semua(m) { const s = JSON.stringify(m); for (const a of this.anggota) this.kirim(a, s); }
  kabarkan() { this.semua({ t: 'ruang', kode: this.kode, host: this.host, fase: this.fase, atur: this.atur, a: this.anggota.map(a => ({ id: a.id, nama: a.nama, negara: a.negara, warna: a.warna, tim: a.tim, tempat: a.tempat, siap: a.siap, bot: a.bot, putus: !a.bot && !a.ws })) }); }
  lobi(a, m) {
    const host = a.id === this.host;
    if (m.t === 'ubah') { const q = m.id === undefined || m.id === a.id ? a : host ? this.anggota.find(b => b.id === m.id && b.bot) : null; if (!q) return; if (m.negara in NEGARA) q.negara = m.negara; if (Number.isInteger(m.warna) && WARNA[m.warna] && !this.anggota.some(b => b !== q && b.warna === m.warna)) q.warna = m.warna; if (Number.isInteger(m.tim) && m.tim >= 0 && m.tim < 8) q.tim = m.tim; if (m.tempat === -1 || bulat(m.tempat, 0, maksPeta(this.atur) - 1) && !this.anggota.some(b => b !== q && b.tempat === m.tempat)) q.tempat = m.tempat; if (q === a && typeof m.nama === 'string') { const nm = m.nama.replace(/\p{C}/gu, '').trim().slice(0, 14); if (nm) q.nama = nm; } if (q.bot && TINGKAT.includes(m.bot)) q.bot = m.bot; if (typeof m.siap === 'boolean' && !q.bot) q.siap = m.siap; }
    else if (!host) return; else if (m.t === 'bot') { if (this.anggota.length < maksPeta(this.atur)) this.tambah(NAMA_BOT.find(n => !this.anggota.some(q => q.nama === n)), null, TINGKAT.includes(m.bot) ? m.bot : 'sedang'); }
    else if (m.t === 'keluarkan') { const q = this.anggota.find(b => b.id === m.id && b !== a); if (!q) return; this.kirim(q, { t: 'err', why: 'The host removed you from the room.', keluar: 1 }); const ws = q.ws; q.ws = null; this.buang(q); if (ws) { ws.ganti = true; ws.close(); } return; }
    else if (m.t === 'atur') { const s = this.atur; if (m.peta === 'acak' || typeof m.peta === 'string' && Object.hasOwn(PETA, m.peta)) s.peta = m.peta; if (Object.hasOwn(TEMA, m.tema ?? '')) s.tema = m.tema; if (Object.hasOwn(UKURAN, m.ukuran ?? '')) s.ukuran = m.ukuran; if ([2, 4, 8].includes(m.maks)) s.maks = m.maks; if (bulat(m.benih, 0, 1e9)) s.benih = m.benih; if (bulat(m.uang, 5000, 50000)) s.uang = m.uang; if (bulat(m.laju, 0, 6)) s.laju = m.laju; if (bulat(m.unitAwal, 0, 10)) s.unitAwal = m.unitAwal; for (const k of SAKLAR) if (typeof m[k] === 'boolean') s[k] = m[k];
      const n = maksPeta(s); for (const q of this.anggota) if (q.tempat >= n) q.tempat = -1; }
    else if (m.t === 'mulai') { const why = this.kenapaBelum(); if (why) return this.kirim(a, { t: 'info', s: why }); return this.mulai(); } else return;
    this.kabarkan();
  }
  kenapaBelum() { if (this.anggota.length < 2) return 'Tambahkan komputer atau tunggu teman masuk.'; if (this.anggota.length > maksPeta(this.atur)) return `Peta ini hanya untuk ${maksPeta(this.atur)} pemain. Pilih peta lain atau kurangi pemain.`; if (new Set(this.anggota.map(a => a.tim)).size < 2) return 'Harus ada minimal dua tim yang berbeda.'; const b = this.anggota.find(a => !a.bot && a.id !== this.host && !a.siap); return b ? `${b.nama} belum siap.` : ''; }
  // ---------- pertandingan ----------
  mulai() {
    const benih = randomInt(1e9), M = maksPeta(this.atur), dipakai = new Set(this.anggota.map(a => a.tempat)), sisa = Array.from({ length: M }, (_, i) => i).filter(i => !dipakai.has(i)); for (let i = sisa.length; i--;) { const j = randomInt(i + 1); [sisa[i], sisa[j]] = [sisa[j], sisa[i]]; } const tempat = this.anggota.map(a => a.tempat >= 0 ? a.tempat : sisa.pop());
    this.peta = rakitPeta(this.atur); this.anggota.forEach((a, i) => { a.no = i; a.muat = !!a.bot || !a.ws; });
    this.sim = new Sim(this.peta, this.anggota.map((a, i) => ({ nama: a.nama, negara: a.negara, warna: a.warna, tim: a.tim, bot: !!a.bot, tempat: tempat[i] })), { ...this.atur, benih }); this.bot = new Map(this.anggota.filter(a => a.bot).map(a => [a.no, new Bot(this.sim, a.no, a.bot)]));
    this.fase = 'main'; this.jeda = false; this.akhir = null; this.sisa = 0; this.tungguMuat = Date.now() + 25000; this.hitung = 0; this.kabarkan(); for (const a of this.anggota) if (a.ws) this.kirimAwal(a);
  }
  kirimAwal(a) {
    const s = this.sim, p = s.p[a.no]; p.tahu = new Map(); a.hudLama = ''; const k = b => Buffer.from(b).toString('base64');
    this.kirim(a, { t: 'mulai', no: a.no, n: s.n, tema: this.peta.tema, jenis: k(this.peta.jenis), tinggi: k(this.peta.tinggi), mineral: k(s.min), asal: p.asal, laju: LAJU[this.atur.laju], super: this.atur.super, lipat: this.atur.lipat, sekutuBangun: this.atur.sekutuBangun, namaPeta: PETA[this.atur.peta]?.nama || 'Peta acak', peti: [...s.peti].map(([i, [x, z]]) => [i, x, z]), w: s.t, jeda: this.jeda, p: s.p.map(q => ({ nama: q.nama, negara: q.negara, warna: q.warna, tim: q.tim, bot: q.bot, kalah: q.kalah })) });
  }
  // Paket voice chat: [0 = semua, 1 = tim saja, isi]. Diteruskan sebagai [86, id pembicara, tim, isi], dilewati untuk pemain yang sambungannya sedang tersendat.
  suara(a, b) {
    if (b.length < 6 || b.length > 330 || b[0] > 1) return; const tim = this.fase === 'main' && b[0] === 1, isi = Buffer.concat([Buffer.from([86, a.id & 255, tim ? 1 : 0]), b.subarray(1)]);
    for (const q of this.anggota) if (q !== a && !q.bot && q.ws?.readyState === 1 && q.ws.bufferedAmount < 48000 && (!tim || q.tim === a.tim)) q.ws.send(isi);
  }
  pesan(a, m) {
    if (m.t === 'obrol') { const s = String(m.s || '').replace(/\p{C}/gu, '').trim().slice(0, 160); if (s) for (const b of this.anggota) if (!m.tim || this.fase !== 'main' || b.tim === a.tim) this.kirim(b, { t: 'obrol', dari: a.nama, w: a.warna, tim: m.tim ? 1 : 0, s }); return; }
    if (this.fase === 'lobi') return this.lobi(a, m);
    if (m.t === 'cmd') { if (!this.jeda && !this.akhir) this.sim.perintah(a.no, m); } else if (m.t === 'muat') a.muat = true; else if (m.t === 'segar') this.kirimAwal(a);
    else if (m.t === 'jeda') { if (a.id === this.host || this.manusia().length === 1) { this.jeda = !!m.n; this.semua({ t: 'jeda', n: this.jeda, oleh: a.nama }); } }
    else if (m.t === 'lobi' && (a.id === this.host) && (this.akhir || this.manusia().length === 1)) this.keLobi();
  }
  keLobi() { this.fase = 'lobi'; this.sim = this.bot = this.peta = null; for (const a of [...this.anggota]) { if (!a.bot) { a.siap = false; if (!a.ws) this.anggota.splice(this.anggota.indexOf(a), 1); } } this.kabarkan(); }
  detak(dt) {
    if (this.fase !== 'main') return; const s = this.sim, now = Date.now();
    if (this.tungguMuat) { if (this.anggota.some(a => a.ws && !a.muat) && now < this.tungguMuat) return; this.tungguMuat = 0; this.semua({ t: 'jalan' }); }
    if (!this.manusia().length || this.jeda) return;
    for (const a of this.anggota) if (!a.bot) { if (!a.ws && a.hilang && now - a.hilang > 45000 && !this.bot.has(a.no) && !s.p[a.no].kalah) { this.bot.set(a.no, new Bot(s, a.no, 'sedang')); this.semua({ t: 'obrol', dari: '', w: a.warna, s: `${a.nama} terputus. Komputer mengambil alih pasukannya.` }); } else if (a.ws && this.bot.has(a.no)) this.bot.delete(a.no); }
    this.sisa = Math.min(this.sisa + dt * LAJU[this.atur.laju], TICK * 5); let ada = false;
    while (this.sisa >= TICK) { this.sisa -= TICK; s.langkah(); for (const b of this.bot.values()) b.langkah(); this.hitung++; if (this.hitung % 2 === 0) { this.sebar(); ada = true; } }
    if (s.selesai && !this.akhir) { if (!ada) this.sebar(); this.akhir = { t: 'akhir', tim: s.selesai.tim, w: s.t, p: s.p.map(p => ({ ...p.stat, uang: Math.floor(p.uang) })) }; this.semua(this.akhir); }
  }
  sebar() {
    const s = this.sim; for (const a of this.anggota) { if (!a.ws || a.bot) { if (!a.bot) s.p[a.no].tahu.clear(); continue; } if (a.ws.bufferedAmount > 400000) continue; const k = s.kabar(a.no); if (k.js) this.kirim(a, k.js); this.kirim(a, k.bin); if (this.hitung % 4 === 0) { const h = JSON.stringify(s.hud(a.no)); if (h !== a.hudLama) { a.hudLama = h; this.kirim(a, h); } } } s.bersihKabar();
  }
}
