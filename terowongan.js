// Membuka alamat publik lewat Cloudflare Quick Tunnel (gratis, tanpa akun). Dipakai online.js dan app.js.
import { spawn, spawnSync } from 'node:child_process';
import { setPriority, constants } from 'node:os';
import { existsSync } from 'node:fs';
import dns from 'node:dns/promises';
import tls from 'node:tls';
export const cariCloudflared = () => [process.env.CLOUDFLARED, 'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe', 'C:\\Program Files\\cloudflared\\cloudflared.exe'].filter(Boolean).find(existsSync) || (spawnSync('cloudflared', ['--version'], { windowsHide: true }).error ? null : 'cloudflared');

// Alamat baru perlu sekitar 10 detik sampai bisa dibuka. Kalau DNS biasa ditanya terlalu cepat, jawaban "tidak ada" tersimpan
// 60 detik dan teman ikut gagal. Karena itu yang ditanya hanya server DNS resmi pemiliknya, dan situsnya dicoba langsung ke alamat IP Cloudflare.
const jeda = ms => new Promise(ok => setTimeout(ok, ms));
const cobaBuka = (ip, host) => new Promise(ok => {
  const s = tls.connect({ host: ip, port: 443, servername: host, timeout: 2500 }, () => s.write(`GET /style.css HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`)), habis = v => { s.destroy(); ok(v); };
  s.once('data', d => habis(/^HTTP\/1\.1 200/.test(String(d)))); s.on('error', () => habis(false)); s.on('timeout', () => habis(false));
});
async function tungguTerbuka(host, batas = 25000) {
  const akhir = Date.now() + batas; let ada = false, lancar = 0, n = 0;
  try {
    const ip = await dns.resolve4('trycloudflare.com'), ns = (await dns.resolveNs('trycloudflare.com')).slice(0, 2), r = new dns.Resolver({ timeout: 1500, tries: 1 }); r.setServers((await Promise.all(ns.map(h => dns.resolve4(h)))).map(a => a[0]));
    while (Date.now() < akhir && !(ada && lancar >= 2)) { if (!ada) ada = await r.resolve4(host).then(a => a.length > 0, () => false); if (await cobaBuka(ip[n++ % ip.length], host)) lancar++; await jeda(300); }
  } catch { await jeda(12000); }                     // DNS dibatasi jaringan ini: beri waktu secukupnya saja
}
// siap: janji berisi alamat https. putus(log): dipanggil kalau jalur berhenti setelah sempat jalan.
export function bukaJalur(exe, port, { putus = () => {}, batas = 40000 } = {}) {
  const cf = spawn(exe, ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${port}`], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }); try { if (cf.pid) setPriority(cf.pid, constants.priority.PRIORITY_ABOVE_NORMAL); } catch {}
  let url = '', log = '', terdaftar = false, jadi = false, sengaja = false; const ekor = () => log.split('\n').slice(-8).join('\n');
  const tutup = () => { sengaja = true; cf.kill(); };
  const siap = new Promise((ok, gagal) => {
    const jam = setTimeout(() => { tutup(); gagal(Error(`Terlalu lama (alamat ${url ? 'ada' : 'belum ada'}). Pesan terakhir:\n${ekor()}`)); }, batas);
    const baca = d => {
      const isi = log + d; log = isi.slice(-6000);      // dicari dulu, baru dipotong: di komputer sibuk seluruh catatan bisa datang sekaligus
      url ||= isi.match(/https:\/\/[a-z0-9]+(?:-[a-z0-9]+)+\.trycloudflare\.com/)?.[0] || ''; terdaftar ||= /Registered tunnel connection/i.test(isi);
      if (!jadi && url && terdaftar) { jadi = true; clearTimeout(jam); tungguTerbuka(new URL(url).hostname).then(() => ok(url)); }
    };
    cf.stdout.on('data', baca); cf.stderr.on('data', baca);
    cf.on('error', e => { clearTimeout(jam); gagal(e); });
    cf.on('exit', c => { clearTimeout(jam); if (sengaja) return; gagal(Error(`Berhenti (kode ${c}). Pesan terakhir:\n${ekor()}`)); if (jadi) putus(ekor()); });
  });
  return { siap, tutup };
}
