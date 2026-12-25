// Kode room lewat internet. Host menitipkan alamatnya di papan pesan umum ntfy.sh (gratis, tanpa akun, pesan hilang sendiri setelah 12 jam).
// Nama papan dan kunci enkripsinya dihitung dari kode, jadi ntfy.sh tidak tahu kode maupun alamatnya, dan orang tanpa kode tidak bisa membaca atau memalsukannya.
import { scrypt, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
const PAPAN = process.env.PAPAN_KODE || 'https://ntfy.sh', ALAMAT = /^https:\/\/[a-z0-9]+(?:-[a-z0-9]+)+\.trycloudflare\.com$/;
export const bentukKode = c => /^[A-HJKMNP-Z2-9]{5}$/.test(c);      // sama dengan huruf yang dipakai newCode di server.js
const jeda = ms => new Promise(ok => setTimeout(ok, ms)), ingat = new Map();
const turunan = kode => { if (!ingat.has(kode)) ingat.set(kode, new Promise((ok, no) => scrypt(kode, 'red-recon/kode/1', 48, { N: 32768, r: 8, p: 1, maxmem: 64 << 20 }, (e, k) => e ? no(e) : ok({ url: `${PAPAN}/rr-${k.toString('hex', 0, 16)}`, kunci: k.subarray(16) })))); return ingat.get(kode); };   // sengaja lambat (0,1 detik) supaya kode tidak bisa ditebak massal
const kemas = (kunci, o) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', kunci, iv), isi = Buffer.concat([c.update(JSON.stringify(o)), c.final()]); return Buffer.concat([iv, c.getAuthTag(), isi]).toString('base64'); };
const bukaKemasan = (kunci, s) => { try { const b = Buffer.from(s, 'base64'), d = createDecipheriv('aes-256-gcm', kunci, b.subarray(0, 12), { authTagLength: 16 }); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()])); } catch { return null; } };
async function minta(url, opsi) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, { ...opsi, signal: AbortSignal.timeout(7000) }); if (!r.ok) throw Error('jawaban ' + r.status); return await r.text(); }
    catch (e) { if (i === 2) throw e; await jeda(1500 * (i + 1)); }
  }
}
// Menitipkan alamat. Alamat kosong berarti room sudah ditutup.
export async function titip(kode, alamat) { const { url, kunci } = await turunan(kode); await minta(url, { method: 'POST', headers: { 'X-Firebase': 'no' }, body: kemas(kunci, { u: alamat }) }); }
// Mengembalikan alamat host, atau '' kalau kodenya tidak dikenal. Titipan terbaru yang berlaku.
export async function cari(kode) {
  const { url, kunci } = await turunan(kode); let u = '';
  for (const b of (await minta(url + '/json?poll=1')).split('\n')) { let m; try { m = JSON.parse(b); } catch { continue; } if (m?.event !== 'message') continue; const o = bukaKemasan(kunci, m.message); if (o && (o.u === '' || ALAMAT.test(o.u))) u = o.u; }
  return u;
}
// Pesan baru terbaca 1 sampai 2 detik setelah dititipkan. Ditunggu sampai benar-benar terbaca, supaya "Kode siap" berarti siap.
export async function titipSampaiSiap(kode, alamat) {
  await titip(kode, alamat);
  for (let i = 0; i < 12; i++) { await jeda(500); if (await cari(kode) === alamat) return; }
  throw Error('titipan tidak terbaca');
}
