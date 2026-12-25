// Berjalan di jalur suara browser: mengubah suara mikrofon jadi potongan 20 ms (16 kHz) dan mengukur kerasnya.
class Mik extends AudioWorkletProcessor {
  constructor() { super(); this.l = sampleRate / 16000; this.k = 0; this.a = 0; this.o = new Int16Array(320); this.n = 0; this.j = 0; }
  process([[x]]) {
    if (!x) return true;
    for (let i = 0; i < x.length; i++) {
      while (this.k < 1) {                           // k = letak sampel berikutnya di antara sampel lama dan yang baru
        const v = this.a + (x[i] - this.a) * this.k; this.j += v * v; this.o[this.n++] = Math.max(-1, Math.min(1, v)) * 32767; this.k += this.l;
        if (this.n === 320) { this.port.postMessage({ r: Math.sqrt(this.j / 320), p: this.o }, [this.o.buffer]); this.o = new Int16Array(320); this.n = 0; this.j = 0; }
      }
      this.k--; this.a = x[i];
    }
    return true;
  }
}
registerProcessor('mik', Mik);
