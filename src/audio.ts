export class CityAudio {
  private ctx?: AudioContext;
  private melodyIndex = 0;
  private next = 0;
  begin() {
    try {
      this.ctx ??= new AudioContext();
      void this.ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional on silent browsers. */
    }
  }
  tone(
    freq: number,
    len: number,
    volume: number,
    wave: OscillatorType = "sine",
    delay = 0,
    endFreq = freq,
  ) {
    const c = this.ctx;
    if (!c || c.state !== "running") return;
    const start = c.currentTime + delay;
    const o = c.createOscillator(),
      v = c.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(freq, start);
    o.frequency.exponentialRampToValueAtTime(endFreq, start + len);
    v.gain.setValueAtTime(0.0001, start);
    v.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    v.gain.exponentialRampToValueAtTime(0.0001, start + len);
    o.connect(v);
    v.connect(c.destination);
    o.start(start);
    o.stop(start + len + 0.01);
  }
  stamp() {
    [392, 494, 587].forEach((f, i) =>
      this.tone(f, 0.23, 0.045, "triangle", i * 0.065),
    );
  }
  tick(t: number, ch: number, music: boolean, sound: boolean) {
    if (t < this.next) return;
    this.next = t + 0.52;
    const i = this.melodyIndex++;
    if (music) {
      const notes = [0, 4, 7, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 2, 4, 0];
      const base = [220, 196, 174.61, 233.08, 196][ch];
      if (i % 8 !== 7)
        this.tone(base * 2 ** (notes[i % 16] / 12), 0.46, 0.018, "triangle");
      if (i % 4 === 0) this.tone(base / 2, 0.85, 0.025);
    }
    if (sound && i % 13 === 0) {
      if (ch === 0 || ch === 3) {
        this.tone(1720, 0.09, 0.018, "sine", 0, 2400);
        this.tone(2020, 0.07, 0.012, "sine", 0.14, 1740);
      } else this.tone(ch === 2 ? 110 : 164, 0.7, 0.015, "triangle", 0, 83);
    }
  }
}
