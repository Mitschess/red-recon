# Soundtrack Red Recon. Semua lagu ditulis dan dibunyikan dengan kode ini, tanpa rekaman pihak lain.
# Pakai: python aplikasi/suara/musik.py [nama]   hasil: public/musik-<nama>.mp3   (perlu numpy, scipy, ffmpeg)
import sys, os, subprocess, tempfile, numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR = 44100; AKAR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); hz = lambda n: 440 * 2 ** ((n - 69) / 12); T = lambda s: np.arange(int(s * SR)) / SR
def saring(x, jenis, f, o=2): return sosfilt(butter(o, np.array(f) / (SR / 2), jenis, output='sos'), x, axis=0)
def lp(x, f, o=2): return saring(x, 'low', f, o)
def hp(x, f, o=2): return saring(x, 'high', f, o)
def bp(x, a, b, o=2): return saring(x, 'band', [a, b], o)
def env(n, a, r, k=0):  # serang, lepas, luruh
    e = np.ones(n); a = min(n, max(1, int(a * SR))); r = min(n, max(1, int(r * SR))); e[:a] *= np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r); return e * np.exp(-np.arange(n) / SR * k) if k else e
def gergaji(f, d, fase=0., getar=0.):
    t = T(d); p = f * t + fase + (getar * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t * 2) if getar else 0); q = p % 1; dt = f / SR; y = 2 * q - 1
    a = q < dt; b = q > 1 - dt; u = q[a] / dt; y[a] -= u + u - u * u - 1; u = (q[b] - 1) / dt; y[b] -= u * u + u + u + 1; return y
def tumpuk(f, d, n=7, sebar=.012, rng=None, getar=0.):  # gergaji berlapis, kiri dan kanan
    L = np.zeros(int(d * SR)); R = L.copy()
    for i in range(n): k = (i - (n - 1) / 2) / max(1, (n - 1) / 2); g = gergaji(f * (1 + k * sebar), d, rng.random(), getar); L += g * (.5 - .4 * k); R += g * (.5 + .4 * k)
    return np.stack([L, R], 1) / n ** .6
def dawai(f, d, redam, rng, cerah=.5):  # senar petik, dipakai gitar dan bas
    n = int(d * SR); P = SR / f - .5; N = int(P); w = P - N; x = np.zeros(n); b = rng.uniform(-1, 1, N + 2); b = lfilter([cerah], [1, cerah - 1], b); m = min(n, len(b)); x[:m] = b[:m]
    g = redam ** (1 / f); a = np.zeros(N + 3); a[0] = 1; a[N] -= g * .5 * (1 - w); a[N + 1] -= g * .5; a[N + 2] -= g * .5 * w; return lfilter([1], a, x)
class Lagu:
    def __init__(s, bpm, birama, benih, ekor=4):
        s.L = 60 / bpm / 4; s.rng = np.random.default_rng(benih); s.n = int((birama * 16 * s.L + ekor) * SR); s.bus = {}; s.simpan = {}
    def b(s, k): return s.bus.setdefault(k, np.zeros((s.n, 2)))
    def taruh(s, bus, langkah, x, g=1., pan=0.):
        i = int(langkah * s.L * SR); B = s.b(bus); x = x if x.ndim == 2 else np.stack([x * (1 - max(0, pan)), x * (1 + min(0, pan))], 1); m = min(len(x), s.n - i)
        if m > 0 and i >= 0: B[i:i + m] += x[:m] * g
    def ingat(s, k, f):
        if k not in s.simpan: s.simpan[k] = f()
        return s.simpan[k]
    # ---- alat musik ----
    def gitar(s, t, nada, p, redup):  # kunci tenaga, direkam dua kali untuk kiri dan kanan
        d = p * s.L * (.92 if redup else 1.02)
        for sisi in (0, 1):
            v = int(s.rng.integers(3))
            def buat():
                y = 0
                for iv, g in ((0, 1), (7, .8), (12, .55)): f = hz(nada + iv) * (1 + s.rng.normal(0, .0009)); y = y + dawai(f, d, .006 ** (1 if redup else .06), s.rng, .32 if redup else .6) * g
                return y * env(len(y), .001, .012, 9 if redup else .5)
            y = s.ingat(('g', sisi, v, nada, round(p, 2), redup), buat); z = np.zeros((len(y), 2)); z[:, sisi] = y; s.taruh('gitar', t + s.rng.normal(0, .02), z, .95 if redup else .8)
    def bas(s, t, nada, p, g=1.):
        def buat(): d = p * s.L * .96; f = hz(nada); y = np.tanh(gergaji(f, d) * 1.6 + np.sin(2 * np.pi * f * T(d)) * 1.2); y = lp(y, 900); return y * env(len(y), .004, .03, 1.2)
        s.taruh('bas', t, s.ingat(('b', nada, p), buat), g)
    def bantal(s, t, nada, p, g=1., terang=1300):  # senar gesek
        def buat(): d = p * s.L + .5; y = lp(tumpuk(hz(nada), d, 7, .009, s.rng, .05), terang); return y * env(len(y), min(.9, d * .3), .6)[:, None]
        s.taruh('senar', t, s.ingat(('p', nada, p, terang), buat), g)
    def gesek(s, t, nada, p, g=1.):  # senar pendek
        def buat(): d = p * s.L; y = lp(tumpuk(hz(nada), d, 5, .007, s.rng), 3800); return y * env(len(y), .012, .05, 5)[:, None]
        s.taruh('senar', t, s.ingat(('s', nada, p), buat), g)
    def paduan(s, t, nada, p, g=1.):  # paduan suara "a"
        def buat():
            d = p * s.L + .6; y = tumpuk(hz(nada), d, 6, .008, s.rng, .1); y = y + s.rng.normal(0, .05, y.shape); z = bp(y, 600, 860) * 1.3 + bp(y, 1000, 1280) * .8 + bp(y, 2400, 2950) * .3 + lp(y, 420) * .4; return z * env(len(z), .16, .6)[:, None]
        s.taruh('paduan', t, s.ingat(('c', nada, p), buat), g)
    def tiup(s, t, nada, p, g=1.):  # trompet dan trombon, makin keras makin terang
        def buat():
            d = p * s.L; y = tumpuk(hz(nada), d + .1, 4, .005, s.rng, .03); n = len(y); a = np.clip(np.arange(n) / SR / .07, 0, 1) * np.exp(-np.arange(n) / SR * .9); z = lp(y, 700) * (1 - a)[:, None] + lp(y, 3000) * a[:, None]; return np.tanh(z * 1.5) * env(n, .03, .12)[:, None]
        s.taruh('tiup', t, s.ingat(('t', nada, p), buat), g)
    def utama(s, t, nada, p, g=1.):  # melodi synth
        def buat(): d = p * s.L; y = lp(tumpuk(hz(nada), d, 5, .011, s.rng, .06) + tumpuk(hz(nada + 12), d, 3, .008, s.rng) * .35, 5200); return np.tanh(y * 1.4) * env(len(y), .012, .06, .8)[:, None]
        s.taruh('utama', t, s.ingat(('u', nada, p), buat), g)
    def petik(s, t, nada, p, g=1., pan=0., f0=2600):
        def buat(): d = p * s.L + .12; y = gergaji(hz(nada), d) + np.sign(np.sin(2 * np.pi * hz(nada) * 1.003 * T(d))) * .6; n = len(y); a = np.exp(-np.arange(n) / SR * 14); return (lp(y, 500) * (1 - a) + lp(y, f0) * a) * env(n, .003, .1, 6)
        s.taruh('petik', t, s.ingat(('k', nada, p, f0), buat), g, pan)
    # ---- perkusi ----
    def tendang(s, t, g=1.): s.taruh('drum', t, s.ingat('kick', lambda: np.tanh((np.sin(2 * np.pi * (48 * T(.32) + 95 * (1 - np.exp(-T(.32) * 42)) / 42)) * np.exp(-T(.32) * 9) * 1.5 + hp(s.rng.normal(0, 1, int(.32 * SR)), 2500) * np.exp(-T(.32) * 260) * .5) * 1.5)), g)
    def senar_drum(s, t, g=1.): s.taruh('snare', t, s.ingat('snare', lambda: np.tanh((np.sin(2 * np.pi * (188 * T(.3) + 3 * (1 - np.exp(-T(.3) * 60)))) * np.exp(-T(.3) * 22) + bp(s.rng.normal(0, 1, int(.3 * SR)), 900, 9000) * np.exp(-T(.3) * 15) * .95) * 1.7)), g)
    def desis(s, t, g=1., buka=False): s.taruh('simbal', t, s.ingat(('hat', buka), lambda: hp(s.rng.normal(0, 1, int((.32 if buka else .06) * SR)), 7500, 4) * np.exp(-T(.32 if buka else .06) * (11 if buka else 75))), g, .25)
    def simbal(s, t, g=1.): s.taruh('simbal', t, s.ingat('crash', lambda: hp(s.rng.normal(0, 1, (int(2.4 * SR), 2)), 3800, 3) * np.exp(-T(2.4) * 2.1)[:, None]), g * .8)
    def tom(s, t, f=90, g=1., pan=0.): s.taruh('snare', t, s.ingat(('tom', f), lambda: np.tanh(np.sin(2 * np.pi * (f * T(.5) + f * .6 * (1 - np.exp(-T(.5) * 20)) / 20)) * np.exp(-T(.5) * 8) * 1.7 + bp(s.rng.normal(0, 1, int(.5 * SR)), 200, 1800) * np.exp(-T(.5) * 40) * .5)), g, pan)
    def taiko(s, t, g=1.): s.taruh('taiko', t, s.ingat('taiko', lambda: np.tanh((np.sin(2 * np.pi * (52 * T(1.3) + 40 * (1 - np.exp(-T(1.3) * 26)) / 26)) * np.exp(-T(1.3) * 4.2) * 1.4 + bp(s.rng.normal(0, 1, int(1.3 * SR)), 120, 900) * np.exp(-T(1.3) * 26) * 1.1) * 1.4)), g)
    def logam(s, t, g=1., f=420, pan=0.): s.taruh('logam', t, s.ingat(('logam', f), lambda: sum(np.sin(2 * np.pi * f * r * T(.7) + s.rng.random() * 6) * np.exp(-T(.7) * (6 + i * 3)) / (i + 1) ** .5 for i, r in enumerate((1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.43))) * .4 + bp(s.rng.normal(0, 1, int(.7 * SR)), 1500, 7000) * np.exp(-T(.7) * 60)), g, pan)
    def naik(s, t, p, g=1.):  # desis yang naik menuju bagian baru
        n = int(p * s.L * SR); x = s.rng.normal(0, 1, (n, 2)); k = np.linspace(0, 1, n)[:, None]; y = bp(x, 400, 1500) * (1 - k) + bp(x, 2500, 9000) * k; s.taruh('simbal', t, y * k ** 2.2, g * .5)
    def drum(s, awal, gaya, isi=False):  # satu birama
        p = {'metal': ('x..x..x.x.x..x..', '....x.......x...', 'x.x.x.x.x.x.x.x.'), 'ganda': ('x.xxx.xxx.xxx.xx', '....x.......x...', 'x...x...x...x...'), 'paruh': ('x.....x...x.....', '........x.......', 'x...x...x...x...'), 'mesin': ('x...x...x...x...', '....x.......x..x', '..x...x...x...x.'), 'pecah': ('x.....x...x.....', '....x..x.x..x...', 'x.xxx.x.x.xxx.x.'), 'laut': ('x.....x.x.......', '......x.....x...', 'x..x..x..x..x.x.')}.get(gaya)
        if gaya == 'baris':  # drum barisan
            for i, g in enumerate((.9, 0, .3, .3, .7, 0, .3, 0, .9, 0, .3, .3, .7, .3, .5, .5)): g and s.senar_drum(awal + i, g * .55)
            s.taiko(awal, .8); s.taiko(awal + 8, .55); s.taiko(awal + 14, .4); return
        if gaya == 'taiko':
            for i, g in ((0, 1), (3, .5), (6, .7), (8, .9), (11, .5), (12, .6), (14, .7)): s.taiko(awal + i, g)
            return
        if not p: return
        batas = 12 if isi else 16
        for i in range(batas): p[0][i] == 'x' and s.tendang(awal + i, 1 if i % 4 == 0 else .85); p[1][i] == 'x' and s.senar_drum(awal + i, 1 if i % 4 == 0 else .45); p[2][i] == 'x' and s.desis(awal + i, .55 if i % 4 == 0 else .35, gaya != 'pecah' and i % 8 == 6)
        if isi:
            for i, f in enumerate((150, 150, 110, 80)): s.tom(awal + 12 + i, f, .95, (-.4, -.1, .2, .5)[i]); s.senar_drum(awal + 12 + i, .4)
    # ---- campur dan simpan ----
    def ruang(s, x, lama, g, rng):
        n = int(lama * SR); ir = rng.normal(0, 1, (n, 2)) * np.exp(-np.arange(n) / SR * 6.2 / lama)[:, None]; ir = lp(hp(ir, 220), 5500); ir /= np.sqrt((ir ** 2).sum(0)); return np.stack([fftconvolve(x[:, i], ir[:, i])[:len(x)] for i in (0, 1)], 1) * g
    def selesai(s, nama, imbang, ruang=.24, lama=2.2):
        B = s.bus
        if 'gitar' in B: x = hp(B['gitar'], 85); x /= np.percentile(np.abs(x), 99.5) + 1e-9; x = np.tanh((x + .06) * 7) ; x = lp(hp(x, 95), 4700, 4); x = x + bp(x, 1500, 3000) * .45 - bp(x, 330, 520) * .35; B['gitar'] = x * .5
        dasar = {'gitar': .30, 'bas': .34, 'senar': .3, 'paduan': .34, 'tiup': .3, 'utama': .22, 'petik': .17, 'drum': .56, 'snare': .42, 'simbal': .13, 'taiko': .6, 'logam': .2}; kirim = {'gitar': .12, 'senar': .8, 'paduan': 1, 'tiup': .7, 'utama': .6, 'petik': .6, 'snare': .35, 'taiko': .5, 'logam': .7, 'simbal': .2}; mix = np.zeros((s.n, 2)); aux = mix.copy()
        pompa = np.ones(s.n)
        if 'drum' in B: e = lfilter([1 - np.exp(-1 / (SR * .05))], [1, -np.exp(-1 / (SR * .05))], np.abs(B['drum']).sum(1)); pompa = 1 - .34 * np.clip(e / (np.percentile(e, 99) + 1e-9), 0, 1)
        for k, x in B.items():
            if k != 'gitar':
                p = np.percentile(np.abs(x[np.abs(x).sum(1) > 1e-4]), 99) if np.abs(x).max() > 1e-4 else 1; x = x / (p + 1e-9)
            else: x = x * 2
            x = x * dasar[k] * imbang.get(k, 1); x = x * pompa[:, None] if k in ('bas', 'gitar', 'senar', 'petik') else x; mix += x; aux += x * kirim.get(k, 0)
        mix += s.ruang(aux, lama, ruang, s.rng); mix = hp(mix, 32); mix = np.tanh(mix / (np.percentile(np.abs(mix), 99.7) + 1e-9) * .95); m = int(3.2 * SR); mix[-m:] *= np.linspace(1, 0, m)[:, None] ** 1.5
        f = os.path.join(tempfile.gettempdir(), f'rr-{nama}.wav'); wavfile.write(f, SR, (mix / np.abs(mix).max() * .95 * 32767).astype(np.int16)); o = os.path.join(AKAR, 'public', f'musik-{nama}.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-af', 'treble=g=4:f=3800,loudnorm=I=-15:TP=-1.2:LRA=9', '-ar', '44100', '-b:a', '160k', '-map_metadata', '-1', o], check=True); os.remove(f); print(nama, round(s.n / SR), 'dtk', os.path.getsize(o) // 1024, 'KB', flush=True)
def riff(s, awal, pola, akar, bas=True):  # "0" redup, "0-" panjang, "." diam
    q = pola.split(); i = 0
    while i < len(q):
        t = q[i]
        if t == '.': i += 1; continue
        pj = 1
        while i + pj < len(q) and q[i + pj] == '_': pj += 1
        buka = pj > 1; n = akar + int(t); s.gitar(awal + i, n, pj, not buka); bas and s.bas(awal + i, n - 12 if n - 12 > 24 else n, pj); i += pj
def melodi(f, awal, isi, dasar, g=1.):  # [(langkah, nada, panjang)]
    for t, n, p in isi: f(awal + t, dasar + n, p, g)
MIN, MAY = (0, 3, 7), (0, 4, 7)
def kunci(f, awal, akar, jenis, p, g=1.):
    for iv in jenis: f(awal, akar + iv, p, g)

def horizon():  # tema menu: barisan lambat, paduan suara, lalu gitar
    s = Lagu(84, 48, 11); R = [(38, MIN), (34, MAY), (41, MAY), (36, MAY)]; M = [[(0, 0, 6), (6, 3, 2), (8, 7, 8)], [(0, 8, 4), (4, 7, 4), (8, 3, 8)], [(0, 7, 6), (6, 5, 2), (8, 3, 4), (12, 5, 4)], [(0, 2, 12), (12, -2, 4)]]; M2 = [[(0, 12, 6), (6, 10, 2), (8, 7, 8)], [(0, 8, 4), (4, 10, 4), (8, 12, 8)], [(0, 15, 8), (8, 12, 8)], [(0, 14, 12), (12, 10, 4)]]
    for b in range(48):
        a = b * 16; k, j = R[b // 2 % 4] if b < 16 else R[b % 4]; f = b // 8
        if b < 16:
            if b % 2 == 0: kunci(s.bantal, a, k + 12, j, 32, .9); s.bantal(a, k, 32, 1); (b >= 8) and kunci(s.paduan, a, k + 24, j, 32, .7)
        else: kunci(s.bantal, a, k + 12, j, 16, .8); kunci(s.paduan, a, k + 24, j, 16, .6 if f != 5 else .8)
        if b % 4 == 0 or f in (1, 2): s.taiko(a, 1); s.taiko(a + 11, .5); s.taiko(a + 14, .6)
        if f == 1: melodi(s.tiup, a, M[b // 2 % 4] if b % 2 == 0 else [], 50, .8)
        if f in (2, 3, 4, 5): s.drum(a, 'baris' if f in (2, 4) else 'paruh', b % 8 == 7 and f != 2)
        if f in (2, 4): melodi(s.tiup, a, M[b % 4], 50 if f == 2 else 62, 1); [s.gesek(a + i, k + 24 + j[(i // 2) % 3], 1.6, .55) for i in range(0, 16, 2)]
        if f in (3, 5): riff(s, a, '0 _ _ _ _ _ 0 0 0 _ _ _ 0 0 0 0', k); melodi(s.tiup, a, M2[b % 4], 50, .9); melodi(s.paduan, a, M2[b % 4], 62, .9)
        if b % 8 == 0 and b: s.simbal(a, .9)
        if b % 8 == 6: s.naik(a, 32, .8)
    s.taiko(768, 1.2); s.simbal(768, .8); kunci(s.paduan, 768, 62, (0, 7, 12), 16); s.bantal(768, 38, 16); s.selesai('horizon', {'tiup': 1.15, 'gitar': .8}, .34, 3)
def baja():  # "Steel Column": metal industri, E
    s = Lagu(126, 72, 22); A = ['0 0 . 0 0 . 3 _ 0 0 . 0 5 _ 3 _', '0 0 . 0 0 . 3 _ 0 0 . 0 6 _ 5 _']; C = [0, 3, -4, -2]; M = [[(0, 7, 6), (6, 10, 2), (8, 12, 8)], [(0, 10, 6), (6, 7, 2), (8, 3, 8)], [(0, 8, 4), (4, 7, 4), (8, 3, 4), (12, 5, 4)], [(0, 2, 8), (8, 5, 8)]]
    for b in range(72):
        a = b * 16; f = b // 8; r = 40
        if f == 0: b >= 4 and s.drum(a, 'mesin'); [s.logam(a + i, .8 if i else 1, 420 if i % 8 else 300, .3) for i in (0, 6, 10)]; [s.petik(a + i, 40 + (0, 0, 12, 0, 3, 0, 10, 0)[i // 2 % 8], 1, .7) for i in range(0, 16, 2)]; b >= 4 and riff(s, a, '0 _ _ _ _ _ _ _ _ _ _ _ _ _ _ _', r + (0, 0, 3, 5)[b % 4])
        elif f in (1, 2, 5): riff(s, a, A[b % 2], r); s.drum(a, 'metal', b % 8 == 7); f != 1 and [s.logam(a + i, .5, 640, -.4) for i in (4, 12)]; f == 5 and melodi(s.utama, a, M[b % 4], 64, .9)
        elif f in (3, 6, 8): k = r + C[b % 4]; riff(s, a, '0 _ _ _ 0 0 0 _ _ _ 0 0 0 0 0 0', k); s.drum(a, 'ganda' if f == 8 else 'metal', b % 8 == 7); melodi(s.utama, a, M[b % 4], 64); kunci(s.bantal, a, k + 12, MIN if C[b % 4] == 0 else MAY, 16, .8); f == 8 and melodi(s.tiup, a, M[b % 4], 52, .9)
        elif f == 4: s.drum(a, 'paruh', b % 8 == 7); [s.petik(a + i, 52 + (0, 3, 7, 10, 12, 10, 7, 3)[i // 2], 1, .9, (-.4, .4)[i // 2 % 2]) for i in range(0, 16, 2)]; kunci(s.bantal, a, 52 + C[b % 4], MIN if C[b % 4] == 0 else MAY, 16); s.bas(a, 28 + C[b % 4], 14); b >= 36 and kunci(s.paduan, a, 64 + C[b % 4], (0, 7), 16, .7)
        elif f == 7: s.drum(a, 'taiko'); riff(s, a, A[b % 2], r) if b >= 60 else s.bas(a, 28, 14); b >= 60 and s.drum(a, 'mesin')
        if b % 8 == 0: s.simbal(a, 1)
        if b % 8 == 7: s.naik(a, 16)
    riff(s, 1152, '0 _ _ _ _ _ _ _', 40); s.tendang(1152); s.simbal(1152); s.selesai('baja', {}, .16)
def malam():  # "Night Raid": elektronik gelap, C minor
    s = Lagu(112, 64, 33); C = [(36, MIN), (36, MIN), (32, MAY), (34, MAY)]; P = (0, 7, 12, 15, 12, 7, 19, 15, 0, 7, 12, 14, 12, 7, 17, 14); M = [[(4, 12, 3), (7, 15, 5), (12, 14, 4)], [(4, 12, 3), (7, 10, 5), (12, 7, 4)], [(4, 8, 3), (7, 12, 5), (12, 15, 4)], [(0, 14, 10), (10, 10, 6)]]
    for b in range(64):
        a = b * 16; f = b // 8; k, j = C[b % 4]
        for i in range(16): (f or i % 2 == 0) and s.petik(a + i, k + 24 + (P[i] if j is MIN else (0, 7, 12, 16, 12, 7, 19, 16)[i % 8]), 1, (.95 if i % 4 == 0 else .6) * (1 if f % 4 else .75), .5 * np.sin(i * .8), 1500 + 900 * (f % 4))
        if f: [s.bas(a + i, k + (12 if i in (6, 14) else 0), 1.5) for i in (0, 3, 6, 8, 11, 14)]; s.drum(a, 'mesin' if f in (1, 2, 5, 6) else 'pecah' if f in (3, 7) else 'paruh', b % 8 == 7)
        kunci(s.bantal, a, k + 12, j, 16, .8)
        if f in (2, 3, 6, 7): melodi(s.utama, a, M[b % 4], 60, .9)
        if f in (3, 6, 7): riff(s, a, '0 _ _ 0 _ _ 0 _ 0 _ _ 0 _ _ 0 _', k + 12 if k < 34 else k, False)
        if f in (4, 5): kunci(s.paduan, a, k + 24, j, 16, .8); [s.logam(a + i, .5, 880, .5) for i in (3, 11)]
        if b % 8 == 0: s.simbal(a, .8)
        if b % 8 == 7: s.naik(a, 16)
    kunci(s.bantal, 1024, 48, MIN, 16); s.tendang(1024); s.simbal(1024); s.selesai('malam', {'gitar': .7, 'petik': 1.25}, .28)
def armada():  # "Carrier Group": berat dan lebar seperti laut, D
    s = Lagu(96, 56, 44); C = [(38, MIN), (41, MAY), (34, MAY), (33, MAY)]; M = [[(0, 0, 4), (4, 5, 2), (6, 7, 10)], [(0, 9, 4), (4, 7, 2), (6, 5, 10)], [(0, 3, 4), (4, 5, 2), (6, 8, 10)], [(0, 7, 8), (8, 4, 8)]]
    for b in range(56):
        a = b * 16; f = b // 8; k, j = C[b % 4]; kunci(s.bantal, a, k + 12, j, 16, .9); s.bas(a, k - 12 if k > 36 else k, 15, .8)
        if f == 0: s.taiko(a, .9); s.taiko(a + 6, .5); b >= 4 and melodi(s.paduan, a, M[b % 4], 62, .9)
        if f in (1, 2, 4, 6): [s.gesek(a + i, k + 24 + (j + (12,))[(0, 1, 2, 1, 3, 1, 2, 1)[i // 2]], 1.7, .8 if i % 6 == 0 else .55) for i in range(0, 16, 2)]; s.drum(a, 'laut', b % 8 == 7)
        if f in (1, 4): melodi(s.tiup, a, M[b % 4], 50, 1)
        if f in (2, 5, 6): riff(s, a, '0 _ _ _ _ _ 0 0 0 _ _ _ _ _ 0 0', k if k > 35 else k + 0, False); melodi(s.tiup, a, M[b % 4], 62, .9); f == 6 and melodi(s.paduan, a, M[b % 4], 74, .7)
        if f == 3: s.drum(a, 'baris'); melodi(s.utama, a, [(t, n + 12, p) for t, n, p in M[b % 4]], 50, .7)
        if f == 5: s.drum(a, 'metal', b % 8 == 7)
        if b % 8 == 0: s.simbal(a, .9); s.taiko(a, 1.1)
        if b % 8 == 7: s.naik(a, 16)
    kunci(s.tiup, 896, 50, (0, 7, 12), 12); s.taiko(896, 1.2); s.bantal(896, 38, 14); s.selesai('armada', {'gitar': .75, 'tiup': 1.1}, .32, 2.8)
def beku():  # "Cold Front": cepat dan patah, F# minor
    s = Lagu(160, 88, 55); C = [(42, MIN), (38, MAY), (45, MAY), (40, MAY)]; M = [[(0, 12, 8), (8, 10, 4), (12, 7, 4)], [(0, 8, 12), (12, 7, 4)], [(0, 3, 6), (6, 5, 2), (8, 7, 8)], [(0, 10, 8), (8, 5, 8)]]
    for b in range(88):
        a = b * 16; f = b // 8; k, j = C[b // 2 % 4]
        if f in (0, 5): kunci(s.bantal, a, k + 12, j, 16, 1); [s.petik(a + i, k + 24 + (j + (12,))[i // 3 % 4], 2, .8, (-.5, .5)[i // 3 % 2]) for i in range(0, 15, 3)]; f == 0 and b >= 4 and s.drum(a, 'pecah'); f == 5 and (s.taiko(a), melodi(s.paduan, a, M[b % 4], 66, .8))
        else:
            s.drum(a, 'pecah', b % 8 == 7); [s.bas(a + i, k - 12 if k > 40 else k, p) for i, p in ((0, 5), (6, 2), (10, 5))]; kunci(s.bantal, a, k + 12, j, 16, .6)
            if f in (2, 3, 6, 7, 9, 10): riff(s, a, '0 0 0 _ _ 0 0 0 _ _ 0 0 0 _ _ _', k, False)
            if f in (3, 4, 7, 8, 10): melodi(s.utama, a, M[b % 4], 66, .95)
            if f in (8, 9, 10): [s.gesek(a + i, k + 24 + (j + (12,))[i % 4], .9, .5) for i in range(16)]
        if b % 8 == 0: s.simbal(a, .9)
        if b % 8 == 7: s.naik(a, 16)
    kunci(s.bantal, 1408, 54, MIN, 16); s.tendang(1408); s.simbal(1408); s.selesai('beku', {'gitar': .85}, .22)
def silo():  # "Last Silo": bom waktu, B
    s = Lagu(138, 80, 66); C = [0, 0, 1, -2]; A = '0 . 0 0 . 0 0 . 0 . 0 0 1 _ 0 0'; M = [[(0, 0, 3), (3, 1, 3), (6, 0, 2), (8, 7, 8)], [(0, 6, 3), (3, 7, 3), (6, 6, 2), (8, 3, 8)], [(0, 1, 6), (6, 5, 2), (8, 8, 8)], [(0, 7, 8), (8, 10, 8)]]
    for b in range(80):
        a = b * 16; f = b // 8; k = 35 + C[b % 4]
        [s.logam(a + i, .35 if i % 8 else .6, 1250, .3 if i % 8 else -.3) for i in (0, 4, 8, 12)]
        if f == 0: s.bantal(a, 47, 16, .8); s.bantal(a, 48 if b % 4 == 3 else 54, 16, .6); s.taiko(a, .9); b >= 4 and s.drum(a, 'taiko')
        elif f in (1, 2, 5, 6): riff(s, a, A, 35 if b % 4 < 2 else k); s.drum(a, 'metal' if f != 6 else 'ganda', b % 8 == 7); f in (2, 6) and melodi(s.tiup, a, M[b % 4], 59, .95)
        elif f in (3, 7, 9): riff(s, a, '0 _ _ _ _ _ 0 0 0 _ _ _ _ _ 0 0', k); s.drum(a, 'ganda' if f == 9 else 'metal', b % 8 == 7); melodi(s.paduan, a, M[b % 4], 71, .9); melodi(s.utama, a, M[b % 4], 59, .9)
        elif f == 4: [s.petik(a + i, 47 + (0, 1, 0, 6, 0, 7, 0, 3)[i // 2], 1, .9) for i in range(0, 16, 2)]; s.drum(a, 'paruh', b % 8 == 7); s.bas(a, 35 + C[b % 4], 15); [s.bantal(a, 59 + C[b % 4] + q, 16, .7) for q in (0, 7)]
        elif f == 8: s.drum(a, 'baris'); melodi(s.tiup, a, M[b % 4], 47, .9); s.bantal(a, 47 + C[b % 4], 16)
        if b % 8 == 0: s.simbal(a, .9)
        if b % 8 == 7: s.naik(a, 16)
    riff(s, 1280, '0 _ _ _ _ _ _ _', 35); s.taiko(1280, 1.2); s.simbal(1280); s.selesai('silo', {}, .18)
def menang():
    s = Lagu(96, 5, 77, 3); [(s.tiup(t, 50 + n, p, 1), s.tiup(t, 62 + n, p, .7)) for t, n, p in ((0, 0, 3), (3, 0, 1), (4, 4, 4), (8, 7, 6), (14, 9, 2), (16, 12, 16))]; kunci(s.bantal, 0, 50, MAY, 8); kunci(s.bantal, 8, 55, MAY, 8); kunci(s.paduan, 16, 62, MAY, 32); kunci(s.bantal, 16, 50, MAY, 40); s.bas(16, 38, 32); s.drum(0, 'baris'); s.drum(16, 'baris'); [s.taiko(t, g) for t, g in ((16, 1.2), (32, 1), (38, .5), (40, .8))]; s.simbal(16); s.simbal(32, .7); s.selesai('menang', {'tiup': 1.3}, .4, 3)
def kalah():
    s = Lagu(66, 4, 88, 3); [kunci(s.bantal, t, k, j, 16) for t, k, j in ((0, 50, MIN), (16, 46, MAY), (32, 43, MIN))]; s.bantal(0, 38, 48); melodi(s.paduan, 0, [(0, 12, 8), (8, 10, 8), (16, 8, 8), (24, 7, 8), (32, 3, 8), (40, 2, 8), (48, 0, 14)], 62); [s.taiko(t, g) for t, g in ((0, 1), (16, .8), (32, .8), (48, 1))]; kunci(s.bantal, 48, 38, (0, 7, 12, 15), 14); s.selesai('kalah', {}, .45, 3.4)
SEMUA = dict(horizon=horizon, baja=baja, malam=malam, armada=armada, beku=beku, silo=silo, menang=menang, kalah=kalah)
if __name__ == '__main__':
    for k in sys.argv[1:] or SEMUA: SEMUA[k]()
