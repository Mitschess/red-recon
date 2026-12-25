# Suara pengumuman dan jawaban unit: direkam dari suara Windows, diberi efek radio, lalu digabung jadi satu berkas.
# Pakai: python aplikasi/suara/ucapan.py   hasil: public/ucapan.mp3 dan public/ucapan.js
import json, os, subprocess, tempfile, shutil, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
from scipy.io import wavfile
D = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(D, '..', '..', 'public'); SR = 32000; J = json.load(open(os.path.join(D, 'ucapan.json'), encoding='utf8')); rng = np.random.default_rng(3); K = tempfile.mkdtemp()
GAYA = {'inf': ('David', '+8%', '+0%'), 'tek': ('Mark', '+4%', '+6%'), 'sf': ('Mark', '-6%', '-12%'), 'tank': ('David', '+6%', '-12%'), 'art': ('Mark', '+2%', '-4%'), 'truk': ('David', '-2%', '+10%'), 'udara': ('Mark', '+14%', '+2%'), 'drone': ('Zira', '+10%', '-4%'), 'kapal': ('David', '-4%', '-18%'), 'selam': ('Mark', '-10%', '-16%'), 'mcv': ('David', '+0%', '-6%')}
b = [f'umum-{k}|Zira|+4%|-8%|{t}' for k, t in J['umum'].items()]
for g, (v, r, p) in GAYA.items(): b += [f'{g}-{j}{i}|{v}|{r}|{p}|{t}' for j in J[g] for i, t in enumerate(J[g][j])]
f = os.path.join(K, 'daftar.txt'); open(f, 'w', encoding='utf8').write('\n'.join(b)); subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', os.path.join(D, 'ucapan.ps1'), '-Daftar', f, '-Ke', K], check=True)
sos = lambda j, w, o=3: butter(o, np.array(w) / (SR / 2), j, output='sos'); ir = rng.normal(0, 1, int(.5 * SR)) * np.exp(-np.arange(int(.5 * SR)) / SR * 13); ir = sosfilt(sos('band', [400, 5000]), ir); ir /= np.sqrt((ir ** 2).sum())
def olah(n):
    sr, x = wavfile.read(os.path.join(K, n + '.wav')); x = x.astype(float) / 32768; x = x[:, 0] if x.ndim > 1 else x; x = resample_poly(x, SR, sr) if sr != SR else x; a = np.where(np.abs(x) > .012)[0]; x = x[max(0, a[0] - 320):a[-1] + 1600]; x = x / np.abs(x).max()
    if n.startswith('umum'):  # pengumuman: jernih, sedikit digital, gema ruang komando
        x = sosfilt(sos('high', 170), x); x = np.tanh(x * 2.1) / np.tanh(2.1); d = int(.011 * SR); y = x.copy(); y[d:] += x[:-d] * .32; y = y + .35 * sosfilt(sos('band', [2200, 5200]), y); y = np.concatenate([y, np.zeros(int(.3 * SR))]); y = y + fftconvolve(y, ir)[:len(y)] * .2; t = np.arange(int(.05 * SR)) / SR; bip = np.sin(2 * np.pi * 1150 * t) * np.minimum(1, (.05 - t) * 60) * np.minimum(1, t * 400) * .16; y = np.concatenate([bip, np.zeros(int(.03 * SR)), y / np.abs(y).max()])
    else:  # jawaban unit: radio tempur dengan klik di awal dan akhir
        lo, hi = (260, 5200) if n.startswith(('inf', 'tek')) else (380, 3300); x = sosfilt(sos('band', [lo, hi]), x); x = np.tanh(x / np.abs(x).max() * 3.2) / np.tanh(3.2); n0 = int(.045 * SR); n1 = int(.1 * SR); r = sosfilt(sos('band', [500, 3600]), rng.normal(0, 1, n0 + len(x) + n1)); r /= np.abs(r).max(); e = np.full(len(r), .035); e[:n0] = .22 * np.linspace(1, .4, n0); e[-n1:] = .26 * np.exp(-np.linspace(0, 5, n1)); y = r * e; y[n0:n0 + len(x)] += x * .92
    r = np.sqrt(np.mean(y[np.abs(y) > .02] ** 2)); return np.clip(y * min(1 / np.abs(y).max(), .23 / r) * .95, -1, 1)
semua, peta, t = [np.zeros(int(.1 * SR))], {}, .1
for q in b: n = q.split('|')[0]; y = olah(n); peta[n] = [round(t, 3), round(len(y) / SR, 3)]; g = np.zeros(int(.12 * SR)); semua += [y, g]; t += (len(y) + len(g)) / SR
w = os.path.join(K, 'semua.wav'); wavfile.write(w, SR, (np.concatenate(semua) * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-b:a', '96k', '-map_metadata', '-1', os.path.join(P, 'ucapan.mp3')], check=True)
open(os.path.join(P, 'ucapan.js'), 'w', encoding='utf8', newline='\n').write('// Dibuat oleh aplikasi/suara/ucapan.py: letak tiap kalimat di ucapan.mp3, [mulai, lama] dalam detik.\nexport const UCAPAN = ' + json.dumps(peta) + ';\n'); shutil.rmtree(K); print(len(peta), 'kalimat,', round(t), 'detik,', os.path.getsize(os.path.join(P, 'ucapan.mp3')) // 1024, 'KB', [k for k, v in peta.items() if v[1] < .3 or v[1] > 5])
