// Efek senjata dan superweapon dua faksi khayalan: kendali pikiran, sinar, petir, plasma, gelembung perisai, dan kapal induk.
import * as T from 'three'; import { opt } from './setelan.js';
const { random: R, sin, cos, min, max, hypot, PI, sqrt } = Math, A = (a, b) => a + R() * (b - a);
const UNGU = [4.2, .9, 9], MERAHU = [8, .7, 5], HIJAU = [.7, 8, 4.6], BIRU = [2, 7, 9], ORANYE = [9, 3.2, .6], gelap = (c, k) => c.map(v => v * k);
export const W_ANEH = { pikir: UNGU, psi: UNGU, remuk: MERAHU, migrain: UNGU, denyut: HIJAU, plasma: HIJAU, sinar: ORANYE, busur: BIRU, meteor: ORANYE };
const JATUH = { migrain: 'ledakPsi', plasma: 'ledakPlasma', meteor: 'ledakB' }; export const suaraKena = w => JATUH[w];
const M4 = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), V = new T.Vector3(), ZZ = new T.Vector3(0, 0, 1), C = new T.Color(), NG = 90;
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// Titik sinar kapal induk ke-i. Harus sama dengan hitungan di sim.js.
export const lintasan = (x, z, rad, n, i) => { const a = i * .8, q = rad * sqrt(max(0, i) / n); return [x + sin(a) * q, z + cos(a) * q]; };
export const aneh = {
  siapkanAneh(sc) {
    this.garis = []; this.gel = []; this.induk = []; const g = new T.InstancedBufferGeometry(), b = new T.IcosahedronGeometry(1, 4); g.setAttribute('position', b.attributes.position); this.gB = {}; for (const k of ['iP', 'iW']) { this.gB[k] = new T.InstancedBufferAttribute(new Float32Array(NG * 4), 4); this.gB[k].setUsage(T.DynamicDrawUsage); g.setAttribute(k, this.gB[k]); }
    this.gM = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { waktu: { value: 0 } },
      vertexShader: 'attribute vec4 iP, iW; varying vec3 vN, vV, vO; varying vec4 vW; void main(){ vec4 q = viewMatrix * vec4(iP.xyz + position * iP.w, 1.); vN = normalize(mat3(viewMatrix) * position); vV = normalize(-q.xyz); vO = position; vW = iW; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform float waktu; varying vec3 vN, vV, vO; varying vec4 vW; void main(){ float f = pow(1. - abs(dot(vN, vV)), 2.2); vec3 h = abs(sin(vO * 13. + vec3(0., waktu * 2., 0.))); float s = smoothstep(.86, 1., max(h.x, max(h.y, h.z))) * .28; gl_FragColor = vec4(vW.rgb * (f + s + .04) * vW.a, 1.); }' })); this.gM.frustumCulled = false; this.gM.renderOrder = 6; g.instanceCount = 0; sc.add(this.gM);
  },
  gelembung(o) { if (this.gel.length < NG) this.gel.push({ u: 0, l: .5, r0: .7, r1: .7, c: BIRU, a: 1, ...o }); },
  // Garis cahaya: a dan b fungsi titik; zig = lebar kelokan petir, l = lama.
  sorotan(a, b, w, c, l, zig = 0) { this.garis.push({ a, b, w, c, l, zig, u: 0 }); },
  cincinCahaya(x, y, z, r, c, l = .5, u = 0) { this.p({ x, y, z, u, l, s0: r * .2, s1: r, c0: c, a: .85, tb: 1, b: 3 }); },
  tembakAneh(w, a, sas, lama, arah) {
    const c = W_ANEH[w], tetap = () => a; this.kilat(...a, w === 'remuk' ? .7 : w === 'denyut' ? .2 : .42, c);
    if (w === 'pikir') { this.sorotan(tetap, sas, .045, c, .75, .16); this.sorotan(tetap, sas, .02, [9, 6, 11], .55, .08); for (let i = 0; i < 7; i++) this.antre.push({ t: i * .07 + .001, f: () => { const p = lerp(a, sas(), (i + 1) / 7); this.p({ x: p[0], y: p[1], z: p[2], l: .5, s0: .08, s1: .3 + i * .05, c0: c, tb: 1, b: 2 }); } }); const q = sas(); this.gelembung({ x: q[0], y: q[1] + .1, z: q[2], r0: 1.1, r1: .45, c, l: .7 }); return; }
    if (w === 'psi') { this.sorotan(tetap, sas, .032, c, .22, .22); this.sorotan(tetap, sas, .016, [9, 7, 11], .16, .12); }
    else if (w === 'remuk') { this.sorotan(tetap, sas, .1, c, .3); this.sorotan(tetap, sas, .045, [11, 8, 10], .24); for (let i = 1; i < 6; i++) { const p = lerp(a, sas(), i / 6); this.p({ x: p[0], y: p[1], z: p[2], l: .4, s0: .12, s1: .42, c0: gelap(c, .5), tb: 1, b: 1 }); } }
    else if (w === 'sinar') { this.sorotan(tetap, sas, .075, c, .34); this.sorotan(tetap, sas, .03, [11, 9, 6], .3); }
    else if (w === 'busur') { for (let i = 0; i < 3; i++) this.sorotan(tetap, sas, .035 - i * .009, i ? c : [8, 10, 12], .26 + i * .06, .3 + i * .12); }
    const q = sas(); this.pel.push({ w, a, sas, u: 0, l: max(.04, lama), arah, aneh: c, lengkung: w === 'migrain' || w === 'meteor' ? hypot(q[0] - a[0], q[2] - a[2]) * .3 : 0, lama: [...a] });
  },
  pelAneh(q, c, d) {
    const w = q.w, o = { x: c[0], y: c[1], z: c[2], tb: 1 }; if (w === 'denyut') { this.p({ ...o, l: .07, s0: .17, s1: .1, c0: q.aneh, b: 1 }); this.p({ x: d[0], y: d[1], z: d[2], l: .14, s0: .09, s1: .02, c0: q.aneh, tb: 1, b: 1 }); }
    else if (w === 'plasma') { this.p({ ...o, l: .07, s0: .34, s1: .24, c0: q.aneh, b: 1 }); this.p({ ...o, l: .05, s0: .14, s1: .1, c0: [8, 11, 9], b: 1 }); for (let i = 0; i < 2; i++) this.p({ ...o, vx: A(-.3, .3), vy: A(-.2, .3), vz: A(-.3, .3), l: A(.2, .5), s0: .12, s1: .03, c0: gelap(q.aneh, .6), b: 1 }); }
    else if (w === 'migrain') { this.p({ ...o, l: .08, s0: .42, s1: .3, c0: q.aneh, b: 1 }); this.p({ ...o, l: .3, s0: .1, s1: .3, c0: gelap(q.aneh, .5), b: 3 }); if (R() < .7) this.p({ ...o, x: c[0] + A(-.2, .2), y: c[1] + A(-.2, .2), l: .3, s0: .12, s1: .04, c0: [9, 5, 11], b: 2 }); }
    else if (w === 'meteor') { this.p({ ...o, l: .08, s0: .5, s1: .36, c0: q.aneh, b: 1 }); for (let i = 0; i < 2; i++) this.p({ ...o, vx: A(-.2, .2), vy: A(0, .3), vz: A(-.2, .2), l: A(.3, .7), s0: .26, s1: .1, c0: [7, 2.4, .5], c1: [.7, .1, .02], tb: .85 }); if (R() < .6) this.asap(...c, .16, 1, .12, .4); }
  },
  kenaAneh(w, x, y, z, air) {
    const c = W_ANEH[w]; if (w === 'pikir') { for (let i = 0; i < 3; i++) this.cincinCahaya(x, y + .1 + i * .15, z, .7, c, .7, -i * .14); return; }
    if (w === 'denyut' || w === 'psi') { this.percik(x, y, z, 3, 1.3, c); this.p({ x, y, z, l: .13, s0: .16, s1: .3, c0: gelap(c, .6), tb: 1, b: 1 }); return; }
    if (w === 'busur') { this.percik(x, y, z, 12, 2.2, c); this.kilat(x, y, z, .6, c); this.asap(x, y, z, .16, .8, .2, .35); return; }
    if (w === 'meteor') { this.ledak(x, y, z, .95, { air, hangus: !air }); return; }
    if (w === 'remuk' || w === 'sinar') { this.kilat(x, y, z, .7, c); this.percik(x, y + .1, z, 16, 2.6, c); this.cincinCahaya(x, y + .05, z, .8, gelap(c, .7), .35); for (let i = 0; i < 3; i++) this.asap(x + A(-.15, .15), y, z + A(-.15, .15), .2, 1, .14, .45); if (!air && y < .8) this.gosong(x, z, .7); return; }
    const s = w === 'migrain' ? 1.5 : .8; this.view.guncang(x, z, s * .5); this.kilat(x, y + .1, z, s, c); this.cincinCahaya(x, y + .08, z, s * 1.35, c, .5); if (w === 'migrain') { this.cincinCahaya(x, y + .08, z, s * 1.35, gelap(c, .6), .7, -.12); this.gelembung({ x, y, z, r0: .2, r1: s, c, l: .45 }); }
    const n = w === 'migrain' ? 22 : 13; for (let i = 0; i < n; i++) { const a = R() * 6.28, k = A(.4, 1.8) * s; this.p({ x, y: y + .1, z, vx: cos(a) * k, vy: A(.3, 1.6) * s, vz: sin(a) * k, l: A(.3, .7), s0: .24 * s, s1: .06, c0: c, c1: gelap(c, .15), tb: 1, b: 1, seret: 2.4 }); } if (w === 'plasma') { for (let i = 0; i < 3; i++) this.asap(x, y, z, .24, 1.1, .16, .4); if (!air && y < .8) this.gosong(x, z, .9); }
  },
  // ---------- kejadian besar ----------
  dominasi(x, z, r) {
    const y = this.medan.yUnit(x, z); this.view.guncangan = max(this.view.guncangan, .3); this.gelembung({ x, y, z, r0: .6, r1: r, c: UNGU, l: 1.6, a: 1.3 }); this.gelembung({ x, y, z, r0: r, r1: r * .15, c: MERAHU, l: 1.1, a: .9 }); for (let i = 0; i < 5; i++) this.cincinCahaya(x, y + .12, z, r * 1.2, i % 2 ? MERAHU : UNGU, 1.4, -i * .22); this.sorotan(() => [x, 24, z], () => [x, y, z], .5, UNGU, 1.1); this.sorotan(() => [x, 24, z], () => [x, y, z], .22, [11, 8, 12], .9);
    for (let i = 0; i < 90; i++) { const a = R() * 6.28, k = sqrt(R()) * r; this.p({ x: x + cos(a) * k, y: y + A(.1, .6), z: z + sin(a) * k, vy: A(.5, 2.2), u: -k / r * .7, l: A(.5, 1.4), s0: A(.08, .24), s1: .03, c0: UNGU, tb: 1, b: 2, seret: .3 }); }
  },
  // Tanda superweapon sebelum tiba: cincin yang mengecil di atas sasaran.
  ancang(x, z, r, l, c) { const y = this.medan.yUnit(x, z), n = max(1, l / .7 | 0); for (let i = 0; i < n; i++) this.antre.push({ t: i * .7 + .01, f: () => { this.p({ x, y: y + .1, z, l: .7, s0: r * 1.1, s1: r * .2, c0: c, a: .3 + .6 * i / n, tb: 1, b: 3 }); } }); },
  kapalInduk(e, laju) { this.induk.push({ x: e.x, z: e.z, r: e.r, n: e.n, l: e.l / laju, k: e.k / laju, u: 0, a: R() * 6.28, px: e.x, pz: e.z }); },
  // Unit yang tiba tanpa parasut: 1 sinar angkut Orvex, 2 penyamar Noctis.
  tibaAneh(k, x, z) { const y = this.medan.yUnit(x, z); if (k === 1) { this.sorotan(() => [x, 16, z], () => [x, y, z], .16, HIJAU, .9); this.sorotan(() => [x, 16, z], () => [x, y, z], .06, [9, 12, 10], .8); this.cincinCahaya(x, y + .06, z, .8, HIJAU, .7); for (let i = 0; i < 14; i++) this.p({ x: x + A(-.25, .25), y: y + A(0, .4), z: z + A(-.25, .25), vy: A(.4, 1.8), l: A(.4, 1), s0: .08, s1: .02, c0: HIJAU, tb: 1, b: 2 }); } else { for (let i = 0; i < 12; i++) this.p({ x: x + A(-.2, .2), y: y + A(0, .4), z: z + A(-.2, .2), vx: A(-.4, .4), vy: A(.2, .7), vz: A(-.4, .4), l: A(.7, 1.4), s0: .22, s1: .6, c0: [.09, .03, .14], a: .6, seret: 1.4 }); this.cincinCahaya(x, y + .06, z, .7, UNGU, .6); } },
  langkahAneh(m, dt) {
    this.gM.material.uniforms.waktu.value = this.t; const batang = (a, b, w, c) => { if (m >= 600) return; V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = V.length() || .01; Q.setFromUnitVectors(ZZ, V.divideScalar(L)); this.im.setMatrixAt(m, M4.compose(P.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, S.set(w, w, L * 1.01))); this.im.setColorAt(m++, C.setRGB(...c)); };
    for (const g of this.garis) { g.u += dt; const k = g.u / g.l; if (k >= 1) continue; const a = g.a(), b = g.b(), w = g.w * (1 - k * k); if (!g.zig) { batang(a, b, w, g.c); continue; } const n = opt.efek ? 9 : 5; let q = a; for (let i = 1; i <= n; i++) { const f = i / n, z = i < n ? g.zig * sin(f * PI) : 0, p = lerp(a, b, f); p[0] += A(-z, z); p[1] += A(-z, z); p[2] += A(-z, z); batang(q, p, w, g.c); q = p; } } this.garis = this.garis.filter(g => g.u < g.l);
    for (const q of this.induk) { q.u += dt; const t = q.u - q.l, i = jepit(t / q.k, 0, 1) * (q.n - 1), [x, z] = lintasan(q.x, q.z, q.r, q.n, i), masuk = min(1, q.u / q.l), pergi = max(0, t - q.k - .4); q.y = 5.4 + (1 - masuk) ** 2 * 18 + pergi * pergi * 9; q.px += (q.x + (x - q.x) * .35 - q.px) * min(1, dt * 2); q.pz += (q.z + (z - q.z) * .35 - q.pz) * min(1, dt * 2); q.kipas = q.u * .5;
      if (t > -.7 && t < 0) this.p({ x: q.px + A(-1, 1), y: q.y - 1 + A(-.6, .2), z: q.pz + A(-1, 1), l: .3, s0: .3, s1: .05, c0: HIJAU, tb: 1, b: 1 });
      if (t >= 0 && t < q.k) { const y = this.medan.yUnit(x, z), a = [q.px, q.y - .75, q.pz], b = [x, y, z], g = 1 + .16 * sin(q.u * 40); batang(a, b, .34 * g, HIJAU); batang(a, b, .16 * g, [10, 13, 11]); this.p({ x, y: y + .15, z, l: .09, s0: 1.5, s1: 1.1, c0: HIJAU, tb: 1, b: 1 }); this.p({ x, y: y + .15, z, l: .07, s0: .7, s1: .5, c0: [11, 13, 11], tb: 1, b: 1 });
        if ((q.jeda = (q.jeda || 0) - dt) <= 0) { q.jeda = .07; this.gosong(x, z, 1.5); this.view.guncang(x, z, .5); this.percik(x, y + .1, z, 9, 3.4, HIJAU); for (let j = 0; j < 3; j++) this.p({ x: x + A(-.4, .4), y, z: z + A(-.4, .4), vx: A(-.5, .5), vy: A(.8, 2), vz: A(-.5, .5), l: A(.5, 1), s0: .5, s1: .9, c0: [7, 3.1, .8], c1: [.7, .1, .02], tb: .85, seret: 1.8 }); this.asap(x + A(-.4, .4), y + .2, z + A(-.4, .4), .5, 2.4, .08, .6); } } } this.induk = this.induk.filter(q => q.u < q.l + q.k + 2.4);
    let n = 0; const { iP, iW } = this.gB; for (const g of this.gel) { g.u += dt; const k = min(1, g.u / g.l), e = g.ikut; if (n >= NG || k >= 1) continue; const j = n++ * 4, a = g.a * (1 - k * k); iP.array.set([e ? e.x : g.x, (e ? e.y || 0 : g.y) + (e ? .2 : 0), e ? e.z : g.z, g.r0 + (g.r1 - g.r0) * sqrt(k)], j); iW.array.set([...g.c, a], j); } this.gel = this.gel.filter(g => g.u < g.l); this.gM.geometry.instanceCount = n; this.gM.visible = n > 0; iP.needsUpdate = iW.needsUpdate = true;
    return m;
  },
};
const jepit = (v, a, b) => v < a ? a : v > b ? b : v;
