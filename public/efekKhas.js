// Efek senjata dan kejadian barang khusus tiap negara (daftarnya di khas.js), termasuk tanah yang terbakar, beracun, dan beradiasi.
import { YAIR } from './medan.js'; import { opt } from './setelan.js'; import { W_SAKTI, JATUH_SAKTI } from './efekSakti.js';
const { random: R, sin, cos, min, max, hypot, atan2, PI, sqrt, ceil } = Math, A = (a, b) => a + R() * (b - a), kali = (c, k) => c.map(v => v * k), lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const LISTRIK = [3, 6, 13], RACUN = [.9, 4.6, .5], ES = [2.2, 4.2, 6.5], JIWA = [7.5, .6, 4], TARIK = [.7, 8, 4.6], MERAH = [10, .7, .5], LASER = [1.4, 10, 2.4], BUNYI = [2.6, 1.9, .7], PANAS = [5, 1.7, .4];
// lk: tinggi lengkungan terhadap jarak (angka negatif = tinggi tetap). r: ukuran badan peluru yang terlihat. L: besar ledakan saat kena.
export const W_KHAS = {
  relgun: { c: LISTRIK }, setrum: { c: LISTRIK }, laser: { c: LASER }, mikro: { c: PANAS }, sonik: { c: BUNYI }, api: { c: [9, 4, 1] }, beku: { c: ES }, asam: { c: RACUN, lk: .3 }, termo: { c: PANAS, lk: .34, r: 1.15, L: .95, asap: 1 }, dron: { c: PANAS, lk: -1.6, L: .75 },
  mortir: { c: PANAS, lk: .5, r: .5, L: .72 }, raksasa: { c: PANAS, lk: .36, r: 1.5, L: 1.9 }, balis: { c: PANAS, lk: .5, r: 2.1, L: 2, asap: 2 }, brahmos: { c: PANAS, lk: -.7, r: 1.7, L: 1.45, asap: 2 }, hwacha: { c: PANAS, lk: .3, r: .55, L: .42, asap: .5 }, flak: { c: PANAS }, bongkar: { c: PANAS, lk: .3, r: 1.2, L: 1.05 }, dinamit: { c: PANAS, lk: .42, L: .95 },
  ...W_SAKTI, tubruk: { c: PANAS }, belati: { c: [8, 9, 11] }, jala: { c: [3, 2.6, 2], lk: .16 }, senter: { c: MERAH }, senapal: { c: PANAS }, hisap: { c: JIWA }, tarik: { c: TARIK },
};
const JATUH = { ...JATUH_SAKTI, asam: 'cipratan', termo: 'ledakB', dron: 'ledakK', mortir: 'ledakK', raksasa: 'ledakB', balis: 'ledakB', brahmos: 'ledakB', hwacha: 'ledakK', bongkar: 'runtuh', dinamit: 'ledakK', flak: 'letupan' }; export const suaraKhas = w => JATUH[w];
export const WARNA_ZONA = { api: [1, .42, .1], racun: [.45, 1, .15], radiasi: [.85, 1, .1] };
export const efekKhas = {
  tembakKhas(w, a, sas, lama, arah) {
    const K = W_KHAS[w], c = K.c, tetap = () => a, b = sas(), D = hypot(b[0] - a[0], b[2] - a[2]) || .1, ux = (b[0] - a[0]) / D, uz = (b[2] - a[2]) / D;
    const semprot = (n, c0, c1, tb, s1) => { const l = max(.12, lama), v = D / l; for (let i = 0; i < n; i++) { const q = A(-.13, .13), k = v * A(.85, 1.12); this.p({ x: a[0], y: a[1], z: a[2], vx: (ux - uz * q) * k, vy: (b[1] - a[1]) / l + A(-.1, .35), vz: (uz + ux * q) * k, u: -i / n * .36, l: l * A(1, 1.3) + .08, s0: .08, s1: s1 * A(.7, 1.2), c0, c1, a: tb < .6 ? .5 : 1, tb, seret: 0 }); } };
    if (!this.tembakSakti(w, a, sas, lama, arah)) switch (w) {
      case 'relgun': { // Garis terus menembus sasaran sampai ujung jangkauan.
        const j = max(D + 1.5, 10.5), e = [a[0] + ux * j, a[1] + (b[1] - a[1]) * min(1.2, j / D), a[2] + uz * j], u = () => e; this.kilat(...a, 1.1, c); this.sorotan(tetap, u, .09, c, .55); this.sorotan(tetap, u, .035, [11, 12, 14], .4); const n = opt.efek ? 60 : 24; for (let i = 0; i < n; i++) { const f = i / n, p = lerp(a, e, f), s = f * 34; this.p({ x: p[0] - uz * cos(s) * .16, y: p[1] + sin(s) * .16, z: p[2] + ux * cos(s) * .16, vx: -uz * cos(s) * .25, vy: sin(s) * .25, vz: ux * cos(s) * .25, l: A(.4, .8), s0: .09, s1: .02, c0: c, tb: 1, b: 1, seret: 0 }); } for (let i = 0; i < 6; i++) this.debu(a[0] + A(-.4, .4), a[1] - .35, a[2] + A(-.4, .4), .3); break; }
      case 'setrum': for (let i = 0; i < 3; i++) this.sorotan(tetap, sas, .05 - i * .012, i ? c : [9, 11, 14], .3 + i * .07, .32 + i * .14); this.kilat(...a, .8, c); break;
      case 'laser': this.sorotan(tetap, sas, .05, c, .2); this.sorotan(tetap, sas, .02, [10, 13, 10], .18); this.kilat(...a, .35, c); break;
      case 'mikro': this.sorotan(tetap, sas, .2, kali(c, .16), .6); this.sorotan(tetap, sas, .05, kali(c, .8), .5, .05); for (let i = 1; i < 8; i++) { const p = lerp(a, b, i / 8); this.gelembung({ x: p[0], y: p[1], z: p[2], r0: .06, r1: .16 + i * .045, c: kali(c, .5), l: .4 + i * .05 }); } break;
      case 'sonik': this.gelembung({ x: a[0], y: a[1], z: a[2], r0: .15, r1: .75, c, l: .35 }); break;
      case 'api': semprot(13, [9, 4.4, 1], [2.4, .35, .04], .9, .6); if (R() < .6) this.asap(...lerp(a, b, .8), .2, 1.2, .08, .4); this.kilat(...a, .25, [9, 4, 1]); break;
      case 'beku': semprot(13, [1.5, 2.3, 3], [.75, .9, 1], .35, .62); break;
      case 'belati': for (const s of [-1, 1]) { const p = [b[0] - uz * .26 * s, b[1] + .2, b[2] + ux * .26 * s], q = [b[0] + uz * .26 * s, b[1] - .08, b[2] - ux * .26 * s]; this.sorotan(() => p, () => q, .028, c, .16 + (s + 1) * .05); } break;
      case 'senter': this.sorotan(tetap, sas, .022, c, 1.1); this.kilat(...a, .16, c); break;
      case 'senapal': this.kilat(...a, .42); for (let i = 0; i < 7; i++) { const e = [b[0] + A(-.35, .35), b[1] + A(-.1, .3), b[2] + A(-.35, .35)]; this.sorotan(tetap, () => e, .012, [8, 5, 2], .07); } for (let i = 0; i < 3; i++) this.asap(...a, .1, .7, .4, .3); break;
      case 'hisap': this.sorotan(sas, tetap, .05, c, .5, .2); this.sorotan(sas, tetap, .02, [10, 6, 9], .4, .12); for (let i = 0; i < 9; i++) { const l = A(.4, .7); this.p({ x: b[0] + A(-.15, .15), y: b[1] + A(-.1, .2), z: b[2] + A(-.15, .15), vx: (a[0] - b[0]) / l, vy: (a[1] - b[1]) / l, vz: (a[2] - b[2]) / l, u: -i * .03, l, s0: .16, s1: .05, c0: c, tb: 1, b: 1, seret: 0 }); } break;
      case 'tarik': this.sorotan(sas, tetap, .13, kali(c, .28), .55); this.sorotan(sas, tetap, .035, c, .5, .06); for (let i = 0; i < 6; i++) { const l = .5; this.p({ x: b[0], y: b[1] + .05, z: b[2], vx: (a[0] - b[0]) / l, vy: (a[1] - b[1]) / l, vz: (a[2] - b[2]) / l, u: -i * .07, l, s0: .5, s1: .12, c0: c, a: .7, tb: 1, b: 3, seret: 0 }); } break;
      case 'tubruk': case 'dinamit': case 'jala': break;
      case 'flak': this.kilat(...a, .5); this.asap(...a, .13, .7, .4, .3); break;
      case 'dron': this.asap(...a, .16, .9, .6, .3); break;
      default: { this.kilat(...a, w === 'raksasa' ? 1.6 : w === 'balis' || w === 'brahmos' ? 1.1 : w === 'mortir' ? .5 : w === 'hwacha' ? .16 : .6, [8, 5, 2]); const rapat = w === 'raksasa' && this.t - (this.besarT ?? -9) < 1.5, n = rapat ? 2 : K.asap || w === 'raksasa' ? 6 : 3; if (w === 'raksasa' && !rapat) this.besarT = this.t; for (let i = 0; i < n; i++) this.p({ x: a[0], y: a[1] - .1, z: a[2], vx: -sin(arah) * A(.3, 1.8) + A(-.4, .4), vy: A(.05, .5), vz: -cos(arah) * A(.3, 1.8) + A(-.4, .4), l: A(.7, 1.5), s0: .18, s1: K.asap === 2 ? 1.1 : w === 'raksasa' ? .85 : .55, c0: [.66, .64, .62], a: w === 'raksasa' ? .28 : .4, seret: 2 }); if (w === 'raksasa') this.view.guncang(a[0], a[2], 1.2); }
    }
    this.pel.push({ w, a, sas, u: 0, l: max(.04, lama), arah, khas: K, lengkung: K.lk ? K.lk < 0 ? -K.lk * min(1, D / 5) : D * K.lk : 0, lama: [...a], acak: R() * 6.28, n: 0 });
  },
  pelKhas(q, c, d) {
    if (this.pelSakti(q, c)) return;
    const K = q.khas, w = q.w, o = { x: c[0], y: c[1], z: c[2], tb: 1 }, t = q.u * 11 + q.acak;
    if (w === 'sonik') { while (q.n < q.u / q.l * 9) { q.n++; const y = max(c[1], .1); this.cincinCahaya(c[0], y - .12, c[2], .45 + q.n * .13, K.c, .4); this.gelembung({ x: c[0], y, z: c[2], r0: .1 + q.n * .03, r1: .3 + q.n * .07, c: kali(K.c, .45), l: .3 }); } return; }
    if (w === 'dron') { const g = min(1, q.l - q.u), s = sin(t * .4) * .22 * g; this.drone.push([[c[0] + cos(q.arah) * s, c[1], c[2] - sin(q.arah) * s], q.arah, 0]); return; }
    if (w === 'asam') { this.p({ ...o, l: .07, s0: .34, s1: .24, c0: kali(K.c, .7), b: 1 }); this.p({ x: c[0], y: c[1], z: c[2], vx: A(-.2, .2), vy: A(-.4, 0), vz: A(-.2, .2), l: A(.4, .8), s0: .14, s1: .05, c0: [.3, .7, .08], a: .7, g: 2 }); return; }
    if (w === 'jala') { for (let i = 0; i < 3; i++) { const f = t + i * 2.094, p = [c[0] + cos(f) * .2, c[1] + .1, c[2] + sin(f) * .2]; this.p({ x: p[0], y: p[1], z: p[2], l: .06, s0: .13, s1: .1, c0: [.2, .14, .09], a: 1, b: 1 }); this.sorotan(() => c, () => p, .01, [.9, .8, .6], .04); } return; }
    if (w === 'flak') { this.p({ ...o, l: .05, s0: .16, s1: .1, c0: [9, 6, 2], b: 1 }); this.p({ x: d[0], y: d[1], z: d[2], l: .1, s0: .1, s1: .03, c0: [6, 3, 1], tb: 1, b: 1 }); return; }
    if (w === 'dinamit') { this.rudal.push([c, [c[0] + cos(t) * .3, c[1] + sin(t) * .3, c[2]], .42]); this.p({ ...o, vx: A(-.6, .6), vy: A(0, .8), vz: A(-.6, .6), l: .2, s0: .09, s1: .02, c0: [10, 6, 2], b: 2 }); if (R() < .5) this.asap(...c, .05, .5, .6, .3); return; }
    if (!K.r) return; this.rudal.push([c, d, K.r]); if (!K.asap) { if (R() < .5) this.p({ x: c[0], y: c[1], z: c[2], l: .5, s0: .06 * K.r, s1: .22 * K.r, c0: [.6, .6, .6], a: .3 }); return; }
    const J = hypot(c[0] - q.lama[0], c[1] - q.lama[1], c[2] - q.lama[2]), n = min(12, ceil(J / (K.asap < 1 ? .4 : .2))); for (let i = 0; i < n; i++) { const p = lerp(q.lama, c, i / n); this.p({ x: p[0], y: p[1], z: p[2], vx: A(-.06, .06), vy: A(0, .12), vz: A(-.06, .06), l: A(.6, 1.2) * (.6 + K.asap * .4), s0: .07 * K.r, s1: .34 * K.r, c0: [.8, .78, .75], a: .36 }); }
    this.p({ x: d[0], y: d[1], z: d[2], l: .06, s0: .32 * K.r, s1: .2 * K.r, c0: [9, 4.6, 1.5], tb: 1, b: 1 }); q.lama = c;
  },
  kenaKhas(w, x, y, z, air) {
    if (this.kenaSakti(w, x, y, z, air)) return;
    const K = W_KHAS[w], c = K.c, tanah = !air && y < .8;
    switch (w) {
      case 'relgun': this.kilat(x, y, z, 1, c); this.percik(x, y, z, 24, 3.4, c); this.cincinCahaya(x, y + .05, z, 1.1, kali(c, .6), .4); this.ledak(x, y, z, .5, { air, hangus: tanah }); return;
      case 'setrum': this.kilat(x, y, z, .9, c); this.percik(x, y, z, 14, 2.4, c); if (tanah) this.gosong(x, z, .6); return;
      case 'laser': this.p({ x, y, z, l: .16, s0: .3, s1: .45, c0: c, tb: 1, b: 2 }); this.percik(x, y, z, 5, 1.6, [7, 6, 2]); if (R() < .5) this.asap(x, y, z, .1, .8, .2, .35); return;
      case 'mikro': this.gelembung({ x, y, z, r0: .3, r1: .9, c: kali(c, .7), l: .5 }); this.percik(x, y + .15, z, 12, 1.8, [3, 6, 11]); for (let i = 0; i < 4; i++) this.asap(x + A(-.2, .2), y, z + A(-.2, .2), .14, 1.2, .7, .3); return;
      case 'sonik': this.view.guncang(x, z, .5); for (let i = 0; i < 3; i++) this.cincinCahaya(x, max(y - .1, YAIR + .05), z, 1.7, kali(c, .8), .5, -i * .1); for (let i = 0; i < 12; i++) { const a = R() * 6.28; this.p({ x: x + cos(a) * .5, y: y + .05, z: z + sin(a) * .5, vx: cos(a) * 2, vy: A(.1, .5), vz: sin(a) * 2, l: A(.6, 1.1), s0: .2, s1: .7, c0: air ? [.85, .93, 1] : this.warnaDebu, a: .35, seret: 2.4 }); } return;
      case 'api': this.p({ x, y, z, vy: .6, l: .5, s0: .4, s1: .2, c0: [8, 3.4, .7], c1: [1.6, .2, .03], tb: .9 }); return;
      case 'beku': for (let i = 0; i < 3; i++) this.p({ x: x + A(-.25, .25), y: y + A(-.1, .3), z: z + A(-.25, .25), vy: A(-.2, .3), l: A(.5, 1), s0: .2, s1: .55, c0: [.85, .95, 1], a: .35 }); this.p({ x: x + A(-.2, .2), y: y + A(0, .3), z: z + A(-.2, .2), l: .3, s0: .16, s1: .04, c0: ES, tb: 1, b: 2 }); return;
      case 'asam': for (let i = 0; i < 20; i++) { const a = R() * 6.28, k = A(.4, 1.8); this.p({ x, y: y + .1, z, vx: cos(a) * k, vy: A(.6, 2.2), vz: sin(a) * k, l: A(.5, 1), s0: .16, s1: .05, c0: [.35, .85, .1], a: .85, g: 5, b: i % 2 }); } this.cincinCahaya(x, y + .05, z, 1.3, kali(c, .5), .5); return;
      case 'flak': this.p({ x, y, z, l: .1, s0: .7, s1: 1, c0: [7, 4, 1.4], tb: 1, b: 1 }); this.percik(x, y, z, 12, 3.4); for (let i = 0; i < 5; i++) this.p({ x: x + A(-.25, .25), y: y + A(-.15, .2), z: z + A(-.25, .25), vx: A(-.5, .5), vy: A(-.1, .3), vz: A(-.5, .5), l: A(.8, 1.6), s0: .25, s1: .8, c0: [.1, .095, .09], c1: [.25, .24, .23], a: .55, seret: 2 }); return;
      case 'tubruk': this.percik(x, y, z, 14, 2.8); for (let i = 0; i < 6; i++) this.debu(x + A(-.4, .4), y - .1, z + A(-.4, .4), .35); this.view.guncang(x, z, .6); return;
      case 'belati': this.percik(x, y, z, 4, 1.2, [6, 7, 8]); return;
      case 'jala': { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, p = [x + cos(a) * .42, y - .12, z + sin(a) * .42], b = a + .785, q = [x + cos(b) * .42, y - .12, z + sin(b) * .42], t = [x, y + .3, z]; this.sorotan(() => p, () => q, .016, [1.4, 1.2, .9], 1); if (i % 2) this.sorotan(() => p, () => t, .012, [1.2, 1, .8], .9); } this.debu(x, y - .1, z, .25); return; }
      case 'senter': for (let i = 0; i < 3; i++) this.cincinCahaya(x, y + .08, z, .75, c, .5, -i * .22); return;
      case 'senapal': this.percik(x, y, z, 10, 2.2); this.debu(x, y - .1, z, .3); return;
      case 'hisap': this.cincinCahaya(x, y + .02, z, .5, c, .4); return;
      case 'tarik': this.cincinCahaya(x, y + .02, z, .7, c, .4); return;
      case 'termo': this.ledak(x, y, z, K.L, { air, hangus: tanah }); this.gelembung({ x, y, z, r0: .3, r1: 1.7, c: [2.6, 1, .3], l: .3 }); return;
      case 'bongkar': this.ledak(x, y, z, K.L, { air, hangus: tanah }); if (!air) for (let i = 0; i < 9; i++) this.keping.push({ x, y: y + .3, z, vx: A(-3, 3), vy: A(3, 6), vz: A(-3, 3), r: R() * 6, vr: A(-9, 9), s: A(1, 2.2), l: A(1.8, 3) }); return;
      default: this.ledak(x, y, z, K.L || .7, { air, hangus: tanah }); if (K.L > 1.8) { this.cincinCahaya(x, y + .08, z, 3, [2.4, 1.6, .8], .6); this.view.guncang(x, z, 2); }
    }
  },
  // ---------- kejadian ----------
  // Petir yang melompat lewat titik-titik p.
  rantai(p) { const T = p.map(([x, z]) => [x, this.medan.yUnit(x, z) + .3, z]); for (let i = 1; i < T.length; i++) this.antre.push({ t: i * .05, f: () => { for (let j = 0; j < 2; j++) this.sorotan(() => T[i - 1], () => T[i], .036 - j * .014, j ? LISTRIK : [8, 10, 13], .3, .26 + j * .12); this.kilat(...T[i], .5, LISTRIK); this.percik(...T[i], 8, 2, LISTRIK); } }); },
  teror(x, z, p) { const y = 2.7, c = [6.5, .5, 5]; this.kilat(x, y, z, 1.8, c); for (let i = 0; i < 2; i++) this.p({ x, y: .12, z, u: -i * .3, l: 1.1, s0: 2, s1: 9, c0: kali(c, .07), a: .5, tb: 1, b: 3 }); for (const [a, b] of p) { const q = [a, this.medan.yUnit(a, b) + .3, b]; this.sorotan(() => [x, y, z], () => q, .05, c, .8, .5); this.gelembung({ x: q[0], y: q[1], z: q[2], r0: 1.2, r1: .45, c, l: .9 }); } },
  dobrak(x, z) { const y = .6; this.ledak(x, y, z, .6, { hangus: false }); for (let i = 0; i < 10; i++) { this.debu(x + A(-1, 1), .1, z + A(-1, 1), .6); this.keping.push({ x, y, z, vx: A(-3, 3), vy: A(2, 4), vz: A(-3, 3), r: 0, vr: A(-9, 9), s: A(.6, 1.4), l: 2 }); } },
  lahir(x, z) { const y = this.medan.yUnit(x, z); this.cincinCahaya(x, y + .06, z, .9, [1.6, 3, 4.4], .6); for (let i = 0; i < 7; i++) this.debu(x + A(-.4, .4), y, z + A(-.4, .4), .35); },
  bangkit(x, z) { const y = this.medan.yUnit(x, z); this.tibaAneh(2, x, z); this.sorotan(() => [x, y, z], () => [x, y + 2.4, z], .05, [3, .8, 7], .7, .12); },
  macet(x, z) { const y = this.medan.yUnit(x, z) + 1.1; this.kilat(x, y, z, .6, [6, 3, 9]); this.percik(x, y, z, 16, 2.2, [5, 3, 9]); this.asap(x, y, z, .16, 1, .12, .4); },
  untung(x, z) { for (let i = 0; i < 12; i++) this.p({ x: x + A(-.6, .6), y: A(.6, 1.4), z: z + A(-.6, .6), vy: A(.6, 1.3), l: A(.7, 1.2), s0: .16, s1: .04, c0: [7, 5, 1.2], tb: 1, b: 2, seret: .4 }); },
  // Tanah berbahaya. Kejadian dengan tempat yang sama hanya memperpanjang yang sudah ada.
  tambahZona(k, x, z, r, l) { const Z = this.zona ||= [], q = Z.find(q => q.k === k && hypot(q.x - x, q.z - z) < .1); if (q) q.sampai = max(q.sampai, this.t + l); else { Z.push({ k, x, z, r, sampai: this.t + l, y: max(this.medan.yUnit(x, z), YAIR) }); if (k === 'api' && this.medan.yUnit(x, z) > -.1) this.gosong(x, z, r * 1.7); } },
  langkahKhas(dt) {
    if (!this.zona?.length) return; this.zona = this.zona.filter(q => q.sampai > this.t); const V = this.view, dekat = this.zona.filter(q => q.tampak !== false && hypot(q.x - V.tx, q.z - V.tz) < V.jarak * 1.5 + q.r), rem = min(1, 26 / (dekat.reduce((n, q) => n + q.r * q.r, 0) || 1)) * (opt.efek ? 1 : .5);
    for (const q of dekat) {
      const sisa = min(1, (q.sampai - this.t) / 1.2), n = q.r * q.r * dt * rem * (.3 + .7 * sisa), kali2 = f => { const v = f * n; return (v | 0) + (R() < v % 1 ? 1 : 0); }, T = () => { const a = R() * 6.28, k = sqrt(R()) * q.r * .95; return { x: q.x + cos(a) * k, y: q.y + .04, z: q.z + sin(a) * k }; };
      if (q.k === 'api') { for (let i = kali2(17); i--;) this.p({ ...T(), vy: A(.5, 1.3), vx: A(-.1, .2), l: A(.35, .8), s0: A(.22, .42), s1: .06, c0: [7, 2.8, .5], c1: [2, .3, .04], tb: .95, seret: .6 }); for (let i = kali2(2.4); i--;) { const p = T(); this.asap(p.x, p.y + .5, p.z, .32, 2, .07, .4); } if (R() < n * 1.4) { const p = T(); this.percik(p.x, p.y + .2, p.z, 1, .8); } }
      else if (q.k === 'racun') { for (let i = kali2(2.7); i--;) this.p({ ...T(), y: q.y + A(.05, .5), vx: A(-.12, .16), vy: A(.02, .16), vz: A(-.12, .12), l: A(1.6, 2.8), s0: .35, s1: A(.9, 1.4), c0: [.24, .46, .05], c1: [.36, .56, .12], a: .24, seret: .4 }); if (R() < n * 3) this.p({ ...T(), vy: A(.2, .5), l: A(.5, 1), s0: .09, s1: .03, c0: RACUN, tb: 1, b: 1 }); }
      else { for (let i = kali2(4.5); i--;) this.p({ ...T(), vy: A(.25, .9), l: A(.8, 1.7), s0: A(.05, .11), s1: .02, c0: [3.4, 5, .4], tb: 1, b: 1, seret: .2 }); for (let i = kali2(1.3); i--;) this.p({ ...T(), y: q.y + .25, vx: A(-.1, .1), vy: .08, vz: A(-.1, .1), l: A(1.8, 3), s0: .6, s1: 1.7, c0: [.42, .5, .12], a: .16, seret: .3 }); }
    }
  },
};
