// Mencari room di jaringan lokal lewat UDP. Dikirim ke alamat siaran SETIAP jaringan (Wi-Fi, kabel, Radmin VPN), bukan hanya jaringan utama,
// jadi room tetap ketemu walaupun Radmin VPN menyala.
import dgram from 'node:dgram'; import { networkInterfaces } from 'node:os';
export const PORT_LAN = Number(process.env.PORT_LAN) || 34599; const TANDA = 'REDRECON1';
export const alamatLan = () => Object.entries(networkInterfaces()).flatMap(([nama, a]) => a.filter(q => !q.internal && (q.family === 'IPv4' || q.family === 4) && !q.address.startsWith('169.254.')).map(q => ({ nama, ip: q.address, siaran: q.address.split('.').map((b, i) => (+b & +q.netmask.split('.')[i]) | (~+q.netmask.split('.')[i] & 255)).join('.') })));
const baca = b => { const s = b.toString('utf8'); if (!s.startsWith(TANDA) || s.length > 1200) return null; try { return JSON.parse(s.slice(TANDA.length)); } catch { return null; } };
const tulis = o => Buffer.from(TANDA + JSON.stringify(o));
// daftar(): room yang sedang terbuka di komputer ini.
export function dengarkan(daftar) {
  const s = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  s.on('message', (b, dari) => { const m = baca(b); if (!m || typeof m.cari !== 'string') return; for (const r of daftar()) if (m.cari === '*' ? r.umum : m.cari === r.kode) s.send(tulis({ ada: r }), dari.port, dari.address, () => {}); });
  s.on('error', e => { console.error('Pencarian LAN tidak aktif:', e.message); try { s.close(); } catch {} }); s.bind(PORT_LAN, process.env.HOST === '127.0.0.1' ? '127.0.0.1' : undefined); return s;
}
export function cariLan(kode = '*', lama = 900) {
  return new Promise(ok => {
    const s = dgram.createSocket('udp4'), hasil = new Map(); let usai = false; const tutup = () => { if (usai) return; usai = true; try { s.close(); } catch {} ok([...hasil.values()]); };
    s.on('error', tutup); s.on('message', (b, dari) => { const r = baca(b)?.ada; if (!r || typeof r.kode !== 'string' || !/^[A-Z2-9]{5}$/.test(r.kode) || !Number.isInteger(r.port)) return; const k = r.kode; if (!hasil.has(k)) hasil.set(k, { kode: k, nama: String(r.nama || '').slice(0, 24), isi: +r.isi || 0, maks: +r.maks || 0, main: !!r.main, nonton: Number.isInteger(r.nonton) ? r.nonton : -1, v: +r.v || 0, u: `http://${dari.address}:${r.port}` }); if (kode !== '*') setTimeout(tutup, 60); });
    s.bind(0, () => { try { s.setBroadcast(true); } catch {} const p = tulis({ cari: kode }), ke = new Set(['127.0.0.1', '255.255.255.255', ...alamatLan().map(a => a.siaran)]), kirim = () => { if (!usai) for (const a of ke) s.send(p, PORT_LAN, a, () => {}); }; kirim(); setTimeout(kirim, 250); });
    setTimeout(tutup, lama);
  });
}
