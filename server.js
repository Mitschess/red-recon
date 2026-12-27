// Server Red Recon: berkas game, room, pencarian LAN, dan kode room lewat internet.
import http from 'node:http'; import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { randomInt, randomBytes } from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { setPriority, constants } from 'node:os'; import { spawn } from 'node:child_process';
import { WebSocketServer } from 'ws'; import { Room } from './room.js'; import { baca, daftar, hapus, bacaRekor, SIDIK } from './simpanan.js'; import { maksPeta } from './peta.js'; import { VERSI } from './public/data.js'; import { dengarkan, cariLan, alamatLan } from './lan.js'; import { cariCloudflared, bukaJalur } from './terowongan.js'; import { titip, titipSampaiSiap, cari, bentukKode } from './kode.js';
try { setPriority(0, constants.priority.PRIORITY_ABOVE_NORMAL); } catch {}
// KUNCI hanya dimiliki jendela game di komputer ini. Tanpa itu, orang lain tidak bisa membuka jalur internet atau memindai jaringan lewat server ini.
const KUNCI = process.env.KUNCI || randomBytes(16).toString('hex'), PORT = Number(process.env.PORT) || 34567, MAKS_ROOM = 20, TAHAN = 90000, di = p => fileURLToPath(new URL(p, import.meta.url)), KAS = process.env.KAS === '1' || existsSync(di('cheat.txt'));
const JENIS = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', png: 'image/png', svg: 'image/svg+xml', mp3: 'audio/mpeg' }, BERKAS = new Map(); for (const f of readdirSync(di('public'))) { const j = JENIS[f.split('.').at(-1)]; if (j) BERKAS.set('/' + f, ['public/' + f, j]); }
BERKAS.set('/', BERKAS.get('/index.html')); BERKAS.set('/peta.js', ['peta.js', JENIS.js]); for (const f of ['three.module.js', 'three.core.js']) BERKAS.set('/' + f, ['node_modules/three/build/' + f, JENIS.js]);
const padat = new Map(), muat = f => { const m = statSync(f).mtimeMs, l = padat.get(f); if (l?.m === m) return l; const raw = readFileSync(f), e = { m, raw, gz: f.endsWith('.mp3') ? null : gzipSync(raw), tag: `"${Math.round(m).toString(36)}-${raw.length.toString(36)}"` }; padat.set(f, e); return e; };
const rooms = new Map(), ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', kodeBaru = () => { let c; do c = Array.from({ length: 5 }, () => ABC[randomInt(ABC.length)]).join(''); while (rooms.has(c)); return c; };

// ---------- jalur internet ----------
let jalur = null, alamatNet = ''; const titipan = new Map(), SEGARKAN = 6 * 3600e3;
const pasangKode = (kode, u) => { const l = titipan.get(kode); if (l?.u === u && Date.now() - l.m < SEGARKAN) return l.hasil; const t = { u, m: Date.now() }; titipan.set(kode, t); return t.hasil = titipSampaiSiap(kode, u).then(() => true, e => { console.error('Kode gagal dititipkan:', e.message); if (titipan.get(kode) === t) titipan.delete(kode); return false; }); };
setInterval(() => { for (const [kode, t] of titipan) if (!rooms.has(kode)) { titipan.delete(kode); titip(kode, '').catch(() => {}); } else if (Date.now() - t.m >= SEGARKAN) pasangKode(kode, t.u); }, 5000).unref();
async function bukaInternet(r) {
  try { jalur ||= (async () => { const exe = cariCloudflared(); if (!exe) throw Error('cloudflared tidak ada'); const u = await bukaJalur(exe, PORT, { putus: () => { jalur = null; alamatNet = ''; titipan.clear(); for (const q of rooms.values()) if (q.net) { q.net = 0; q.semua({ t: 'net', n: 0, why: 'The internet link was lost. Open it again from the lobby.' }); } } }).siap; alamatNet = u; return u; })();
    const u = await jalur; if (!rooms.has(r.kode)) return; const ok = await pasangKode(r.kode, u); r.net = ok ? 2 : 1; r.semua({ t: 'net', n: r.net, u, why: ok ? '' : 'The code service cannot be reached. Share the link instead.' });
  } catch (e) { jalur = null; r.net = 0; console.error('Jalur internet gagal:', e.message); r.semua({ t: 'net', n: 0, why: 'The internet link could not be opened. Check your connection. LAN still works.' }); }
}
const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0], j = (n, o) => { res.writeHead(n, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  if (url === '/lan' || url === '/alamat' || url.startsWith('/simpanan') || url.startsWith('/kode/')) {
    if (req.headers['x-kunci'] !== KUNCI) return j(403, {}); if (url === '/lan') return j(200, (await cariLan()).filter(r => !rooms.has(r.kode))); if (url === '/alamat') return j(200, alamatLan().map(a => ({ nama: a.nama, u: `http://${a.ip}:${PORT}` })));
    if (url === '/simpanan') return j(200, { l: daftar(), rekor: bacaRekor() }); if (url.startsWith('/simpanan/hapus/')) return j(200, { ok: hapus(url.slice(16)) }); if (url.startsWith('/simpanan')) return j(404, {});
    const kode = url.slice(6); if (!bentukKode(kode)) return j(200, { why: 'That code is mistyped. A room code has 5 letters or digits, without I, L, O, 0, and 1.' }); if (rooms.has(kode)) return j(200, { u: '' });
    const l = (await cariLan(kode, 1200))[0]; if (l) return j(200, { u: l.u, lan: 1 }); try { const u = await cari(kode); return j(200, u ? { u } : { why: 'Room not found. Check the code, and make sure you are on the same network or the host has opened the room to the internet.' }); } catch { return j(200, { why: 'The room is not on this network, and the internet code service cannot be reached.' }); }
  }
  const f = BERKAS.get(url); if (!f || req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(404); return res.end('Not found'); }
  try { const e = muat(di(f[0])), gz = !url.endsWith('.mp3') && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), b = gz ? e.gz : e.raw; if (req.headers['if-none-match'] === e.tag) { res.writeHead(304, { etag: e.tag }); return res.end(); } res.writeHead(200, { etag: e.tag, 'content-type': f[1], 'content-length': b.length, vary: 'accept-encoding', ...(gz && { 'content-encoding': 'gzip' }), 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }); res.end(b); } catch { res.writeHead(500); res.end('Could not read the file'); }
});

// ---------- sambungan pemain ----------
const bersih = n => (typeof n === 'string' ? n.replace(/[\p{C}<>]/gu, '').trim().slice(0, 14) : '') || 'Commander', wss = new WebSocketServer({ server, maxPayload: 16384 });
wss.on('connection', ws => {
  let r = null, a = null, coba = 0, jatah = 150, jatahSuara = 60, pergi = false; ws.hidup = true; const isi = setInterval(() => { jatah = 150; jatahSuara = Math.min(60, jatahSuara + 30); }, 1000), gagal = (why, x) => ws.send(JSON.stringify({ t: 'err', why, x }));
  const masuk = (ruang, q) => { r = ruang; a = q; r.kosong = 0; ws.send(JSON.stringify({ t: 'kamu', id: a.id, token: a.token, kode: r.kode, net: r.net || 0, u: r.net ? alamatNet : '' })); r.kabarkan(); if (r.fase === 'main' && !r.maju) { r.kirimAwal(a); if (r.akhir) r.kirim(a, r.akhir); } };
  ws.on('message', (raw, biner) => {
    if (biner) { if (a && jatahSuara > 0) { jatahSuara--; r.suara(a, raw); } return; } if (--jatah < 0) return ws.terminate(); let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') return ws.send(`{"t":"pong","k":${+m.k || 0}}`);
    if (m.t === 'pergi') { pergi = true; return ws.close(); }
    if (a) { if (m.t === 'internet') { if (m.k === KUNCI && a.id === r.host && !(r.net > 0) && !r.netBuka) { r.netBuka = true; bukaInternet(r).finally(() => { r.netBuka = false; }); } return; } if (m.t === 'kas') { if (KAS && KUNCI && m.k === KUNCI && r.tambahKas(a, m.n)) ws.send('{"t":"kas"}'); return; } return r.pesan(a, m); }
    if (m.t !== 'buat' && m.t !== 'gabung' && m.t !== 'berkas') return; if (m.v !== VERSI) return gagal('Your game version differs from the host. Use the same app, or open the host address in a browser.');
    if (m.t === 'berkas') { if (m.k !== KUNCI) return gagal('Only the host computer can open saved matches.'); if (rooms.size >= MAKS_ROOM) return gagal('The server is full.'); const rek = baca(String(m.id || '')); if (!rek) return gagal('That file could not be read.'); if (rek.sidik !== SIDIK) return gagal('That file was made with a different game version.'); const q = new Room(kodeBaru(), !!m.umum); rooms.set(q.kode, q); const o = q.tambah(bersih(m.nama), ws); r = q; a = o; ws.send(JSON.stringify({ t: 'kamu', id: a.id, token: a.token, kode: q.kode, net: 0, u: '' })); try { q.bukaBerkas(rek, a, String(m.id).startsWith('replay-')); } catch (e) { console.error('Berkas gagal dibuka:', e); rooms.delete(q.kode); gagal('That file could not be opened.'); } return; }
    if (m.t === 'buat') { if (rooms.size >= MAKS_ROOM) return gagal('The server is full.'); const q = new Room(kodeBaru(), m.umum !== false); rooms.set(q.kode, q); masuk(q, q.tambah(bersih(m.nama), ws)); if (m.kampanye && !q.mulaiKampanye(a, m.kampanye)) { rooms.delete(q.kode); gagal('This campaign battle could not be started.'); } return; }
    if (++coba > 12) return ws.close(); const q = rooms.get(String(m.kode || '').toUpperCase().slice(0, 5)); if (!q) return gagal('Room not found. Check the code again.', 'kode');
    const lama = typeof m.token === 'string' && q.anggota.find(b => !b.bot && b.token === m.token); if (lama) { if (lama.ws && lama.ws !== ws) { lama.ws.ganti = true; lama.ws.close(); } lama.ws = ws; lama.hilang = 0; if (!q.host) q.host = lama.id; return masuk(q, lama); }
    const kursi = q.tempatKosong(bersih(m.nama)); if (kursi) { kursi.ws = ws; kursi.hilang = 0; kursi.token = randomBytes(12).toString('hex'); kursi.nama = bersih(m.nama); return masuk(q, kursi); }
    if (q.fase !== 'lobi') return gagal('A match is in progress in that room. Wait until it ends.'); if (q.anggota.length >= maksPeta(q.atur)) return gagal(`The room is full (${maksPeta(q.atur)} players).`); masuk(q, q.tambah(bersih(m.nama), ws));
  });
  ws.on('pong', () => { ws.hidup = true; }); ws.on('error', () => {});
  ws.on('close', () => { clearInterval(isi); if (!a || ws.ganti || a.ws !== ws) return; a.ws = null; a.hilang = pergi ? 1 : Date.now(); if (r.fase === 'lobi' && pergi) r.buang(a); else { if (r.host === a.id) { const b = r.manusia()[0]; if (b) r.host = b.id; } r.kabarkan(); } if (pergi && !r.manusia().length) rooms.delete(r.kode); });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.hidup) { ws.terminate(); continue; } ws.hidup = false; ws.ping(); } }, 10000);
let lalu = performance.now(); setInterval(() => { const k = performance.now(), dt = Math.min((k - lalu) / 1000, .25); lalu = k; for (const r of rooms.values()) try { r.detak(dt); } catch (e) { console.error('Room', r.kode, 'ditutup karena galat:', e); r.semua({ t: 'err', why: 'The match stopped because of a server error. The log is on the host computer.', keluar: 1 }); for (const a of r.anggota) { a.ws?.close(); a.ws = null; } rooms.delete(r.kode); } }, 10);
setInterval(() => { const k = Date.now(); for (const r of [...rooms.values()]) { if (r.fase === 'lobi') for (const a of [...r.anggota]) if (!a.bot && !a.ws && k - a.hilang > 20000) r.buang(a); if (!r.manusia().length) { r.kosong ||= k; if (k - r.kosong > TAHAN) rooms.delete(r.kode); } } }, 2000);

const gagal = e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is in use. Close the old server first.` : e); process.exit(1); }; server.on('error', gagal); wss.on('error', gagal);
server.listen(PORT, process.env.HOST || '0.0.0.0', () => {
  dengarkan(() => [...rooms.values()].filter(r => r.manusia().length).map(r => ({ kode: r.kode, umum: r.umum, nama: r.anggota.find(a => a.id === r.host)?.nama || '', isi: r.anggota.length, maks: maksPeta(r.atur), main: r.fase === 'main', port: PORT, v: VERSI })));
  const u = `http://localhost:${PORT}/#k=${KUNCI}`; if (process.env.KUNCI) console.log('SIAP'); else { console.log(`\nRed Recon is running.\n\n  Play on this computer : ${u}\n${alamatLan().map(a => `  Friends on ${a.nama.padEnd(12)}: http://${a.ip}:${PORT}`).join('\n')}\n\nKeep this window open while you play.\n`); if (!process.env.NO_OPEN) spawn('cmd', ['/c', 'start', '', u], { stdio: 'ignore', windowsHide: true }); }
});
