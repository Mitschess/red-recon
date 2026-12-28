// Bantuan antarteman: mengirim uang, menyerahkan unit, dan permintaan yang bisa dijawab teman atau bot satu tim.
import { apa } from './public/data.js'; import { AIR } from './peta.js';
const { hypot, min, floor, ceil } = Math, LAMA = 45, bulat = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const MINTA = ['uang', 'pasukan', 'unit'];
export const Bantuan = {
  teman(o, ke) { const q = this.p[ke]; return Number.isInteger(ke) && ke !== o && !!q && q.tim === this.p[o].tim && !q.kalah && !q.gelombang; },
  kirimUang(o, ke, n) { const p = this.p[o]; n = min(floor(n), floor(p.uang)); if (!(n > 0)) { this.lapor(o, { j: 'dana' }); return 0; } p.uang -= n; this.p[ke].uang += n; this.lapor(ke, { j: 'diberi', o, u: n }); this.lapor(o, { j: 'memberi', b: ke, u: n }); return n; },
  // Unit pindah tangan untuk seterusnya, beserta isi angkutan dan jet di kapal induknya. Negara pembuatnya tetap.
  serahkan(o, ke, l) {
    const ganti = e => { this.p[e.o].milik[e.t]--; const m = this.p[ke].milik; m[e.t] = (m[e.t] || 0) + 1; e.o = ke; e.asal = undefined; e.Sa = null; this.sifat(e); for (const q of e.huni || []) ganti(q); }, jadi = []; let penuh = 0;
    const bawaan = new Set(l.flatMap(e => e.pad || []));
    for (const e of l) {
      if (e.o !== o || !this.e.has(e.id) || e.tuan || bawaan.has(e.id) || e.t === 'mcv' && !this.punya(o, 'markas')) continue; if (apa(e.n, e.t).batas && this.penuh(ke, e.t, e.n)) { penuh++; continue; }
      const jet = e.S.udara === 'jet', k = jet ? this.bebasPad(ke) : null; if (jet && !k) { penuh++; continue; }
      this.putusKendali(e); this.cabut(e); ganti(e); e.q = []; e.sas = e.balas = e.macet = 0; e.p = { k: e.t === 'panen' ? 'panen' : 'diam' }; for (const i of e.pad || []) { const j = this.e.get(i); if (j) ganti(j); }
      if (jet) { this.parkir(e, ...k); if (!e.terbang) { e.terbang = true; e.lurus = this.t + .5; e.v = e.S.vtol ? 0 : 3; e.bx = undefined; } e.fase = 0; e.p = { k: 'pulang' }; } jadi.push(e);
    }
    if (jadi.length) { const x = jadi.reduce((a, e) => a + e.x, 0) / jadi.length, z = jadi.reduce((a, e) => a + e.z, 0) / jadi.length; this.lapor(ke, { j: 'diberi', o, n: jadi.length, x, z }); this.lapor(o, { j: 'memberi', b: ke, n: jadi.length }); } if (penuh) this.lapor(o, { j: 'takmuat', b: ke, n: penuh }); return jadi;
  },
  // Unit tempur yang sedang menganggur, yang terdekat dulu. Tujuan di laut dijawab kapal, di darat dijawab pasukan darat; heli bisa ke mana saja.
  siapBantu(o, x, z, maks) {
    const air = this.peta.jenis[this.sel(x, z)] === AIR, l = []; let semua = 0; for (const e of this.e.values()) { if (e.o !== o || !e.u || !e.S.w || e.tuan || e.S.udara === 'jet' || !e.S.udara && !!e.S.laut !== air) continue; semua++; if (e.p.k === 'diam' && !e.tanam) l.push(e); }
    return l.sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z) || a.id - b.id).slice(0, min(maks, ceil(semua * .6)));
  },
  tutupMinta(q, o, ya, isi = {}) { this.permintaan.delete(q.i); for (const p of this.p) if (p.tim === this.p[q.o].tim) this.lapor(p.no, { j: 'dijawab', i: q.i, o, b: q.o, k: q.k, ya, ...isi }); },
  langkahMinta() { for (const q of [...this.permintaan.values()]) if (q.sampai <= this.t || this.p[q.o].kalah) this.tutupMinta(q, -1, 0); },
  perintahBantu(o, m, us, titik) {
    const p = this.p[o];
    if (m.c === 'kirimuang') { if (this.teman(o, m.ke) && bulat(m.n, 1, 1e8)) this.kirimUang(o, m.ke, m.n); return; }
    if (m.c === 'beri') { if (this.teman(o, m.ke) && us.length) this.serahkan(o, m.ke, us); return; }
    if (m.c === 'minta') {
      if (!MINTA.includes(m.k) || p.mintaLagi > this.t || m.k === 'uang' && !bulat(m.n, 100, 100000) || m.k !== 'uang' && !titik) return; const l = this.p.filter(q => this.teman(o, q.no) && (m.ke === undefined || q.no === m.ke)); if (!l.length) return;
      for (const q of [...this.permintaan.values()]) if (q.o === o && q.k === m.k) this.tutupMinta(q, -1, 0, { ulang: 1 }); p.mintaLagi = this.t + 3; const q = { i: ++this.idMinta, o, k: m.k, n: m.n, x: titik ? m.x : null, z: titik ? m.z : null, ke: l.map(q => q.no), tolak: new Set(), sejak: this.t, sampai: this.t + LAMA }; this.permintaan.set(q.i, q);
      for (const no of q.ke) this.lapor(no, { j: 'minta', i: q.i, o, k: q.k, ...(q.k === 'uang' ? { n: q.n } : { x: q.x, z: q.z }), l: LAMA }); this.lapor(o, { j: 'diminta', k: q.k }); return;
    }
    const q = this.permintaan.get(m.i); if (m.c !== 'jawab' || !q || !q.ke.includes(o) || q.tolak.has(o) || !this.teman(o, q.o)) return;
    if (!m.ya) { q.tolak.add(o); this.lapor(q.o, { j: 'ditolak', o, k: q.k }); if (q.ke.every(i => q.tolak.has(i) || !this.teman(q.o, i))) this.tutupMinta(q, -1, 0, { ulang: 1 }); return; }
    if (q.k === 'uang') { const n = this.kirimUang(o, q.o, bulat(m.n, 1, q.n) ? m.n : q.n); if (n) this.tutupMinta(q, o, 1, { u: n }); return; }
    // Tanpa pilihan sendiri, yang berangkat adalah pasukan yang sedang menganggur.
    const siap = us.filter(e => e.S.w), l = siap.length ? siap : this.siapBantu(o, q.x, q.z, q.k === 'unit' ? 6 : 12); if (!l.length) { this.lapor(o, { j: 'takadabantu' }); return; }
    if (q.k === 'pasukan') { this.perintahGerak(l, q.x, q.z, 'sapu'); this.tutupMinta(q, o, 1, { n: l.length }); return; }
    const jadi = this.serahkan(o, q.o, l); if (jadi.length) { this.perintahGerak(jadi.filter(e => e.S.udara !== 'jet'), q.x, q.z, 'gerak'); this.tutupMinta(q, o, 1, { n: jadi.length }); }
  },
};
