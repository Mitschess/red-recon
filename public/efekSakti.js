// Efek senjata raksasa, monster, pahlawan, dan kemampuannya (datanya di sakti.js). Digabung ke Efek bersama efekKhas.js.
import { YAIR } from './medan.js'; import { opt } from './setelan.js';
const { random: R, sin, cos, min, max, hypot, PI } = Math, A = (a, b) => a + R() * (b - a), kali = (c, k) => c.map(v => v * k);
const PLASMA = [1.4, 5.5, 13], JIWA = [7.5, .6, 4.4], UNGU = [5, 1, 11], EMAS = [9, 5.4, 1.2], ES = [2.2, 4.2, 6.5], RACUN = [.9, 4.6, .5];
export const W_SAKTI = { titan: { c: [6, 3, 1], r: 1.35, L: 1.5, asap: .5 }, tebas: { c: PLASMA }, hentak: { c: EMAS }, napas: { c: [9, 4, 1] }, sengat: { c: RACUN }, sukma: { c: JIWA }, plasmaH: { c: PLASMA }, singular: { c: UNGU, lk: .3 } };
export const JATUH_SAKTI = { titan: 'ledakB', plasmaH: 'ledakPlasma', singular: 'dominasi' };
export const EfekSakti = {
  // Mengembalikan true kalau senjata ini digambar di sini.
  tembakSakti(w, a, sas, lama, arah) {
    if (!W_SAKTI[w]) return false; const c = W_SAKTI[w].c, tetap = () => a, b = sas(), D = hypot(b[0] - a[0], b[2] - a[2]) || .1, ux = (b[0] - a[0]) / D, uz = (b[2] - a[2]) / D;
    switch (w) {
      case 'titan': this.kilat(...a, 2.2, [8, 5, 2]); this.view.guncang(a[0], a[2], 1.4); for (let i = 0; i < 6; i++) this.p({ x: a[0], y: a[1], z: a[2], vx: ux * A(.5, 3) + A(-.5, .5), vy: A(-.1, .6), vz: uz * A(.5, 3) + A(-.5, .5), l: A(.5, 1.1), s0: .22, s1: .8, c0: [.66, .64, .62], a: .32, seret: 2.4 }); break;
      case 'tebas': { // Sabetan: busur cahaya yang melintas di depan sasaran.
        const y = b[1] + .15, q = max(.45, min(1.5, D * .7)), t = i => { const f = -1.3 + i * .29, k = arah + f; return [b[0] - ux * q * .7 + sin(k) * q * 1.25, y + .55 * q * cos(f + .5), b[2] - uz * q * .7 + cos(k) * q * 1.25]; }; for (let i = 0; i < 9; i++) { const p = t(i), n = t(i + 1); this.antre.push({ t: i * .012, f: () => { this.sorotan(() => p, () => n, .07 * (.5 + q * .5), kali(c, .8), .26); this.sorotan(() => p, () => n, .025, [10, 12, 14], .2); } }); } break; }
      case 'hentak': this.view.guncang(b[0], b[2], 1.6); break;
      case 'napas': { const l = max(.16, lama), v = D / l; for (let i = 0; i < (opt.efek ? 30 : 14); i++) { const q = A(-.2, .2), k = v * A(.8, 1.15); this.p({ x: a[0], y: a[1], z: a[2], vx: (ux - uz * q) * k, vy: (b[1] - a[1]) / l + A(-.2, .4), vz: (uz + ux * q) * k, u: -i / 30 * .42, l: l * A(1, 1.4) + .12, s0: .16, s1: A(.8, 1.5), c0: [9, 4.2, .9], c1: [2.2, .3, .03], tb: .92, seret: 0 }); } this.kilat(...a, .6, [9, 4, 1]); break; }
      case 'sengat': this.sorotan(tetap, sas, .08, c, .22); this.sorotan(tetap, sas, .03, [8, 12, 7], .18); break;
      case 'sukma': for (let i = 0; i < 2; i++) this.sorotan(tetap, sas, .13 - i * .08, i ? [12, 7, 11] : kali(c, .7), .45 - i * .08, .16 * i); this.kilat(...a, 1.2, c); for (let i = 1; i < 6; i++) { const u = i / 6; this.gelembung({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u, r0: .08, r1: .34, c: kali(c, .3), l: .4 + i * .04 }); } break;
      case 'plasmaH': this.kilat(...a, .8, c); this.percik(...a, 6, 1.6, c); break;
      case 'singular': this.kilat(...a, 1, c); this.gelembung({ x: a[0], y: a[1], z: a[2], r0: .9, r1: .1, c, l: .4 }); break;
    } return true;
  },
  pelSakti(q, c) {
    const o = { x: c[0], y: c[1], z: c[2], tb: 1 }; switch (q.w) {
      case 'plasmaH': this.p({ ...o, l: .06, s0: .36, s1: .28, c0: PLASMA, b: 2 }); this.p({ ...o, l: .06, s0: .15, s1: .12, c0: [11, 13, 15], b: 1 }); this.p({ ...o, vx: A(-.3, .3), vy: A(-.2, .3), vz: A(-.3, .3), l: .3, s0: .12, s1: .02, c0: PLASMA, b: 1 }); return true;
      case 'singular': { this.p({ x: c[0], y: c[1], z: c[2], l: .06, s0: .3, s1: .3, c0: [.01, 0, .02], a: 1, b: 1 }); for (let i = 0; i < 3; i++) { const f = q.u * 14 + i * 2.1; this.p({ ...o, x: c[0] + cos(f) * .24, y: c[1] + sin(f) * .24, l: .22, s0: .14, s1: .03, c0: UNGU, b: 1 }); } return true; }
      case 'tebas': case 'hentak': case 'napas': case 'sengat': case 'sukma': return true;
    } return false;
  },
  kenaSakti(w, x, y, z, air) {
    if (!W_SAKTI[w]) return false; const c = W_SAKTI[w].c, tanah = !air && y < .8; switch (w) {
      case 'titan': this.ledak(x, y, z, 1.5, { air, hangus: tanah }); this.cincinCahaya(x, y + .08, z, 2.2, [2.4, 1.5, .7], .5); this.view.guncang(x, z, 1.2); break;
      case 'tebas': this.percik(x, y + .1, z, 16, 3, [8, 7, 4]); this.kilat(x, y, z, .5, c); if (tanah) this.debu(x, y - .1, z, .4); break;
      case 'hentak': this.hantam(x, z, 1.5); break;
      case 'napas': this.p({ x, y, z, vy: .8, l: .6, s0: .7, s1: .3, c0: [8, 3.4, .7], c1: [1.6, .2, .03], tb: .9 }); break;
      case 'sengat': this.percik(x, y, z, 14, 2.2, c); this.kilat(x, y, z, .6, c); for (let i = 0; i < 5; i++) this.p({ x, y, z, vx: A(-.5, .5), vy: A(.1, .5), vz: A(-.5, .5), l: A(.8, 1.4), s0: .2, s1: .8, c0: [.24, .5, .05], a: .35, seret: 1 }); break;
      case 'sukma': this.kilat(x, y, z, 1, c); this.gelembung({ x, y, z, r0: 1, r1: .3, c, l: .4 }); this.percik(x, y, z, 10, 2, c); break;
      case 'plasmaH': this.kilat(x, y, z, 1, c); this.percik(x, y, z, 14, 2.6, c); this.gelembung({ x, y, z, r0: .1, r1: .8, c: kali(c, .5), l: .3 }); if (tanah) this.gosong(x, z, .6); break;
      case 'singular': break;
    } return true;
  },
  // Hantaman kaki atau badan raksasa ke tanah.
  hantam(x, z, k) {
    const y = this.medan.yUnit(x, z), air = y < YAIR + .02; this.view.guncang(x, z, k); this.cincinCahaya(x, max(y, YAIR) + .06, z, k * 1.5, [1.6, 1.2, .7], .45); const n = opt.efek ? 18 : 9; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + A(-.2, .2), v = A(1.4, 2.6) * k; this.p({ x: x + sin(a) * .3, y: max(y, YAIR) + .06, z: z + cos(a) * .3, vx: sin(a) * v, vy: A(.2, .7), vz: cos(a) * v, l: A(.6, 1.2), s0: .22, s1: .75 * k, c0: air ? [.85, .93, 1] : this.warnaDebu, a: .4, seret: 2.6 }); }
    if (!air) for (let i = 0; i < 5; i++) this.keping.push({ x, y: y + .2, z, vx: A(-2, 2) * k, vy: A(2, 4), vz: A(-2, 2) * k, r: R() * 6, vr: A(-8, 8), s: A(.6, 1.4), l: 1.8 });
  },
  langkahRaksasa(x, z, y) { for (let i = 0; i < 4; i++) this.debu(x + A(-.3, .3), y, z + A(-.3, .3), .4); this.view.guncang(x, z, .55); },
  lubangHitam(x, z, r, laju = 1) {
    const y = max(this.medan.yUnit(x, z), YAIR) + .55, l = .9 / laju; this.view.guncang(x, z, 1.2); this.gelembung({ x, y, z, r0: r, r1: .15, c: kali(UNGU, .5), l }); this.p({ x, y, z, l, s0: .5, s1: 1.1, c0: [.005, 0, .01], a: 1, b: 1 });
    for (let i = 0; i < (opt.efek ? 70 : 30); i++) { const a = R() * 6.28, q = r * A(.4, 1.1), t = l * A(.5, 1); this.p({ x: x + cos(a) * q, y: y + A(-.4, .5), z: z + sin(a) * q, vx: -cos(a) * q / t - sin(a) * 1.6, vy: 0, vz: -sin(a) * q / t + cos(a) * 1.6, l: t, s0: .14, s1: .03, c0: UNGU, tb: 1, b: 1, seret: 0 }); } this.antre.push({ t: l, f: () => { this.kilat(x, y, z, 1.8, UNGU); this.cincinCahaya(x, y - .4, z, r * 1.1, kali(UNGU, .7), .6); this.percik(x, y, z, 20, 3, UNGU); } });
  },
  orbit(x, z, r) {
    const y = max(this.medan.yUnit(x, z), YAIR); this.sorotan(() => [x, 24, z], () => [x, y, z], .75, kali(PLASMA, .5), 1.1); this.sorotan(() => [x, 24, z], () => [x, y, z], .28, [12, 14, 16], .9); this.kilat(x, y + 1, z, 4, PLASMA); this.ledak(x, y + .1, z, r * .9, { hangus: y > YAIR + .02 }); for (let i = 0; i < 3; i++) this.cincinCahaya(x, y + .1, z, r * 1.6, kali(PLASMA, .8), .7, -i * .12); this.percik(x, y + .2, z, 40, 4.5, PLASMA); this.view.guncang(x, z, 3);
  },
  // Kemampuan pahlawan. a: unitnya, l: lamanya.
  jago(k, a, x, z, r, l) {
    const y = max(this.medan.yUnit(x, z), YAIR), cc = (c, q = r, n = 2) => { for (let i = 0; i < n; i++) this.cincinCahaya(x, y + .08, z, q, c, .8, -i * .16); };
    switch (k) {
      case 'seru': cc([9, 4, .8], r, 3); if (a) this.sorotan(() => [a.x, (a.y || 0) + .4, a.z], () => [a.x, (a.y || 0) + 5, a.z], .16, EMAS, .7); break;
      case 'lompat': if (a) this.hantam(a.x, a.z, .8); this.p({ x, y: y + .05, z, l: .8, s0: r * 2, s1: r * 1.6, c0: [6, 1.4, .3], tb: 1, b: 3 }); break;
      case 'orbit': for (let i = 0; i < 6; i++) this.antre.push({ t: i * .22, f: () => this.cincinCahaya(x, y + .08, z, r * (1.5 - i * .2), [8, 1.2, .5], .3) }); this.sorotan(() => [x, 24, z], () => [x, y, z], .025, [10, 1.4, .7], 1.4); break;
      case 'bekap': this.gelembung({ x, y, z, r0: .4, r1: r, c: ES, l: .7 }); cc(ES); for (let i = 0; i < 40; i++) { const f = R() * 6.28, q = R() * r; this.p({ x: x + cos(f) * q, y: y + A(.1, 1), z: z + sin(f) * q, vy: -.2, l: A(1, 2.2), s0: .12, s1: .5, c0: [.88, .95, 1], a: .35 }); } break;
      case 'panggil': cc([1.6, 6, 2.6], 3); break;
      case 'badai': this.kilat(x, y + .4, z, 1.4, [3, 6, 13]); break;
      case 'pulih': cc([1, 6, 3.4], r, 3); for (let i = 0; i < 60; i++) { const f = R() * 6.28, q = Math.sqrt(R()) * r; this.p({ x: x + cos(f) * q, y: y + .1, z: z + sin(f) * q, vy: A(.4, 1.2), l: A(.7, 1.5), s0: .09, s1: .02, c0: [1, 7, 4], tb: 1, b: 1, seret: .3 }); } break;
      case 'bayang': for (let i = 0; i < 12; i++) this.p({ x: x + A(-.2, .2), y: y + A(.1, .7), z: z + A(-.2, .2), vx: A(-.5, .5), vy: A(0, .5), vz: A(-.5, .5), l: A(.7, 1.4), s0: .25, s1: .9, c0: [.1, .13, .16], a: .5, seret: 1.6 }); break;
      case 'rasuk': if (a) this.sorotan(() => [a.x, (a.y || 0) + .5, a.z], () => [x, y + .3, z], .07, JIWA, .8, .3); cc(JIWA); break;
      case 'kawah': cc(RACUN); for (let i = 0; i < 26; i++) this.p({ x, y: y + .1, z, vx: A(-2.4, 2.4), vy: A(2, 5), vz: A(-2.4, 2.4), l: A(.7, 1.3), s0: .2, s1: .08, c0: [.35, .85, .1], a: .85, g: 6, b: i % 2 }); this.view.guncang(x, z, 1.4); break;
    }
  },
  kematianRaksasa(x, z, H, laju = 1) { for (let i = 0; i < 9; i++) this.antre.push({ t: i * .13 / laju, f: () => { const y = A(.3, H); this.ledak(x + A(-.7, .7), y, z + A(-.7, .7), A(.8, 1.5), { udara: y > 1, hangus: false }); this.percik(x, y, z, 16, 3); } }); this.antre.push({ t: 1.25 / laju, f: () => { this.hantam(x, z, 2.4); this.ledak(x, .3, z, 2.2, { hangus: true }); } }); },
};
