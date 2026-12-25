// Layar pembuka: NVIDIA, three.js, MITSCHESS (tersusun dari balok), pindaian tank, lalu judul yang mendarat di menu.
// Tombol atau klik melewati satu kartu, Esc langsung ke menu. Bisa dimatikan di Opsi > Permainan. Menghapus logo-nvidia.svg berarti menghapus kartunya.
import { bunyi } from './bunyi.js'; import { opt } from './setelan.js';
const { sin, cos, PI, min, max, random: R } = Math, jepit = (v, a = 0, b = 1) => max(a, min(b, v)), luwes = v => { v = jepit(v); return v * v * (3 - 2 * v); };
const cari = new URLSearchParams(location.search); let sudah = ''; try { sudah = sessionStorage.getItem('rr-intro') || sessionStorage.getItem('rr-sesi'); } catch {}
// Tidak diputar saat memuat ulang di tengah sesi, saat datang dari tautan room, atau saat diuji (?b).
const aktif = opt.intro && !sudah && !cari.has('b') && !cari.has('r'); let buka, siap; const muat = new Promise(r => { buka = r; }), menu = new Promise(r => { siap = r; });
export const pembuka = { menutup: aktif, muat, siap: () => siap() };

const el = (c, isi = '', t = 'div') => { const e = document.createElement(t); e.className = c; e.innerHTML = isi; return e; };
let D, isi, lewati = false, tutup = false;
const henti = () => lewati || tutup, tahan = s => new Promise(r => { const a = performance.now() + s * 1000, f = () => henti() || performance.now() >= a ? r() : setTimeout(f, 12); f(); });
const dgn = (k, v) => { if (!henti()) bunyi.main(k, v); };
async function kartu(c, f) { if (tutup) return; isi = el('pbKartu ' + c); D.append(isi); lewati = false; const k = isi; await f(k); if (c === 'judul') return; k.style.transitionDuration = henti() ? '.12s' : '.35s'; k.classList.add('pudar'); await new Promise(r => setTimeout(r, henti() ? 130 : 370)); k.remove(); }

const masukan = e => { if (e.code === 'F11') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown' && !e.repeat || e.type === 'pointerdown') { bunyi.bangun(true); lewati = true; if (e.code === 'Escape') tutup = true; } }, MASUKAN = ['keydown', 'keyup', 'pointerdown', 'pointerup', 'click', 'wheel', 'contextmenu'];

// ---------- 1. NVIDIA ----------
async function nvidia(k) {
  const g = new Image(); g.src = '/logo-nvidia.svg'; try { await g.decode(); } catch { lewati = true; buka(); return; }
  g.alt = 'NVIDIA'; const w = el('pbSapu'), t = g.cloneNode(); t.className = 'tepi'; w.append(g, t); k.append(el('cahaya'), w, el('hukum', 'Dibuat dan diuji di kartu grafis NVIDIA. NVIDIA dan logonya adalah merek dagang NVIDIA Corporation, yang tidak membuat atau mensponsori game ini.', 'p'));
  dgn('introSapu', .5); await tahan(.95); dgn('introBalok', .5); await tahan(.25);
  buka(); await menu; await tahan(1.15);      // menu dibangun selagi logonya diam
}

// ---------- 2. three.js ----------
async function three(k) {
  const s = ['m63.02 200.61-43.213-174.94 173.23 49.874z', 'm106.39 50.612 21.591 87.496-86.567-24.945z', 'm84.91 125.03-10.724-43.465 43.008 12.346z', 'm63.458 38.153 10.724 43.465-43.008-12.346z', 'm149.47 62.93 10.724 43.465-43.008-12.346z', 'm84.915 125.06 10.724 43.465-43.008-12.346z'];
  k.append(el('cahaya'), el('three', `<svg viewBox="0 0 226.77 226.77" role="img" aria-label="three.js"><g transform="translate(8.964 4.2527)">${s.map((d, i) => `<path d="${d}" pathLength="1" style="animation-delay:${.05 + i * .13}s"/>`).join('')}</g></svg><b>three.js</b>`));
  dgn('introData', .35); await tahan(1); dgn('introBalok', .5); await tahan(1.35);
}

// ---------- 3. MITSCHESS ----------
const BALOK = ['001111100', '001000100', '011101110', '010101010', '110111011', '101000101', '111111111'];
async function studio(k) {
  const g = el('balok'); BALOK.forEach((b, y) => [...b].forEach((v, x) => { const e = document.createElement('i'); if (v === '1') { e.className = 'ada'; e.style.animationDelay = (R() * .85 + (6 - y) * .045).toFixed(3) + 's'; } g.append(e); }));
  k.append(el('cahaya'), g, el('namaStudio', 'MITSCHESS', 'b'), el('kecil', 'mempersembahkan', 'span'));
  for (let i = 0; i < 11 && !henti(); i++) { dgn('introBalok', .28 + i * .025); await tahan(.115 - i * .002); } await tahan(.18); if (henti()) return;
  k.classList.add('nyala'); dgn('introGong', .85); await tahan(2.5);
}

// ---------- 4. pindaian: rangka kawat dari model tank yang dipakai di game ----------
let kawat = null;
async function siapkanKawat() {
  const T = await import('three'), { model } = await import('./model.js'), { unit, NEGARA } = await import('./data.js'), n = ['us', 'de', 'ru', 'kr', 'fr', 'gb'][R() * 6 | 0], S = unit(n, 'mbt'), m = model(S.model), l = [];
  for (const [b, y, z] of [['badan', 0, 0], ['kubah', m.ty, m.tz]]) if (m[b]) { const p = new T.EdgesGeometry(m[b], b === 'kubah' ? 17 : 28).attributes.position.array; for (let i = 0; i < p.length; i += 3) l.push(p[i], p[i + 1] + y, p[i + 2] + z); }
  let a = 1e9, c = -1e9, h = 0; for (let i = 0; i < l.length; i += 3) { a = min(a, l[i + 2]); c = max(c, l[i + 2]); h = max(h, l[i + 1]); } const s = 2.6 / (c - a), t = (a + c) / 2; for (let i = 0; i < l.length; i += 3) { l[i] *= s; l[i + 1] *= s; l[i + 2] = (l[i + 2] - t) * s; } kawat = { p: new Float32Array(l), h: h * s, nama: S.nama, negara: NEGARA[n].nama, y: m.ty * s + (h * s - m.ty * s) * .45, z: (m.tz - t) * s };
}
async function pindai(k) {
  if (!kawat) return; const c = document.createElement('canvas'), x = c.getContext('2d'), { p, h: H } = kawat, W = c.width = innerWidth, h = c.height = innerHeight, F = h * 1.25, S = h / 1080, lbl = el('sasaran', `<b></b><span></span>`), mulai = performance.now(); k.append(c, lbl); let hidup = true, X = 0, Y = 0, Z = 0, ya, pi, jr, ty; const nama = lbl.firstChild, ket = lbl.lastChild;
  const pj = (a, b, d) => { const u = a * cos(ya) - d * sin(ya), v = a * sin(ya) + d * cos(ya), q = b - ty; Z = v * cos(pi) - q * sin(pi) + jr; Y = h * .52 - (q * cos(pi) + v * sin(pi)) * F / Z; X = W / 2 + u * F / Z; }, garis = (a, b, d, e, f, g) => { pj(a, b, d); const X0 = X, Y0 = Y; pj(e, f, g); x.moveTo(X0, Y0); x.lineTo(X, Y); };
  const gambar = () => {
    if (!hidup) return; requestAnimationFrame(gambar); const u = (performance.now() - mulai) / 1000, dekat = max(0, u - 2.7); ya = .62 + u * .2 + dekat * dekat * .5; pi = .3 - u * .03; jr = 5.1 - u * .28 - dekat * dekat * dekat * 5; ty = .38; x.clearRect(0, 0, W, h); x.lineCap = 'round';
    // Lantai radar: lingkaran jarak, garis bidik, dan sapuannya.
    const buka = luwes(u / .8), sp = u * 2.6; x.lineWidth = 1.2 * S; x.strokeStyle = 'rgba(255,90,69,.3)'; x.beginPath(); for (let r = 1; r < 5; r++) { const q = r * .85 * buka; for (let i = 0; i <= 72; i++) { pj(sin(i / 36 * PI) * q, 0, cos(i / 36 * PI) * q); if (Z < .2) Z = .2; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } } for (let i = 0; i < 12; i++) { const a = i / 6 * PI; garis(sin(a) * .85 * buka, 0, cos(a) * .85 * buka, sin(a) * 3.4 * buka, 0, cos(a) * 3.4 * buka); } x.stroke();
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,74,55,${.2 * (1 - i / 26) * buka})`; x.beginPath(); pj(0, 0, 0); x.moveTo(X, Y); for (const a of [sp - i * .035, sp - (i + 1) * .035]) { pj(sin(a) * 3.4 * buka, 0, cos(a) * 3.4 * buka); x.lineTo(X, Y); } x.fill(); }
    // Tank tersusun dari bawah ke atas mengikuti bidang pindai.
    const y = luwes((u - .35) / 1.55) * (H + .06), P = [new Path2D(), new Path2D(), new Path2D()]; if (u > .35) for (let i = 0; i < p.length; i += 6) { const a = p[i + 1], b = p[i + 4], r = min(a, b); if (r > y) continue; pj(p[i], a, p[i + 2]); const X0 = X, Y0 = Y, Z0 = Z; pj(p[i + 3], min(b, y), p[i + 5]); const q = P[y - r < .07 && y < H ? 2 : (Z0 + Z) / 2 < jr ? 1 : 0]; q.moveTo(X0, Y0); q.lineTo(X, Y); }
    x.lineWidth = 1.15 * S; x.strokeStyle = 'rgba(190,205,210,.26)'; x.stroke(P[0]); x.strokeStyle = 'rgba(236,243,243,.8)'; x.stroke(P[1]); x.lineWidth = 1.8 * S; x.strokeStyle = '#ffd9c9'; x.stroke(P[2]);
    if (u > .35 && y < H + .05) { x.beginPath(); for (const [a, b] of [[-.8, -1.5], [.8, -1.5], [.8, 1.5], [-.8, 1.5]]) { pj(a, y, b); a < 0 && b < 0 ? x.moveTo(X, Y) : x.lineTo(X, Y); } x.closePath(); x.fillStyle = 'rgba(255,74,55,.07)'; x.fill(); x.lineWidth = 2 * S; x.strokeStyle = '#ff5a45'; x.stroke(); }
    // Nama sasaran, dengan garis penunjuk ke kubah.
    const n = jepit((u - 1.75) / .5), z = jepit(1 - dekat * 3); if (n > 0) { pj(0, kawat.y, kawat.z); const A = X, B = Y, C = A + 250 * S * min(1, n * 2), E = B - 190 * S * min(1, n * 2); x.globalAlpha = z; x.lineWidth = 2 * S; x.strokeStyle = '#ff5a45'; x.beginPath(); x.arc(A, B, 7 * S, 0, 7); x.moveTo(A + 5 * S, B - 5 * S); x.lineTo(C, E); x.lineTo(C + 330 * S * n, E); x.stroke(); x.globalAlpha = 1; lbl.style.transform = `translate(${C + 12 * S}px,${E}px)`; lbl.style.opacity = z; nama.textContent = kawat.nama.slice(0, Math.ceil(n * kawat.nama.length)); ket.textContent = n === 1 ? kawat.negara : ''; }
    const kl = jepit((u - 3.2) / .4); if (kl) { x.fillStyle = `rgba(255,236,226,${kl * kl})`; x.fillRect(0, 0, W, h); }
  }; gambar();
  dgn('introData', .7); await tahan(1.75); dgn('siap', .6); await tahan(.85); dgn('introSapu', .8); await tahan(1); hidup = false; if (!henti()) k.style.background = '#ffece2';
}

// ---------- 5. judul ----------
function lapis(k, buang) { const s = document.querySelector('#layarMenu .logo svg').cloneNode(true); s.innerHTML = s.innerHTML.replace(/id="(\w+)"/g, `id="$1${buang}"`).replace(/url\((?:&quot;)?#(\w+)(?:&quot;)?\)/g, `url(#$1${buang})`); const t = [...s.querySelectorAll('text')], b = s.lastElementChild; if (buang === 1) { t[0].remove(); } else { t[1].remove(); t[2].remove(); b.remove(); } const w = el('hurufJudul'); w.append(s); k.append(w); return w; }
function percik(k, n, y) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = innerWidth, h = c.height = innerHeight, S = h / 1080, q = Array.from({ length: n }, () => { const a = -PI / 2 + (R() - .5) * 2.7, v = (160 + R() * 640) * S; return { x: W / 2 + (R() - .5) * 860 * S, y: h * y, a: cos(a) * v, b: sin(a) * v, u: .5 + R() * .7, r: (1.2 + R() * 2.4) * S }; }); k.append(c); let l = performance.now(), t = 0; x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  const f = () => { const w = performance.now(), d = min(.05, (w - l) / 1000); l = w; t += d; x.clearRect(0, 0, W, h); for (const p of q) { const s = 1 - t / p.u; if (s <= 0) continue; p.b += 900 * S * d; p.a *= 1 - d; p.x += p.a * d; p.y += p.b * d; x.lineWidth = p.r; x.strokeStyle = `rgba(255,${90 + 150 * s | 0},${40 + 120 * s * s | 0},${s})`; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.a * .022, p.y - p.b * .022); x.stroke(); } if (t < 1.3) requestAnimationFrame(f); else c.remove(); }; f();
}
async function judul(k) {
  const g = el('goyang'), a = lapis(g, 2), b = lapis(g, 1), hantam = async (e, n, y) => { e.classList.add('hantam'); await tahan(.13); if (henti()) return; bunyi.main('introHentak', 1); g.classList.remove('getar'); void g.offsetWidth; g.classList.add('getar'); const w = el('kilat'); k.append(w); setTimeout(() => w.remove(), 500); percik(k, n, y); };
  k.append(el('cahaya api'), g); bunyi.mulaiMusik(); await tahan(.3); if (!henti()) await hantam(a, 90, .44); await tahan(.55); if (!henti()) await hantam(b, 130, .62); await tahan(1.35); a.classList.add('ada'); b.classList.add('ada'); g.classList.remove('getar');
  // Hitam menyingkir, logonya terbang ke tempatnya di menu.
  const L = document.querySelector('#layarMenu .logo svg').getBoundingClientRect(), Q = a.getBoundingClientRect(), d = henti() ? 260 : 1050; pembuka.menutup = false; if (!L.width || !Q.width) return; dgn('introSapu', .45);
  D.classList.add('singkap'); document.body.classList.remove('intro'); k.querySelector('.api').animate([{}, { opacity: 0 }], { duration: d * .5, fill: 'forwards' }); await Promise.all([g.animate([{ transform: 'none' }, { transform: `translate(${L.x - Q.x}px,${L.y - Q.y}px) scale(${L.width / Q.width})` }], { duration: d, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' }).finished, D.animate([{ backgroundColor: '#000' }, { backgroundColor: '#0000' }], { duration: d * .85, easing: 'ease-in-out', fill: 'forwards' }).finished]);
}

async function jalan() {
  D = el(''); D.id = 'pembuka'; document.body.append(D); document.body.classList.add('intro'); for (const m of MASUKAN) addEventListener(m, masukan, { capture: true, passive: false }); try { sessionStorage.setItem('rr-intro', '1'); } catch {}
  try {
    bunyi.bangun(true); await kartu('mitra', nvidia); buka(); await menu; siapkanKawat().catch(e => console.warn('Pindaian dilewati', e)); await kartu('mitra putih', three); await kartu('studio', studio); await kartu('pindai', pindai); if (!tutup) await kartu('judul', judul);
  } catch (e) { console.error(e); }
  pembuka.menutup = false; bunyi.mulaiMusik(); document.body.classList.remove('intro'); document.querySelector('#layarMenu .logo').style.animation = 'none'; D.remove();
  setTimeout(() => { for (const m of MASUKAN) removeEventListener(m, masukan, { capture: true }); }, tutup || lewati ? 250 : 0);      // ketukan beruntun tidak boleh menekan tombol menu
}
if (aktif) jalan(); else { buka(); siap(); }
