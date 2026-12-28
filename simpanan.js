// Berkas simpanan dan tayangan ulang di komputer host. Isinya benih, pengaturan, dan daftar perintah; pertandingannya dihitung ulang dari situ.
import { mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync, renameSync } from 'node:fs'; import { gunzipSync, gzip } from 'node:zlib'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { createHash } from 'node:crypto';
const di = p => fileURLToPath(new URL(p, import.meta.url)), DIR = process.env.SIMPAN || di('./simpan'), POLA = /^(save|replay)-[a-z0-9-]{1,40}$/, MAKS = { save: 30, replay: 30 }, ingat = new Map();
// Aturan main yang berubah membuat hitungan ulangnya meleset, jadi simpanan hanya dibuka oleh versi yang sama persis.
export const SIDIK = (() => { const h = createHash('sha1'); for (const f of ['sim.js', 'sistem.js', 'istimewa.js', 'bantuan.js', 'jagoan.js', 'bot.js', 'bertahan.js', 'misi.js', 'public/babak.js', 'peta.js', 'public/data.js', 'public/khas.js', 'public/sakti.js']) h.update(readFileSync(di('./' + f))); return h.digest('hex').slice(0, 12); })();
// Versi lama yang hitungannya masih sama persis. Kosong sejak 1.3.0 karena aturan mainnya berubah.
const SETARA = []; export const cocok = s => s === SIDIK || SETARA.includes(s);
const jalur = id => join(DIR, id + '.rrz'), buka = id => JSON.parse(gunzipSync(readFileSync(jalur(id)), { maxOutputLength: 2e8 }));
export function tulis(id, rek) { return new Promise((ok, gagal) => { if (!POLA.test(id)) return gagal(Error('nama simpanan salah')); const s = JSON.stringify(rek); gzip(s, (e, b) => { if (e) return gagal(e); try { mkdirSync(DIR, { recursive: true }); writeFileSync(jalur(id) + '.tmp', b); renameSync(jalur(id) + '.tmp', jalur(id)); pangkas(id.split('-')[0]); ok(id); } catch (q) { gagal(q); } }); }); }
export function baca(id) { if (!POLA.test(id)) return null; try { const r = buka(id); return r && r.pemain && r.cmd ? r : null; } catch { return null; } }
export function hapus(id) { if (!POLA.test(id)) return false; try { unlinkSync(jalur(id)); return true; } catch { return false; } }
const semua = () => { try { return readdirSync(DIR).filter(f => f.endsWith('.rrz')).map(f => f.slice(0, -4)).filter(f => POLA.test(f)); } catch { return []; } };
const pangkas = j => { const l = semua().filter(f => f.startsWith(j + '-') && f !== 'save-auto').map(f => [f, statSync(jalur(f)).mtimeMs]).sort((a, b) => b[1] - a[1]); for (const [f] of l.slice(MAKS[j])) hapus(f); };
export function daftar() {
  const l = []; for (const id of semua()) try { const m = statSync(jalur(id)).mtimeMs; let q = ingat.get(id); if (q?.m !== m) { const r = buka(id); q = { m, d: { id, jenis: id.split('-')[0], auto: id === 'save-auto', peta: r.namaPeta || '', mode: r.mode || '', tik: r.tik, m: Math.round(m), pemain: r.pemain.filter(p => !p.gelombang).map(p => [p.nama, p.negara, p.warna, p.tim, p.bot ? 1 : 0]), menang: r.menang ?? null, gel: r.gel || 0, sidik: r.sidik } }; ingat.set(id, q); } l.push({ ...q.d, cocok: cocok(q.d.sidik) }); } catch {} return l.sort((a, b) => b.m - a.m);
}
// Rekor mode Bertahan: gelombang tertinggi per peta dan tingkat.
export function rekor(kunci, n) { const f = join(DIR, 'rekor.json'); let r = {}; try { r = JSON.parse(readFileSync(f, 'utf8')); } catch {} const lama = r[kunci] || 0; if (n > lama) { r[kunci] = n; try { mkdirSync(DIR, { recursive: true }); writeFileSync(f, JSON.stringify(r)); } catch {} } return { lama, baru: n > lama }; }
export const bacaRekor = () => { try { return JSON.parse(readFileSync(join(DIR, 'rekor.json'), 'utf8')); } catch { return {}; } };
