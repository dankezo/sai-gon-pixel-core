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
    this.applyScoreVolume();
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
      osc.type = "triangle";
      osc.frequency.value = 94;
      lp.type = "lowpass";
      lp.frequency.value = 280;
      gain.gain.value = 0;
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(pan);
      pan.connect(c.destination);
      osc.start();
      this.engine = { osc, gain, pan, filter: lp, sampleAt: -1, near: 0 };
    }
    const e = this.engine,
      at = c.currentTime;
    if ((!level && !e.near) || (level && at - e.sampleAt < .05)) return;
    e.sampleAt = at;
    e.near = level;
    e.filter.frequency.setTargetAtTime(220 + 150 * level, at, .12);
    e.gain.gain.setTargetAtTime(level * level * .033, at, .14);
    e.pan.pan.setTargetAtTime(position * .65, at, .12);
    e.osc.frequency.setTargetAtTime(94 + level * 18 - position * 7, at, .18);
  }
  freewheel() {
    for (let i = 0; i < 4; i++)
      this.tone(660 - i*32, .022, .005 - i*.0008, "triangle", i*.068, 370);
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
  private loadedDistrict?: number;
  private scoreGain?: GainNode;
  private fadeLevel = 1;
  private fadeFrame = 0;
  private retryScore?: AbortController;

  private applyScoreVolume() {
    const volume = this.fadeLevel * (this.clubVolume ? .018 : this.quiet ? .028 : .10);
    if (this.scoreGain) this.scoreGain.gain.value = volume;
    else if (this.player) this.player.volume = volume;
  }
  private cancelFade() {
    cancelAnimationFrame(this.fadeFrame);
    this.fadeLevel = 1;
    this.applyScoreVolume();
  }
  private fadeTo(to: number, duration: number, done?: () => void) {
    const from = this.fadeLevel;
    const start = performance.now();
    const fade = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      this.fadeLevel = from + (to - from) * t;
      this.applyScoreVolume();
      if (t < 1) this.fadeFrame = requestAnimationFrame(fade);
      else done?.();
    };
    this.fadeFrame = requestAnimationFrame(fade);
  }
  titleScore(enabled: boolean) {
    if (this.district === -1) this.setMusic(enabled);
    else this.changeScore(-1, enabled);
  }
  streetScore(mapIndex: number, enabled: boolean) {
    const district = Math.min(6, Math.floor(Math.max(0, mapIndex) / 3));
    this.changeScore(district, enabled);
  }
  private changeScore(district: number, enabled: boolean) {
    if (district === this.district) return;
    this.district = district;
    if (!enabled || this.lakeside || !this.player || this.player.paused || document.hidden) {
      this.setMusic(enabled);
      return;
    }
    cancelAnimationFrame(this.fadeFrame);
    this.retryScore?.abort();
    // iOS grants playback to the element used during the gesture.
    // Keep that element and dip its gain while changing the source.
    this.connectScoreGain();
    this.fadeTo(0, 300, () => this.playScore(true));
  }
  private connectScoreGain() {
    const c = this.ctx;
    if (this.scoreGain || !this.player || c?.state !== "running") return;
    try {
      const gain = c.createGain();
      gain.gain.value = this.player.volume;
      c.createMediaElementSource(this.player).connect(gain).connect(c.destination);
      this.scoreGain = gain;
      this.player.volume = 1;
      this.applyScoreVolume();
    } catch {
      // Browsers without media routing still play through the element.
    }
  }
  private playScore(fadeIn = false) {
    const player = this.player ??= new Audio();
    if (this.loadedDistrict !== this.district) {
      const file = this.district < 0 ? "saigon-saturdays.mp3" : "piano-" + (this.district + 1) + ".mp3";
      const local = (window as Window & { saigonStreetMusic?: Record<string,string> }).saigonStreetMusic;
      this.loadedDistrict = this.district;
      player.src = local?.[file] ?? new URL("music/" + file, document.baseURI).href;
      player.loop = true;
    }
    this.retryScore?.abort();
    const attempt = this.retryScore = new AbortController();
    this.fadeLevel = fadeIn ? 0 : 1;
    this.applyScoreVolume();
    void player.play().then(() => {
      if (fadeIn && !attempt.signal.aborted) this.fadeTo(1, 720);
    }, (error: unknown) => {
      if (attempt.signal.aborted || !(error instanceof DOMException) || error.name !== "NotAllowedError") return;
      const retry = () => this.playScore(fadeIn);
      window.addEventListener("pointerup", retry, {capture:true, signal:attempt.signal});
      window.addEventListener("click", retry, {capture:true, signal:attempt.signal});
      window.addEventListener("keydown", retry, {capture:true, signal:attempt.signal});
    });
  }
  setMusic(enabled: boolean) {
    if (!enabled || document.hidden) {
      this.retryScore?.abort();
      this.cancelFade();
      this.player?.pause();
      this.piano?.pause();
      return;
    }
    if (this.lakeside) {
      this.retryScore?.abort();
      this.cancelFade();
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
    if (!this.player || this.player.paused) {
      this.cancelFade();
      this.playScore();
    }
  }
  duck(quiet: boolean) {
    this.quiet = quiet;
    this.applyScoreVolume();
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
    }
  }
}
