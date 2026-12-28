// Merakit "Red Recon.exe": satu berkas berisi game, Node.js, cloudflared, dan jendelanya. Jalankan lagi setiap kali game diubah.
// Pakai: node aplikasi/buat-exe.mjs [berkas-hasil.exe]
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync, existsSync, statSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { join, dirname, resolve } from 'node:path'; import { tmpdir } from 'node:os';
import { cariCloudflared } from '../terowongan.js';
const sini = dirname(fileURLToPath(import.meta.url)), G = join(sini, '..'), kerja = join(tmpdir(), 'red-recon-rakit'), P = join(kerja, 'paket'), hasil = resolve(process.argv[2] || join(G, 'Red Recon.exe'));
const henti = m => { console.error('\n' + m); process.exit(1); };
const cf = cariCloudflared(), csc = join(process.env.WINDIR, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'); if (!cf || !existsSync(cf)) henti('cloudflared belum terpasang. Pasang dengan: winget install --id Cloudflare.cloudflared'); if (!existsSync(csc)) henti('csc.exe bawaan Windows tidak ditemukan.');
// Komponen jendela (WebView2 SDK) disimpan di aplikasi/webview2.
const wv = join(sini, 'webview2'); for (const f of ['Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll', 'WebView2Loader.dll']) if (!existsSync(join(wv, f))) henti(`Berkas ${f} tidak ada di aplikasi/webview2.`);

console.log('Mengumpulkan isi...'); rmSync(kerja, { recursive: true, force: true }); mkdirSync(join(P, 'jendela'), { recursive: true });
for (const f of ['server.js', 'room.js', 'sim.js', 'sistem.js', 'istimewa.js', 'bantuan.js', 'jagoan.js', 'bertahan.js', 'misi.js', 'simpanan.js', 'bot.js', 'peta.js', 'kode.js', 'lan.js', 'terowongan.js', 'package.json']) copyFileSync(join(G, f), join(P, f));
cpSync(join(G, 'public'), join(P, 'public'), { recursive: true, preserveTimestamps: true });
const NM = ['ws', 'three/package.json', 'three/LICENSE', 'three/build/three.module.js', 'three/build/three.core.js'];
for (const f of NM) cpSync(join(G, 'node_modules', f), join(P, 'node_modules', f), { recursive: true, preserveTimestamps: true });
copyFileSync(process.execPath, join(P, 'node.exe')); copyFileSync(cf, join(P, 'cloudflared.exe')); cpSync(wv, join(P, 'jendela'), { recursive: true }); copyFileSync(join(sini, 'LISENSI.txt'), join(P, 'LISENSI.txt'));

const h = createHash('sha256'), telusur = d => readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).forEach(e => { const f = join(d, e.name); if (e.isDirectory()) telusur(f); else { h.update(f.slice(P.length)); h.update(readFileSync(f)); } }); telusur(P);
const versi = h.digest('hex').slice(0, 12); writeFileSync(join(kerja, 'versi.txt'), versi);
console.log('Memadatkan (sekitar 10 detik)...'); const zip = join(kerja, 'paket.zip'), q = s => `'${s.replace(/'/g, "''")}'`;
execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::CreateFromDirectory(${q(P)}, ${q(zip)}, 'Optimal', $false)`], { stdio: 'inherit' });
console.log('Merakit...'); const sementara = join(kerja, 'hasil.exe');
try { execFileSync(csc, ['/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/out:' + sementara, '/win32icon:' + join(sini, 'ikon.ico'), '/win32manifest:' + join(sini, 'aplikasi.manifest'), `/resource:${zip},paket`, `/resource:${join(kerja, 'versi.txt')},versi`, `/resource:${join(sini, 'ikon.ico')},ikon`, ...['System.IO.Compression.dll', 'System.Windows.Forms.dll', 'System.Drawing.dll', join(wv, 'Microsoft.Web.WebView2.Core.dll'), join(wv, 'Microsoft.Web.WebView2.WinForms.dll')].map(r => '/reference:' + r), join(sini, 'Peluncur.cs')], { encoding: 'utf8' }); } catch (e) { henti('Perakitan gagal:\n' + (e.stdout || e.message)); }
try { copyFileSync(sementara, hasil); } catch (e) { henti(`Tidak bisa menulis ${hasil}. Tutup dulu gamenya kalau masih terbuka.\n${e.message}`); }
rmSync(kerja, { recursive: true, force: true }); console.log(`\nJadi: ${hasil}\nUkuran ${(statSync(hasil).size / 1048576).toFixed(1)} MB (seperti yang ditulis Windows), versi ${versi}`);
