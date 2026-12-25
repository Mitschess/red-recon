// Menggambar ikon Red Recon ke aplikasi/ikon.ico dan public/ikon.png. Pakai: node aplikasi/buat-ikon.mjs
import { spawn } from 'node:child_process'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import WebSocket from 'ws';
// Tank dari depan di dalam bidikan. Ukuran kecil memakai garis lebih tebal dan tanpa rincian.
const tank = r => `<path d="M70 176h30v36H70zM156 176h30v36h-30z" fill="#0c0f10"/><path d="M66 170l14-30h96l14 30v20H66z" fill="#e8ece4"/><path d="M92 140l10-32h52l10 32z" fill="#e8ece4"/>${r ? '<path d="M66 172h124v10H66z" fill="#9aa69f"/><path d="M104 118h48l3 9h-54z" fill="#9aa69f"/>' : ''}<circle cx="128" cy="126" r="${r ? 13 : 17}" fill="#0c0f10"/>`;
const gambar = s => { const r = s >= 48, w = r ? 12 : 20; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="${s}" height="${s}"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#f2503c"/><stop offset="1" stop-color="#a81d14"/></linearGradient></defs><rect x="8" y="8" width="240" height="240" rx="46" fill="url(#g)"/><circle cx="128" cy="128" r="${r ? 94 : 92}" fill="#14181a" stroke="#fff" stroke-width="${w}"/>${tank(r)}<path d="M128 14v44M128 212v32M14 128h34M208 128h34" stroke="#fff" stroke-width="${w}" stroke-linecap="round"/></svg>`; };

const akar = join(dirname(fileURLToPath(import.meta.url)), '..'), UKURAN = [16, 20, 24, 32, 40, 48, 64, 128, 256];
const br = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--remote-debugging-port=9391', '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'recon-ikon-')), '--no-first-run', 'about:blank'], { stdio: 'ignore' });
try {
  let t; for (let i = 0; i < 50 && !t; i++) try { t = (await (await fetch('http://127.0.0.1:9391/json')).json()).find(q => q.type === 'page'); } catch { await new Promise(r => setTimeout(r, 200)); }
  const s = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => s.on('open', r)); let k = 0; const P = new Map(); s.on('message', d => { const m = JSON.parse(d); P.get(m.id)?.(m.result); });
  const send = (method, params = {}) => new Promise(r => { P.set(++k, r); s.send(JSON.stringify({ id: k, method, params })); });
  const lukis = async n => JSON.parse((await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async()=>{const i=new Image();i.src='data:image/svg+xml,'+encodeURIComponent(${JSON.stringify(gambar(n))});await i.decode();const c=document.createElement('canvas');c.width=c.height=${n};const x=c.getContext('2d');x.drawImage(i,0,0,${n},${n});return JSON.stringify({p:c.toDataURL('image/png').split(',')[1],d:[...x.getImageData(0,0,${n},${n}).data]})})()` })).result.value);
  const isi = []; for (const n of UKURAN) {
    const { p, d } = await lukis(n); if (n === 64) writeFileSync(join(akar, 'public/ikon.png'), Buffer.from(p, 'base64')); if (n > 64) { isi.push([n, Buffer.from(p, 'base64')]); continue; }
    // Ukuran kecil disimpan sebagai BMP 32 bit, karena sebagian program lama tidak membaca PNG di dalam .ico.
    const h = Buffer.alloc(40), b = Buffer.alloc(n * n * 4), topeng = Buffer.alloc(Math.ceil(n / 32) * 4 * n); h.writeUInt32LE(40, 0); h.writeInt32LE(n, 4); h.writeInt32LE(n * 2, 8); h.writeUInt16LE(1, 12); h.writeUInt16LE(32, 14); h.writeUInt32LE(b.length, 20);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (y * n + x) * 4, o = ((n - 1 - y) * n + x) * 4; b[o] = d[a + 2]; b[o + 1] = d[a + 1]; b[o + 2] = d[a]; b[o + 3] = d[a + 3]; } isi.push([n, Buffer.concat([h, b, topeng])]);
  }
  const kepala = Buffer.alloc(6 + 16 * isi.length); kepala.writeUInt16LE(1, 2); kepala.writeUInt16LE(isi.length, 4); let o = kepala.length;
  isi.forEach(([n, b], i) => { const a = 6 + i * 16; kepala[a] = kepala[a + 1] = n % 256; kepala.writeUInt16LE(1, a + 4); kepala.writeUInt16LE(32, a + 6); kepala.writeUInt32LE(b.length, a + 8); kepala.writeUInt32LE(o, a + 12); o += b.length; });
  writeFileSync(join(akar, 'aplikasi/ikon.ico'), Buffer.concat([kepala, ...isi.map(q => q[1])]));
  await send('Browser.close');
} finally { br.kill(); }
