// Galat di layar dicatat ke catatan.txt di komputer ini, dan satu galat tidak boleh menghentikan gambar berikutnya.
const KUNCI = new URLSearchParams(location.hash.slice(1)).get('k') || '', sudah = new Map(); let jumlah = 0;
export function catatGalat(e, di = '') {
  const s = `${di ? di + ': ' : ''}${e?.stack || e}`.slice(0, 1200), k = s.slice(0, 240), n = (sudah.get(k) || 0) + 1; sudah.set(k, n); if (n > 1 || ++jumlah > 40) return;
  console.error(s); if (KUNCI) fetch('/galat', { method: 'POST', headers: { 'x-kunci': KUNCI }, body: s }).catch(() => {});
}
export const aman = (di, f) => { try { return f(); } catch (e) { catatGalat(e, di); } };
addEventListener('error', e => catatGalat(e.error || e.message, 'window')); addEventListener('unhandledrejection', e => catatGalat(e.reason, 'promise'));
