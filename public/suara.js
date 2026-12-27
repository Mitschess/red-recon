// Voice chat. Suara mikrofon dipadatkan jadi paket 40 ms, lewat komputer host, lalu diteruskan ke semua pemain atau ke tim saja.
// Alamat IP pemain tidak dibuka ke pemain lain, dan tidak ada yang direkam.
import { bunyi } from './bunyi.js'; import { opt, simpan } from './setelan.js'; import { tombol } from './tombol.js'; import { awal, padatkan, buka } from './adpcm.js'; import { WARNA } from './data.js';
export const TANDA = 86; const SEMUA = 1, TIM = 2, NAMA = { [SEMUA]: 'everyone', [TIM]: 'team' };
let H = { biner() {}, lapor() {}, orang: () => [], main: () => false }, dalam = false, mik = null, nyala = null, tekan = 0, kunci = 0, diam = false, arah = 0, level = 0, buntut = 0, gerbang = 0, akhirArah = SEMUA, tunda = [], paket = null, sandi = awal();
const setelan = new Map(), dengar = new Map();      // id pemain -> { v, bisu }, dan id pemain -> jalur suaranya
const terus = () => opt.mikMode !== 'tahan', ambang = () => 10 ** (-(20 + opt.peka * 40) / 20), kawan = () => { const l = H.orang(), a = l.find(q => q.aku); return l.filter(q => !q.aku && q.ada && (!H.main() || q.tim === a?.tim)); };
export const atur = id => { let q = setelan.get(id); if (!q) setelan.set(id, q = { v: 1, bisu: false }); return q; };
export const teman = () => H.orang().filter(q => !q.aku), status = () => ({ mik: !!mik, dalam, level, ambang: ambang(), arah });

// ---------- mikrofon ----------
const SEBAB = { NotAllowedError: 'The microphone is not allowed yet. Check Windows Settings, Privacy & security, Microphone.', NotFoundError: 'No microphone found. Plug in a microphone or headset first.', NotReadableError: 'Another app is using the microphone.' };
const minta = id => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, ...(id && { deviceId: { exact: id } }) } }), hentikan = s => { for (const t of s.getTracks()) t.stop(); };
const alat = async () => (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.label && !['default', 'communications'].includes(d.deviceId)); export const daftarMik = () => mik ? alat() : Promise.resolve([]);
export function nyalakan() {
  if (mik) return Promise.resolve(true); if (nyala) return nyala;
  const p = (async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) { H.lapor('The browser does not allow the microphone at this address. Use the Red Recon app, or an invite link that starts with https.'); return false; }
    let s; try {
      s = await minta(); if (opt.mikNama) { const d = (await alat()).find(q => q.label === opt.mikNama); if (d && s.getAudioTracks()[0].getSettings().deviceId !== d.deviceId) { hentikan(s); s = await minta(d.deviceId).catch(() => minta()); } }
      const { ac } = bunyi.jalur(); await (ac.rrMik ||= ac.audioWorklet.addModule('/mik.js')); if (nyala !== p) { hentikan(s); return false; }      // keluar dari room selagi menunggu izin
      const src = ac.createMediaStreamSource(s), f = ac.createBiquadFilter(), w = new AudioWorkletNode(ac, 'mik', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' }); f.type = 'lowpass'; f.frequency.value = 7000; src.connect(f).connect(w); w.port.onmessage = e => olah(e.data);
      const m = mik = { s, src, f, w }; s.getAudioTracks()[0].onended = () => { if (mik === m) { matikan(); H.lapor('The microphone was disconnected.'); } }; return true;
    } catch (e) { if (s) hentikan(s); console.warn('Mikrofon:', e.name, e.message); H.lapor(SEBAB[e.name] || 'The microphone could not be opened.'); return false; }
  })();
  nyala = p; p.finally(() => { if (nyala === p) nyala = null; gambar(); }); gambar(); return p;
}
export function matikan() { nyala = null; tekan = kunci = 0; ubah(0); level = 0; tunda = []; const m = mik; mik = null; if (m) { m.w.port.onmessage = null; m.src.disconnect(); m.f.disconnect(); hentikan(m.s); } gambar(); }
export async function gantiMik(nama) { opt.mikNama = nama; simpan(); if (mik) { matikan(); await nyalakan(); } }
export function ubahCara() { tekan = kunci = 0; diam = false; gambar(); }
function ubah(a) { if (a === arah) return; if (arah && paket) { const p = new Int16Array(640); p.set(paket); kirim(p); } paket = null; if (a) { sandi = awal(); akhirArah = a; } arah = a; gambar(); }
const kirim = p => { const b = padatkan(p, sandi, 1); b[0] = arah === TIM ? 1 : 0; H.biner(b); };
function olah({ r, p }) {
  const t = performance.now(); level = Math.max(r, level * .86); let a = 0;
  if (terus()) { if (r > ambang()) gerbang = t + 450; if (dalam && !diam && t < gerbang) a = opt.mikMode === 'tim' ? TIM : SEMUA; }
  else { const k = tekan || kunci; if (k) { buntut = t + 140; akhirArah = k; a = k; } else if (t < buntut) a = akhirArah; if (!dalam) a = 0; }      // ekor pendek supaya akhir kata tidak terpotong
  if (a === TIM && !kawan().length) a = 0; ubah(a);
  tunda.push(p); while (tunda.length > (terus() ? 4 : 1)) tunda.shift(); if (terus() && tunda.length < 4) return; p = terus() ? tunda[0] : tunda.pop(); if (!arah) return;      // selalu aktif: ditahan 60 ms supaya awal kata tidak terpotong
  if (!paket) paket = p; else { const q = new Int16Array(640); q.set(paket); q.set(p, 320); paket = null; kirim(q); }
}

// ---------- tombol bicara ----------
export async function bicara(a) {
  if (!dalam) return; if (!a) { tekan = 0; return gambar(); }
  if (!mik) { const lama = !!nyala; if (await nyalakan() && !lama) H.lapor(terus() ? 'Microphone on. Your friends can hear you.' : `Microphone ready. Hold ${tombol.label('KeyV')} to talk to everyone, ${tombol.label('KeyC')} for your team only.`); return; }
  if (terus()) { diam = !diam; return gambar(); } if (a === TIM && !kawan().length) return H.lapor('You have no teammates yet. Hold ' + tombol.label('KeyV') + ' to talk to everyone.'); tekan = a; gambar();
}
const ARAH = { KeyV: SEMUA, KeyC: TIM }; let ditahan = '';
addEventListener('keydown', e => { if (!dalam || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input:not([type=checkbox],[type=range]), textarea, select')) return; const a = ARAH[tombol.terjemah(e.code)]; if (a) { e.preventDefault(); ditahan = e.code; bicara(a); } });
const lepas = () => { ditahan = ''; if (tekan) bicara(0); }; addEventListener('keyup', e => { if (e.code === ditahan) lepas(); }); addEventListener('blur', lepas);

// ---------- mendengar ----------
export function terima(buf) {
  const u = new Uint8Array(buf); if (u.length < 8) return; const id = u[1], S = atur(id); if (!dalam || S.bisu) return; const { ac, keluar } = bunyi.jalur(); if (!ac) return; let T = dengar.get(id);
  if (!T) { T = { lanjut: 0, jeda: .1, sisa: 0, f: ac.createBiquadFilter(), g: ac.createGain() }; T.f.type = 'lowpass'; T.f.frequency.value = 7200; T.f.connect(T.g).connect(keluar); dengar.set(id, T); } T.g.gain.value = S.v * opt.voice * 1.1; T.tim = u[2]; const baru = !T.omong; T.omong = performance.now() + 320; T.terima = (T.terima || 0) + 1; if (baru) { bunyi.temanBicara(true); gambar(); }
  if (ac.state !== 'running') return; const x = buka(u.subarray(3)), l = 16000 / ac.sampleRate, n = Math.round(x.length / l), B = ac.createBuffer(1, n, ac.sampleRate), o = B.getChannelData(0), t = ac.currentTime;
  for (let i = 0; i < n; i++) { const p = (i + 1) * l - 1, k = Math.floor(p), a = k < 0 ? T.sisa : x[k], b = x[Math.min(x.length - 1, k + 1)]; o[i] = a + (b - a) * (p - k); } T.sisa = x[x.length - 1];
  // Cadangan waktu bertambah kalau jaringannya tersendat, dan mengecil lagi kalau lancar. Yang menumpuk dilewati supaya tidak makin tertinggal.
  if (T.lanjut < t + .005) { if (t - T.lanjut < .5) T.jeda = Math.min(.32, T.jeda + .05); else T.jeda = Math.max(.09, T.jeda - .015); T.lanjut = t + T.jeda; } else if (T.lanjut > t + .7) return;
  const s = ac.createBufferSource(); s.buffer = B; s.connect(T.f); T.lanjut = Math.round(T.lanjut * ac.sampleRate) / ac.sampleRate; s.start(T.lanjut); T.lanjut += n / ac.sampleRate;
}
setInterval(() => { const t = performance.now(); let ganti = false, ada = false; for (const T of dengar.values()) if (T.omong) { if (T.omong < t) { T.omong = 0; ganti = true; } else ada = true; } if (ganti) { bunyi.temanBicara(ada); gambar(); } }, 100);

// ---------- tampilan ----------
const el = (t, c = '', isi = '') => { const e = document.createElement(t); if (c) e.className = c; if (isi) e.textContent = isi; return e; }, kotak = el('div'), bmik = el('button'), daftar = el('div', 'omong'); kotak.id = 'voice'; bmik.type = 'button'; kotak.append(bmik, daftar);
const MIK = mati => `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" fill="none"/>${mati ? '<path d="M4 3.5 20 20.5" class="coret" fill="none"/>' : ''}</svg>`;
let dulu = '';
export function gambar() {
  if (!dalam) return; const hidup = mik && !(terus() && diam), V = tombol.label('KeyV'), C = tombol.label('KeyC'), teks = !mik ? nyala ? 'Waiting for permission' : 'Turn on microphone' : arah ? `Talking to ${H.main() ? NAMA[arah] : 'everyone'}` : terus() ? diam ? 'Microphone off' : 'Microphone on' : H.main() ? `${V} everyone, ${C} team` : `Hold ${V}`;
  const o = []; if (arah) o.push(['You', H.orang().find(q => q.aku), arah === TIM]); for (const [id, T] of dengar) if (T.omong) { const q = H.orang().find(z => z.id === id); if (q) o.push([q.nama, q, T.tim]); }
  const kini = JSON.stringify([teks, !!hidup, arah, kunci, o.map(([n, q, t]) => [n, q?.warna, t])]); if (kini === dulu) return; dulu = kini;
  bmik.className = arah ? 'bicara' : hidup ? 'siap' : ''; bmik.innerHTML = MIK(!hidup); bmik.append(el('span', '', teks)); bmik.title = !mik ? 'Turn on the microphone to talk with other players' : terus() ? 'Click to mute or unmute' : 'Hold to talk to everyone. Click once to keep talking, click again to stop.';
  daftar.replaceChildren(...o.map(([n, q, t]) => { const e = el('span'), g = el('i'); g.innerHTML = '<u></u><u></u><u></u>'; e.append(g, (t && H.main() ? '[team] ' : '') + n); e.style.setProperty('--w', WARNA[q?.warna]?.[1] || '#fff'); return e; }));
}
let mulai = 0, awalnya = false; bmik.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); bmik.setPointerCapture(e.pointerId); mulai = performance.now(); awalnya = !!mik; if (!kunci || !mik) bicara(SEMUA); });
const angkat = () => { if (!mulai) return; const cepat = performance.now() - mulai < 280, k = kunci; mulai = 0; bicara(0); if (awalnya && !terus()) kunci = cepat && !k ? SEMUA : 0; gambar(); }; bmik.addEventListener('pointerup', angkat); bmik.addEventListener('pointercancel', angkat);
bmik.addEventListener('keydown', e => { if (e.code !== 'Space' && e.code !== 'Enter') return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return; if (mik && !terus()) { kunci = kunci ? 0 : SEMUA; gambar(); } else bicara(SEMUA); });

export const siap = h => { H = { ...H, ...h }; };
// Dipanggil saat masuk room, pindah antara lobi dan pertandingan (wadah: tempat tombolnya), dan saat keluar (wadah kosong).
export function pasang(wadah) { if (!wadah) { if (!dalam) return; dalam = false; matikan(); for (const T of dengar.values()) { T.f.disconnect(); T.g.disconnect(); } dengar.clear(); setelan.clear(); diam = false; bunyi.temanBicara(false); kotak.remove(); dulu = ''; return; } dalam = true; if (kotak.parentNode !== wadah) wadah.append(kotak); gambar(); }
export const ukur = () => ({ mik: !!mik, dalam, arah, kunci, tekan, terima: Object.fromEntries([...dengar].map(([i, T]) => [i, T.terima])) });
