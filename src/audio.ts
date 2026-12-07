export class CityAudio {
  private ctx?: AudioContext;
  private samples = new Map<string, AudioBuffer>();
  private loading = false;
  private crowdPlayer?: HTMLAudioElement;
  private quiet = false;
  private club?: HTMLAudioElement;
  private clubVolume = 0;
  nightlife(volume: number) {
    if (!this.enabled || document.hidden) volume = 0;
    if (this.clubVolume === volume && (!volume || !this.club?.paused)) return;
    this.clubVolume = volume;
    if (this.player)
      this.player.volume = volume ? 0.018 : this.quiet ? 0.055 : 0.19;
    if (!volume) {
      this.club?.pause();
      return;
    }
    if (!this.club) {
      this.club = new Audio(this.url("disco"));
      this.club.loop = true;
    }
    this.club.volume = volume;
    if (this.club.paused) void this.club.play().catch(() => {});
  }
  danceClock(fallback: number) {
    return this.club && !this.club.paused && this.club.readyState >= 2
      ? this.club.currentTime
      : fallback;
  }
  private url(name: string) {
    const embedded = (
      window as Window & { saigonSounds?: Record<string, string> }
    ).saigonSounds;
    return (
      embedded?.[name] ?? new URL("sfx/" + name + ".mp3", document.baseURI).href
    );
  }
  private preload() {
    if (this.loading || !this.ctx) return;
    this.loading = true;
    for (const name of [
      "touch",
      "shutter",
      "paper",
      "pickup",
      "hurt",
      "step0",
      "step1",
      "step2",
      "step3",
    ]) {
      void fetch(this.url(name))
        .then((r) => r.arrayBuffer())
        .then((b) => this.ctx!.decodeAudioData(b))
        .then((buffer) => this.samples.set(name, buffer))
        .catch(() => {});
    }
  }
  effect(name: string, volume = 0.4, rate = 1) {
    const c = this.ctx,
      buffer = this.samples.get(name);
    if (!c || c.state !== "running" || document.hidden) return;
    if (!buffer) {
      if (name === "touch") this.tone(810, .04, volume * .15, "triangle", 0, 420);
      return;
    }
    const source = c.createBufferSource(),
      gain = c.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(c.destination);
    source.start();
  }
  crowd(volume: number) {
    if (!this.enabled || document.hidden) volume = 0;
    if (!volume) {
      this.crowdPlayer?.pause();
      return;
    }
    if (!this.crowdPlayer) {
      this.crowdPlayer = new Audio(this.url("crowd"));
      this.crowdPlayer.loop = true;
    }
    this.crowdPlayer.volume = Math.min(1, volume);
    if (this.crowdPlayer.paused) void this.crowdPlayer.play().catch(() => {});
  }
  private melodyIndex = 0;
  private next = 0;
  private player?: HTMLAudioElement;
  private enabled = false;
  private lakeside = false;
  private piano?: HTMLAudioElement;
  private engine?: {
    osc: OscillatorNode;
    gain: GainNode;
    pan: StereoPannerNode;
    filter: BiquadFilterNode;
    roadGain: GainNode;
    sampleAt: number;
    near: number;
  };
  motor(level: number, position: number) {
    const c = this.ctx;
    if (!c || c.state !== "running" || (!level && !this.engine)) return;
    if (!this.engine) {
      const osc = c.createOscillator(),
        gain = c.createGain(),
        pan = c.createStereoPanner(),
        lp = c.createBiquadFilter();
      osc.type = "sawtooth";
      osc.frequency.value = 62;
      lp.type = "lowpass";
      lp.frequency.value = 295;
      gain.gain.value = 0;
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(pan);
      pan.connect(c.destination);
      osc.start();
      // A quiet band of tyre noise remains audible on small speakers as a car passes.
      const noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      const tyres = c.createBufferSource(), band = c.createBiquadFilter(), roadGain = c.createGain();
      tyres.buffer = noise; tyres.loop = true;
      band.type = "bandpass"; band.frequency.value = 1050; band.Q.value = .72;
      roadGain.gain.value = 0;
      tyres.connect(band).connect(roadGain).connect(pan);
      tyres.start();
      this.engine = { osc, gain, pan, roadGain, filter: lp, sampleAt: -1, near: 0 };
    }
    const e = this.engine,
      at = c.currentTime;
    if ((!level && !e.near) || (level && at - e.sampleAt < .05)) return;
    e.sampleAt = at;
    e.near = level;
    // Upper engine harmonics carry the pass-by on a phone speaker.
    e.filter.frequency.setTargetAtTime(410 + 750 * level, at, .11);
    e.gain.gain.setTargetAtTime(Math.pow(level, 1.45) * 0.105, at, 0.14);
    e.roadGain.gain.setTargetAtTime(level * level * .046, at, .13);
    e.pan.pan.setTargetAtTime(position * 0.8, at, 0.1);
    e.osc.frequency.setTargetAtTime(65 + level * 27 - position * 12, at, 0.14);
  }
  chirps() {
    for (let i=0;i<3;i++) this.tone(2840+i*27,.046,.010,"sine",i*.115,3450);
    this.tone(276,.14,.014,"triangle",.69,182);
  }
  shutter(volume: number) {
    if (!this.enabled || document.hidden) return;
    if (this.ctx?.state === "running" && this.samples.has("shutter")) {
      this.effect("shutter", volume);
    } else {
      const click = new Audio(this.url("shutter"));
      click.volume = volume;
      void click.play().catch(() => {});
    }
  }
  private nightAtLake = false;
  lakeNight(dark: boolean) {
    if (dark === this.nightAtLake) return;
    this.nightAtLake = dark;
    if (this.piano) this.piano.volume = dark ? .023 : .10;
  }
  atLake(active: boolean, music: boolean) {
    if (!active) this.lakeNight(false);
    this.lakeside = active;
    if (!active) this.piano?.pause();
    this.setMusic(music);
  }
  begin(music: boolean) {
    this.enabled = true;
    this.setMusic(music);
    try {
      this.ctx ??= new AudioContext();
      this.preload();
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
  private district = -1;
  titleScore(enabled: boolean) { this.changeScore(-1, enabled); }
  private fading?: HTMLAudioElement;
  private fadeFrame = 0;
  private get streetVolume() { return this.quiet ? .028 : .10; }
  private endFade() {
    cancelAnimationFrame(this.fadeFrame);
    this.fading?.pause();
    this.fading = undefined;
    if (this.player) this.player.volume = this.streetVolume;
  }
  streetScore(mapIndex: number, enabled: boolean) {
    const district = Math.min(6, Math.floor(Math.max(0, mapIndex) / 3));
    this.changeScore(district, enabled);
  }
  private changeScore(district: number, enabled: boolean) {
    if (district === this.district) return;
    this.endFade();
    const outgoing = this.player;
    this.district = district;
    this.player = undefined;
    this.setMusic(enabled);
    const incoming = this.player as HTMLAudioElement | undefined;
    if (!outgoing || outgoing.paused || !incoming || this.lakeside || !enabled) {
      outgoing?.pause();
      return;
    }
    this.fading = outgoing;
    const start = performance.now(), initial = outgoing.volume;
    incoming.volume = 0;
    const fade = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - start) / 650));
      outgoing.volume = initial * (1 - k);
      incoming.volume = this.streetVolume * k;
      if (k < 1) this.fadeFrame = requestAnimationFrame(fade);
      else this.endFade();
    };
    this.fadeFrame = requestAnimationFrame(fade);
  }
  setMusic(enabled: boolean) {
    if (!this.enabled) return;
    if (!enabled || document.hidden) {
      this.endFade();
      this.player?.pause();
      this.piano?.pause();
      return;
    }
    if (this.lakeside) {
      this.endFade();
      this.player?.pause();
      if (!this.piano) {
        const embedded = (window as Window & { saigonPiano?: string })
          .saigonPiano;
        this.piano = new Audio(
          embedded ??
            new URL("music/gio-ngang-bo-cat.mp3", document.baseURI).href,
        );
        this.piano.volume = this.nightAtLake ? .023 : .10;
        this.piano.loop = true;
      }
      if (this.piano.paused) void this.piano.play().catch(() => {});
      return;
    }
    if (!this.player) {
      const file = this.district < 0 ? "saigon-saturdays.mp3" : "piano-" + (this.district + 1) + ".mp3";
      const local = (window as Window & { saigonStreetMusic?: Record<string,string> }).saigonStreetMusic;
      this.player = new Audio(local?.[file] ?? new URL("music/" + file, document.baseURI).href);
      this.player.loop = true;
      this.player.volume = this.streetVolume;
    }
    if (this.player.paused) void this.player.play().catch(() => {});
  }
  duck(quiet: boolean) {
    this.quiet = quiet;
    if (this.player) this.player.volume = this.streetVolume;
  }
  hum() {
    [330, 392, 370, 330].forEach((note, i) =>
      this.tone(note, 0.42, 0.012, "sine", i * 0.43),
    );
  }
  stamp() {
    this.effect("pickup", 0.38);
  }
  tick(t: number, ch: number, sound: boolean) {
    if (t < this.next) return;
    this.next = t + 0.52;
    const i = this.melodyIndex++;
    if (sound && i % 13 === 0) {
      if (ch === 0 || ch === 3) {
        this.tone(1720, 0.09, 0.018, "sine", 0, 2400);
        this.tone(2020, 0.07, 0.012, "sine", 0.14, 1740);
      } else if (ch===2) this.chirps();
      else this.tone(164,0.7,0.015,"triangle",0,83);
    }
  }
}
