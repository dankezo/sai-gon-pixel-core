// Đoạn nhạc tám ô nhịp của Mướp, tổng hợp nguyên âm tại chỗ.
function catSong() {
  const ctx = new AudioContext();
  void ctx.resume().catch(()=>{});
  const master = ctx.createGain();
  master.gain.value = .12;
  master.connect(ctx.destination);
  const pitches = [196,247,294,330,247,220,294,196];
  const vowels = [[330,870],[310,2150],[780,1320],[320,2100]];
  for (let beat=0;beat<32;beat++) {
    const when = ctx.currentTime + .12 + beat*.25;
    const pitch = pitches[(beat + Math.floor(beat/8)*2)%8];
    const voice = ctx.createOscillator(), env = ctx.createGain();
    voice.type="sawtooth";
    voice.frequency.setValueAtTime(pitch,when);
    voice.frequency.exponentialRampToValueAtTime(pitch*(beat%4===0?1.18:.91),when+.18);
    env.gain.setValueAtTime(.0001,when);
    env.gain.exponentialRampToValueAtTime(.38,when+.025);
    env.gain.exponentialRampToValueAtTime(.0001,when+.20);
    for (const hz of vowels[beat%4]) {
      const formant=ctx.createBiquadFilter();formant.type="bandpass";
      formant.frequency.value=hz;formant.Q.value=4;
      voice.connect(formant);formant.connect(env);
    }
    env.connect(master);voice.start(when);voice.stop(when+.22);
  }
  for (let beat = 0; beat < 16; beat++) {
    const when = ctx.currentTime + .12 + beat * .5;
    const kick = ctx.createOscillator(), level = ctx.createGain();
    kick.frequency.setValueAtTime(115, when);
    kick.frequency.exponentialRampToValueAtTime(45, when + .13);
    level.gain.setValueAtTime(.22, when);
    level.gain.exponentialRampToValueAtTime(.0001, when + .16);
    kick.connect(level); level.connect(master); kick.start(when); kick.stop(when + .17);
  }
  return ()=>{void ctx.close().catch(()=>{});};
}

const lights = ["#33f7ce", "#ff4fa8", "#ffbf4e", "#a88bff"];
// Travel in fractions of the play area per second. The lead cat gets one beat alone.
const dancers = [
  {delay: 0, dx: .54, dy: -.65, scale: 1},
  {delay: .75, dx: -.76, dy: -.46, scale: .68},
  {delay: 1.25, dx: .72, dy: .82, scale: .58},
  {delay: 2, dx: -.52, dy: .61, scale: .8},
  {delay: 2.75, dx: .83, dy: -.54, scale: .55},
];
function reflect(n: number) {
  const phase = n - 2 * Math.floor(n / 2);
  return 1 - Math.abs(phase - 1);
}
function glint(c: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  x = Math.round(x); y = Math.round(y);
  c.fillRect(x - radius, y, radius * 2 + 1, 1);
  c.fillRect(x, y - radius, 1, radius * 2 + 1);
  c.fillRect(x - 1, y - 1, 3, 3);
}

export class MuopDisco {
  private silence?: () => void;
  private launchX?: number;
  constructor(private worldX: number, private start: number, audible: boolean, private moving: boolean) {
    if (audible) {
      try { this.silence = catSong(); } catch { /* Người chơi vẫn thấy hiệu ứng khi âm thanh bị khóa. */ }
    }
  }
  finished(now: number) { return now - this.start >= 8500; }
  stop() { this.silence?.(); }

  draw(c: CanvasRenderingContext2D, w: number, h: number, ground: number, cam: number, sheet?: HTMLImageElement) {
    const t = Math.max(0, (performance.now() - this.start) / 1000);
    const opacity = Math.max(0, Math.min(1, t / .36, (8.5 - t) / .7));
    if (!opacity) return;
    this.launchX ??= Math.max(.12, Math.min(.88, (this.worldX - cam) / w));
    const clock = this.moving ? t : 0;
    const ballX = Math.round(w * .51);
    const ballY = Math.round(h * .125 - (this.moving ? Math.max(0, 1 - t / .55) ** 2 * h * .15 : 0));
    c.save();
    c.globalAlpha = opacity * .52;
    c.fillStyle = "#281944";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const end = w * (.06 + i * .28 + Math.sin(clock * 1.9 + i * 1.7) * .18);
      const spread = w * (.035 + .025 * (1 + Math.sin(clock * 2 + i)));
      c.globalAlpha = opacity * .27;
      c.fillStyle = lights[i];
      c.beginPath();
      c.moveTo(ballX, ballY); c.lineTo(end + spread, ground); c.lineTo(end - spread, ground); c.fill();
      c.globalAlpha = opacity * .56;
      c.beginPath(); c.ellipse(end, ground, spread, 3, 0, 0, Math.PI * 2); c.fill();
    }
    c.globalCompositeOperation = "screen";
    // Reflections follow the pavement as the camera tracks the player.
    const tileWidth = 17, offset = ((cam % tileWidth) + tileWidth) % tileWidth;
    for (let row = 0; row < 3; row++) {
      for (let col = -1; col <= Math.ceil(w / tileWidth); col++) {
        const tile = col + Math.floor(cam / tileWidth);
        const wave = .5 + .5 * Math.sin(clock * 3.15 - tile * .74 + row * 1.8);
        if (wave < .30) continue;
        c.fillStyle = lights[((tile + row) % 4 + 4) % 4];
        c.globalAlpha = opacity * (.12 + .38 * wave);
        c.fillRect(Math.round(col * tileWidth - offset + (row % 2) * 6), ground - 1 + row * 6, tileWidth - 2, 2 + row);
      }
    }
    const count = w < 340 ? 21 : 37;
    for (let i = 0; i < count; i++) {
      const x = ((i * 73.1 + clock * (7 + i % 3)) % (w + 12)) - 6;
      const y = Math.round(h * (.23 + ((i * 37) % 64) / 100) + Math.sin(clock * 2 + i) * 3);
      c.fillStyle = lights[i % lights.length];
      c.globalAlpha = opacity * (.32 + .46 * (.5 + .5 * Math.sin(clock * 4.1 + i)));
      if (i % 6 === 0) glint(c, x, y, 2);
      else c.fillRect(Math.round(x), y, y > ground - 8 ? 6 : 2, 2);
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = opacity;
    this.mirrorBall(c, ballX, ballY, clock);
    if (sheet) {
      const large = Math.min(79, w * .23, h * .26);
      for (let i = dancers.length - 1; i >= 0; i--) {
        const cat = dancers[i], age = t - cat.delay;
        if (age < 0 || (!this.moving && i > 1)) continue;
        const size = Math.round(large * cat.scale);
        const inset = size * .49 + 2;
        const pathTime = this.moving ? age : i * 1.7;
        const splitX = reflect(this.launchX + cat.delay * dancers[0].dx);
        const splitY = reflect(.83 + cat.delay * dancers[0].dy);
        const nx = reflect(splitX + pathTime * cat.dx), ny = reflect(splitY + pathTime * cat.dy);
        const x = inset + nx * (w - 2 * inset);
        const ceiling = h * .12 + inset;
        const y = ceiling + ny * (ground - 10 - inset - ceiling);
        const spring = i === 0 && this.moving ? Math.max(0, 1 - age / .42) ** 2 : 0;
        const cx = x + ((this.worldX - cam) - x) * spring;
        const cy = y + (ground - 8 - y) * spring;
        const frame = this.moving ? Math.floor(age * (i % 2 ? 26 : 31) + i * 3) % 24 : i * 4;
        const rim = Math.min(nx, 1 - nx, ny, 1 - ny);
        if (this.moving && rim < .095) {
          c.fillStyle = lights[i % 4];
          c.globalAlpha = opacity * (1 - rim / .095);
          glint(c, nx < .095 ? 4 : nx > .905 ? w - 5 : cx, ny < .095 ? ceiling - inset : ny > .905 ? ground - 10 : cy, 4);
        }
        const entry = this.moving ? Math.min(1, .38 + age * 3) : 1;
        const d = Math.round(size * entry);
        const sx = (frame % 6) * 112, sy = Math.floor(frame / 6) * 112;
        const left = Math.round(cx - d / 2), top = Math.round(cy - d / 2);
        if (this.moving && age > .38) {
          for (let tail = 3; tail >= 1; tail--) {
            const past = age - tail * .07;
            const tx = inset + reflect(splitX + past * cat.dx) * (w - 2 * inset);
            const ty = ceiling + reflect(splitY + past * cat.dy) * (ground - 10 - inset - ceiling);
            c.fillStyle = lights[(i + tail - 1) % 4];
            c.globalAlpha = opacity * (.67 - .11 * tail);
            glint(c, tx, ty + size * .22, 5 - tail);
          }
        }
        c.globalAlpha = .32 * opacity;
        c.fillStyle = lights[i % 4];
        c.beginPath(); c.ellipse(cx, top + d * .9, d * .40, Math.max(2,d * .055), 0, 0, Math.PI * 2); c.fill();
        c.globalAlpha = opacity;
        c.drawImage(sheet, sx, sy, 112, 112, left, top, d, d);
      }
    }
    c.restore();
  }
  private mirrorBall(c: CanvasRenderingContext2D, x: number, y: number, clock: number) {
    c.fillStyle = "#384559"; c.fillRect(x, 0, 1, Math.max(0, y - 7));
    c.fillRect(x - 7, y - 4, 15, 9); c.fillRect(x - 4, y - 7, 9, 15);
    const glass = ["#607483", "#bde6dc", "#fff3cf", "#d1abda", "#839fbd"];
    const turn = Math.floor(clock * 5);
    for (let row = -2; row <= 2; row++) for (let col = -2; col <= 2; col++) {
      if (row * row + col * col > 6) continue;
      c.fillStyle = glass[(turn + col + 2 + (row + 2) * 2) % glass.length];
      c.fillRect(x + col * 3 - 1, y + row * 3 - 1, 2, 2);
    }
    c.fillStyle = "#fff1cb"; glint(c, x - 4, y - 3, 3);
  }
}
