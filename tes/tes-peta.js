// Semua peta: tiap markas harus bisa saling dicapai lewat darat, dan peta laut punya satu laut yang bisa didekati semua pemain.
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { buatPeta, TEMA, UKURAN } from '../peta.js'; import { Sim } from '../sim.js'; const T0 = process.argv[2]; if (!T0) { const k = await Promise.all(Object.keys(TEMA).map(t => new Promise(ok => spawn(process.execPath, [fileURLToPath(import.meta.url), t], { stdio: 'inherit' }).on('close', ok)))); process.exit(k.some(v => v) ? 1 : 0); }
let jml = 0, gagal = 0, sempit = 0;
for (const laut of [true, false]) for (const tema of [T0]) for (const ukuran of Object.keys(UKURAN)) for (const pemain of [2, 4, 8]) for (let benih = 1; benih <= 6; benih++) {
  const p = buatPeta({ tema, ukuran, benih: benih * 977, pemain, laut }); jml++; let why = p.sampai ? '' : 'markas terputus';
  for (const [x, z] of p.mulai) { let ok = true; for (let j = -2; j < 2; j++) for (let i = -2; i < 2; i++) if (p.jenis[(z + j) * p.n + x + i] > 1) ok = false; if (!ok) why += ' tempat markas tidak rata'; }
  if (laut) { const s = new Sim(p, Array.from({ length: pemain }, (_, i) => ({ nama: '', negara: 'id', tim: i })), {}); for (const q of s.p) { const m = [...s.e.values()].find(e => e.t === 'mcv' && e.o === q.no); if (!s.bukaMarkas(m)) { why += ' markas gagal dibuka'; continue; } let d = 1e9; for (let z = 2; z < p.n - 5; z++) for (let x = 2; x < p.n - 6; x++) if (s.bisaPasang(q.no, 'galangan', x, z)) d = Math.min(d, Math.hypot(x + 2 - m.x, z + 1.5 - m.z)); if (d > 1e8) sempit++; } }
  if (why) { gagal++; console.log(laut, tema, ukuran, pemain, benih, why); }
}
console.log(`${T0}: ${jml} peta, ${gagal} gagal, ${sempit} markas belum bisa membuat galangan langsung dari markas saja`); process.exit(gagal ? 1 : 0);
