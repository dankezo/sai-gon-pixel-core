import { fishingLine } from "./fishing-line";
import { catShuffle } from "./cat-shuffle";
import { loadPainting } from "./assets";
import { talkBeforeJob, meetings } from "./quest-talk";
import "./activities.css";

export type Activity = "cat" | "bin" | "dance" | "guitar" | "fish";
export const streetJobs: Record<string, Activity> = {
  duongsach: "cat",
  binhtay: "bin",
  buivien: "dance",
};
export const jobNames: Record<Activity, string> = {
  cat: "Tìm Mướp cho bà",
  bin: "Dựng thùng cùng cô Tư",
  dance: "Sàn nhảy Bùi Viện",
  guitar: "Bốn dây chiều hồ",
  fish: "Câu cá với Trích",
};
const instructions: Record<Activity, string> = {
  cat: "Nhớ chỗ Mướp chui vào. Theo dõi ba chiếc giỏ đổi chỗ rồi chọn giỏ có Mướp.",
  bin: "Nhấn liên tục để phụ cô Tư dựng thùng lên.",
  dance:
    "Khi nốt vào ô dưới, chạm mũi tên hoặc bấm phím cùng hướng.",
  guitar:
    "Khi nốt vào ô bên trái, chạm số tương ứng hoặc bấm phím 1–4.",
  fish: "Bấm Kéo cần khi kim vào dải xanh. Kéo đủ ba con cá.",
};
const conclusions: Record<Activity, string> = {
  cat: "Mướp dụi đầu vào chân bà. “Bữa nay con có công lớn nghen!”",
  bin: "Cô Tư phủi tay: “Đứng vững rồi! Có con phụ, cô kịp dọn trước giờ chợ tan.”",
  dance:
    "Vy đập tay với bạn: “Bắt nhịp ngon lành rồi đó! Bữa sau ghé nhảy nữa nghen.”",
  guitar:
    "Mi để hợp âm cuối ngân trên nước. “Cảm ơn bạn diễn của tui. Khúc này tui nhớ hoài đó.”",
  fish: "Trích nhấc giỏ cá: “Đủ ba con rồi! Cảm ơn nghen, để tui đem vô khoe cả đám.”",
};
const catches = ["Cá rô phi", "Cá rô đồng", "Cá lóc"];
// Mouth positions in the 128px tiles, in catch order.
const mouths = [[3, 93], [3, 102], [3, 107]];
const pattern = [0, 1, 2, 3, 1, 0, 3, 2, 0, 2, 1, 3, 2, 1, 3, 0];
export const activityOpen = () => !!document.querySelector(".activity[open]");
export function runActivity(
  id: Activity,
  options: {
    hero: "Dũng" | "Trang";
    replay?: boolean;
    audio: boolean;
    motion: boolean;
    fish?: number;
    onFish?: (count: number) => void;
    onWin?: () => void;
    signal?: AbortSignal;
  },
): Promise<boolean> {
  if (activityOpen() || options.signal?.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const modal = document.createElement("dialog");
    modal.className = "activity";
    modal.dataset.game = id;
    modal.setAttribute("aria-label", jobNames[id]);
    modal.innerHTML =
      '<header><h2></h2><button type="button" aria-label="Rời trò chơi">×</button></header><p class="activity-instruction"></p><div class="activity-scene"><canvas width="480" height="270" aria-hidden="true"></canvas></div><div class="activity-meter"><i></i></div><div class="activity-feedback" role="status"></div><div class="activity-controls"></div>';
    const scene = modal.querySelector<HTMLElement>(".activity-scene")!,
      c = scene.querySelector("canvas")!,
      g = c.getContext("2d")!;
    const controls = modal.querySelector<HTMLElement>(".activity-controls")!,
      status = modal.querySelector<HTMLElement>(".activity-feedback")!,
      meter = modal.querySelector<HTMLElement>(".activity-meter i")!;
    modal.querySelector("h2")!.textContent = jobNames[id];
    modal.querySelector(".activity-instruction")!.textContent =
      instructions[id];
    const previous = document.activeElement;
    document.body.append(modal);
    modal.showModal();
    const life = new AbortController();
    let ctx: AudioContext | undefined,
      frame = 0,
      closed = false,
      playing = false,
      finished = false,
      loading = true;
    let time = 0,
      lastTime = 0,
      origin = 0,
      nextTone = 0,
      score = 0,
      strength = 0,
      fish = (options.fish ?? 0) % 3;
    let pulseAt = -10,
      pulseLane = -1,
      wonAt = -1,
      round = catShuffle(),
      catStart = 0,
      catOpen = false,
      lastCatch = -10;
    let lastPull = -5,
      accepted = false;
    let pulseGood = true,
      feedback = "",
      clockKey = "",
      visualFish = fish;
    let reeled = 0, catchFromX = 0, catchFromY = 0;
    const rhythm = id === "guitar" || id === "dance",
      dance = id === "dance",
      beat = dance ? 0.54 : 0.68;
    const names = dance ? ["←", "↓", "↑", "→"] : ["1", "2", "3", "4"];
    const art = new Map<string, HTMLImageElement>(),
      judged = new Set<number>(),
      spots = ["Ô trái", "Ô giữa", "Ô phải"];
    const now = () => (ctx ? ctx.currentTime : performance.now() / 1000);
    const noteTime = (i: number) => (3 + i) * beat;
    const answer = (msg: string) => {
      if (feedback !== msg) {
        status.textContent = msg;
        feedback = msg;
      }
    };
    function button(
      text: string,
      fn: () => void,
      parent: HTMLElement = controls,
    ) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.onclick = fn;
      parent.append(b);
      return b;
    }
    function close(result = false) {
      if (closed) return;
      closed = true;
      life.abort();
      cancelAnimationFrame(frame);
      void ctx?.close().catch(() => {});
      modal.close();
      modal.remove();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
      resolve(result);
    }
    options.signal?.addEventListener("abort", () => close(), {
      once: true,
      signal: life.signal,
    });
    modal
      .querySelector("header button")!
      .addEventListener("click", () => close(finished));
    modal.oncancel = (e) => {
      e.preventDefault();
      close(finished);
    };
    function tone(
      hz: number,
      duration: number,
      vol: number,
      delay = 0,
      type: OscillatorType = "sine",
      endHz = hz,
    ) {
      if (!ctx || !options.audio || ctx.state !== "running") return;
      const at = ctx.currentTime + delay,
        o = ctx.createOscillator(),
        v = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(hz, at);
      o.frequency.exponentialRampToValueAtTime(endHz, at + duration);
      v.gain.setValueAtTime(0.0001, at);
      v.gain.exponentialRampToValueAtTime(vol, at + 0.009);
      v.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      o.connect(v);
      v.connect(ctx.destination);
      o.start(at);
      o.stop(at + duration + 0.02);
    }
    function result(win: boolean) {
      playing = false;
      finished = win;
      if (win) options.onWin?.();
      modal.dataset.state = win ? "won" : "retry";
      wonAt = time;
      answer(
        win
          ? conclusions[id]
          : "Còn thiếu vài nhịp. Bản nhạc sẽ chơi lại từ đầu.",
      );
      controls.replaceChildren();
      scene.querySelectorAll("button").forEach((b) => b.remove());
      if (win) {
        modal.querySelector(".activity-instruction")!.textContent =
          meetings[id].speaker + " · " + meetings[id].place;
      }
      const next = button(
        win ? "Xong" : "Chơi lại",
        win ? () => close(true) : start,
      );
      next.focus({ preventScroll: true });
      if (win) {
        modal.classList.add("earned");
        const badge = document.createElement("strong");
        badge.className = "activity-reward";
        badge.textContent = "✦  Hoàn thành";
        scene.append(badge);
        meter.style.width = "100%";
        tone(523, 0.18, 0.07);
        tone(659, 0.24, 0.05, 0.12);
      }
    }
    function drawSprite(
      key: string,
      x: number,
      bottom: number,
      size: number,
      index?: number,
    ) {
      const img = art.get(key);
      if (!img) return;
      if (index !== undefined) {
        g.drawImage(
          img,
          (index % 4) * 128,
          Math.floor(index / 4) * 128,
          128,
          128,
          Math.round(x - size / 2),
          Math.round(bottom - size),
          size,
          size,
        );
      } else {
        const w = (size * img.width) / img.height;
        g.drawImage(
          img,
          Math.round(x - w / 2),
          Math.round(bottom - size),
          Math.round(w),
          size,
        );
      }
    }
    function prop(
      row: number,
      col: number,
      x: number,
      feet: number,
      size: number,
    ) {
      const a = art.get("lift");
      if (a)
        g.drawImage(
          a,
          col * 128,
          row * 128,
          128,
          128,
          Math.round(x - size / 2),
          Math.round(feet - size),
          size,
          size,
        );
    }
    function friend(
      row: number,
      pose: number,
      x: number,
      y: number,
      h: number,
    ) {
      const im = art.get("company");
      if (im)
        g.drawImage(
          im,
          (pose % 4) * 112,
          row * 112,
          112,
          112,
          x - h / 2,
          y - h,
          h,
          h,
        );
    }
    function needle() {
      return 0.5 + 0.46 * Math.sin(time * (2.05 + fish * 0.39));
    }
    function input(lane: number) {
      if (!playing || closed) return;
      time = Math.max(0, now() - origin);
      if (id === "fish" && (time - lastCatch < 1.08 || time - lastPull < .3)) return;
      pulseAt = time;
      pulseLane = lane;
      pulseGood = true;
      if (rhythm) {
        let closest = -1,
          err = 0.225;
        pattern.forEach((p, i) => {
          const delta = Math.abs(time - noteTime(i));
          if (!judged.has(i) && p === lane && delta < err) {
            err = delta;
            closest = i;
          }
        });
        if (closest < 0) {
          pulseGood = false;
          answer("Chờ nốt vào ô.");
          return;
        }
        judged.add(closest);
        score++;
        answer(err < 0.095 ? "Đúng nhịp!" : "Bắt được nhịp");
        tone([330, 392, 440, 523][lane], 0.17, 0.043);
        meter.style.width = (score / pattern.length) * 100 + "%";
      } else if (id === "cat") {
        if (!catOpen) return;
        if (lane === round.destination) {
          result(true);
        } else {
          pulseGood = false;
          answer("Giỏ trống rồi! Nhìn lại Mướp một lần nữa nhé.");
          round = catShuffle();
          catStart = time + 0.5;
          catOpen = false;
          scene.querySelectorAll("button").forEach((b) => (b.disabled = true));
        }
      } else if (id === "bin") {
        strength = Math.min(1, strength + 0.108);
        meter.style.width = Math.round(strength * 100) + "%";
        answer("Đã nâng " + Math.round(strength * 100) + "%");
        tone(104 + strength * 80, 0.1, 0.035);
        if (strength > 0.999) result(true);
      } else {
        lastPull = time;
        if (Math.abs(needle() - 0.54) > 0.16 - fish * 0.023) {
          pulseGood = false;
          answer("Khoan kéo, đợi kim vào dải xanh");
          return;
        }
        strength += 1 / (2 + fish);
        tone(290 + strength * 190, 0.16, 0.05);
        answer("Cá đang lại gần…");
        if (strength > 0.999) {
          visualFish = fish;
          catchFromX = 221 - 35 * reeled;
          catchFromY = 182 + 12 * reeled;
          lastCatch = time;
          fish++;
          strength = 0;
          options.onFish?.(fish);
          answer(catches[fish - 1] + " vào giỏ · " + fish + "/3");
          if (fish === 3) {
            result(true);
            return;
          }
        }
        meter.style.width = ((fish + strength) / 3) * 100 + "%";
      }
    }
    async function start() {
      if (loading || closed || playing || !accepted) return;
      controls.replaceChildren();
      scene.querySelectorAll("button").forEach((b) => b.remove());
      if (options.audio && !ctx) {
        try {
          ctx = new AudioContext();
          await ctx.resume();
        } catch {
          /* Visual cues also carry the beat. */
        }
      }
      if (closed) return;
      origin = now();
      time = 0;
      lastTime = 0;
      nextTone = 0;
      score = 0;
      judged.clear();
      playing = true;
      finished = false;
      modal.dataset.state = "playing";
      pulseAt = -10;
      meter.style.width = (id === "fish" ? (fish / 3) * 100 : 0) + "%";
      answer(
        rhythm
          ? "Đếm vào · 1 · 2 · 3"
          : id === "fish"
            ? catches[fish] + " · " + fish + "/3"
            : instructions[id],
      );
      if (rhythm)
        names.forEach((n, i) => {
          const b = button(n, () => input(i));
          b.setAttribute("aria-label", (dance ? "Hướng " : "Dây ") + n);
          b.style.setProperty("--lane", colours[i]);
        });
      else if (id === "cat")
        spots.forEach((s, i) => {
          const b = button(s, () => input(i), scene);
          b.className = "cat-spot";
          b.disabled = true;
          b.style.left = [19, 50, 81][i] + "%";
        });
      else {
        const action = button(id === "bin" ? "Nâng thùng" : "Kéo cần", () =>
          input(0),
        );
        action.setAttribute("aria-label", action.textContent!);
        const key = document.createElement("kbd");
        key.textContent = "[Space]";
        action.append(key);
      }
      (
        controls.querySelector("button") ?? scene.querySelector("button")
      )?.focus({ preventScroll: true });
    }
    const colours = ["#87ebce", "#ffc97c", "#f39abb", "#a8b9ff"];
    function stageArt() {
      const image = art.get(id);
      if (!image) {
        g.fillStyle = "#263f49";
        g.fillRect(0, 0, 480, 270);
        return;
      }
      const sy =
        id === "cat"
          ? 158
          : id === "bin"
            ? 150
            : id === "dance"
              ? 102
              : id === "fish"
                ? 116
                : 100;
      if (id === "cat") {
        g.drawImage(image, 0, 0, image.width, image.height, 0, 0, 480, 270);
        return;
      }
      if (id === "bin") g.drawImage(image, 0, 202, 284, 160, 0, 0, 480, 270);
      else if (id === "guitar" && art.has("shore")) {
        // Two distinct views: the performer framed by the shore and a close-up of her strings.
        g.drawImage(art.get("shore")!, 20, 104, 205, 340, 0, 0, 114, 270);
        g.drawImage(image, 72, 140, 408, 298, 118, 0, 362, 270);
        g.fillStyle = "#3e333a";
        g.fillRect(114, 0, 4, 270);
        g.fillStyle = "#d5a774";
        g.fillRect(116, 0, 1, 270);
      } else g.drawImage(image, 0, sy, 480, 270, 0, 0, 480, 270);
    }
    function rhythmFrame() {
      if (dance) {
        for (let j = 0; j < 3; j++) {
          g.fillStyle = ["#d757b32b", "#e0b08024", "#41dace20"][j];
          const x = 70 + j * 170;
          const sway = options.motion ? Math.sin(time * 2 + j) * 35 : 0;
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x + sway - 42, 210);
          g.lineTo(x + sway + 35, 210);
          g.fill();
        }
        drawSprite(
          "dancer" + (Math.floor((time / beat) * 2) % 4),
          82,
          227,
          152,
        );
      }
      if (!dance) {
        // Mi keeps the pulse with her right hand. Seat and feet have fixed contact points.
        g.strokeStyle = "#654935";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(23, 0);
        g.lineTo(25, 182);
        g.moveTo(105, 0);
        g.lineTo(101, 182);
        g.stroke();
        g.fillStyle = "#614736";
        g.fillRect(21, 181, 86, 6);
        friend(
          0,
          options.motion ? Math.floor((time / beat) * 2) % 4 : 0,
          65,
          209,
          105,
        );
      }
      const targetX = 146;
      const zone = dance
        ? { x: 179, y: 11, w: 265, h: 244 }
        : { x: 118, y: 40, w: 350, h: 192 };
      g.fillStyle = dance ? "#20132dd9" : "#241e2ce6";
      g.fillRect(zone.x, zone.y, zone.w, zone.h);
      g.font = "bold 18px system-ui";
      g.textAlign = "center";
      const speed = dance ? 105 : 165;
      // Once a note covers the socket it becomes the sole label on that tile.
      const occupied = new Set(pattern.filter((_, i) => !judged.has(i) &&
        noteTime(i) - time >= -.25 && (noteTime(i) - time) * speed <= (dance ? 20 : 23)));
      for (let lane = 0; lane < 4; lane++) {
        const x = 210 + lane * 65,
          y = 68 + lane * 44;
        g.fillStyle = colours[lane];
        g.globalAlpha = 0.48;
        if (
          !dance &&
          lane === pulseLane &&
          pulseGood &&
          time - pulseAt < 0.45 &&
          options.motion
        ) {
          const decay = 1 - (time - pulseAt) / 0.45;
          g.strokeStyle = colours[lane];
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(166, y);
          for (let xx = 167; xx <= 453; xx += 5) {
            const u = (xx - 166) / 287;
            g.lineTo(
              xx,
              y +
                Math.sin(u * 13 + (time - pulseAt) * 55) *
                  Math.sin(Math.PI * u) *
                  7 *
                  decay,
            );
          }
          g.stroke();
        } else
          g.fillRect(
            dance ? x - 1 : 166,
            dance ? 18 : y,
            dance ? 2 : 287,
            dance ? 180 : 2,
          );
        g.globalAlpha = 1;
        const cellX = dance ? x : targetX, cellY = dance ? 216 : y;
        g.fillStyle = "#252a36";
        g.fillRect(cellX - 17, cellY - 14, 34, 28);
        g.strokeStyle = colours[lane];
        g.lineWidth = 2;
        g.strokeRect(cellX - 17, cellY - 14, 34, 28);
        if (!occupied.has(lane)) {
          g.fillStyle = colours[lane];
          g.fillText(names[lane], cellX, cellY + 6);
        }
        if (lane === pulseLane && time - pulseAt < .22) {
          g.strokeStyle = pulseGood ? "#ffefbb" : "#d79081";
          g.strokeRect(cellX - 20, cellY - 17, 40, 34);
        }
      }
      g.save();
      g.beginPath();
      g.rect(zone.x, zone.y, zone.w, zone.h);
      g.clip();
      pattern.forEach((lane, i) => {
        if (judged.has(i)) return;
        const d = noteTime(i) - time;
        if (d < -0.25 || d > (dance ? 2.15 : 1.82)) return;
        const x = dance ? 210 + lane * 65 : targetX + Math.max(0, d) * speed,
          y = dance ? 216 - Math.max(0, d) * speed : 68 + lane * 44;
        g.fillStyle = "#211d2d";
        g.fillRect(x - 14, y - 11, 28, 22);
        g.fillStyle = colours[lane];
        g.fillRect(x - 12, y - 9, 24, 18);
        g.fillStyle = "#282a39";
        g.font = "bold 15px system-ui";
        g.fillText(names[lane], x, y + 5);
      });
      g.restore();
      if (playing) {
        while (
          nextTone < pattern.length + 3 &&
          nextTone * beat <= time + 0.11
        ) {
          const delay = Math.max(0, nextTone * beat - time);
          if (nextTone < 3) tone(740, 0.085, 0.05, delay);
          else {
            const k = pattern[nextTone - 3];
            tone(
              [262, 330, 392, 440][k],
              dance ? 0.21 : 0.52,
              0.085,
              delay,
              dance ? "triangle" : "sine",
            );
            tone([393, 495, 588, 660][k], 0.24, 0.025, delay + 0.025);
            if (dance) tone(118, 0.15, 0.12, delay, "sine", 48);
          }
          nextTone++;
        }
        if (time > noteTime(pattern.length - 1) + 0.46) result(score >= 10);
      }
    }
    function paint() {
      if (closed) return;
      frame = requestAnimationFrame(paint);
      if (document.hidden || !accepted) return;
      const dt = lastTime
        ? Math.max(0, Math.min(0.08, performance.now() / 1000 - lastTime))
        : 0;
      if (id === "bin" && playing && strength > 0) {
        strength = Math.max(0, strength - 0.075 * dt);
        meter.style.width = Math.round(strength * 100) + "%";
        answer("Lực nâng · " + Math.round(strength * 100) + "%");
      }
      if (playing) time = Math.max(0, now() - origin);
      else if (finished)
        time += Math.min(0.05, performance.now() / 1000 - lastTime || 0);
      lastTime = performance.now() / 1000;
      g.imageSmoothingEnabled = false;
      stageArt();
      if (rhythm) {
        rhythmFrame();
        return;
      }
      if (id === "cat") {
        const age = time - catStart,
          feet = 223,
          xAt = (v: number) => 91 + 149 * v;
        if (art.has("helpers")) {
          const im = art.get("helpers")!;
          const foot = 174;
          g.fillStyle = "#593e374a";
          g.beginPath();
          g.ellipse(38, foot - 2, 14, 3, 0, 0, Math.PI * 2);
          g.fill();
          g.drawImage(im, 96, 0, 96, 96, 3, foot - 80, 80, 80);
        }
        if (!finished && playing) {
          const next = age >= round.end;
          modal.dataset.roundPhase =
            age < round.reveal ? "reveal" : next ? "pick" : "shuffle";
          if (next !== catOpen) {
            catOpen = next;
            scene
              .querySelectorAll("button")
              .forEach((b) => (b.disabled = !next));
            if (next)
              scene.querySelector("button")?.focus({ preventScroll: true });
          }
          if (age >= 0)
            answer(
              age < round.reveal
                ? "Nhìn xem Mướp trốn ở đâu…"
                : catOpen
                  ? "Mướp đang ở ô nào?"
                  : "Theo dõi chiếc giỏ!",
            );
        }
        const pieces = round
          .covers(Math.max(0, age))
          .sort((a, b) => a.depth - b.depth);
        for (const p of pieces) {
          const x = xAt(p.slot),
            dy = options.motion ? p.depth : 0;
          g.fillStyle = "#46352c54";
          g.beginPath();
          g.ellipse(x, feet + dy - 2, 35, 5, 0, 0, Math.PI * 2);
          g.fill();
          const marked = p.piece === round.first;
          if (marked && age < round.reveal && !finished) {
            drawSprite("props", x, feet + 1, 50, 1);
            const lift =
              1 - Math.min(1, Math.max(0, (age - round.reveal + 0.32) / 0.32));
            prop(0, 0, x, feet + dy - 49 * lift, 84);
          } else prop(0, 0, x, feet + dy - (marked && finished ? 41 : 0), 84);
        }
        if (finished) {
          const u = Math.min(1, (time - wonAt) / 1.15);
          drawSprite(
            "props",
            xAt(round.destination) * (1 - u) + 51 * u,
            feet * (1 - u) + 174 * u - Math.sin(Math.PI * u) * 31,
            Math.round(55 - 16 * u),
            u === 1 ? 1 : 2,
          );
        }
      } else if (id === "bin") {
        const push = options.motion ? Math.max(0, 1 - (time - pulseAt) * 5) : 0;
        const hand = art.get("helpers"),
          liftX = 237 + strength * 33;
        if (hand) {
          g.save();
          g.translate(2 * (liftX + 35), 0);
          g.scale(-1, 1);
          g.drawImage(
            hand,
            (strength < 0.92 && push > 0.18 ? 1 : 0) * 96,
            96,
            96,
            96,
            liftX - 25,
            107,
            120,
            130,
          );
          g.restore();
        }
        g.save();
        g.translate(218, 234);
        g.rotate(-(1 - strength) * 1.32 - push * 0.035);
        drawSprite("props", 25, 1, 128, 4);
        g.restore();
        prop(
          options.hero === "Trang" ? 2 : 1,
          strength > 0.83 ? 2 : strength > 0.36 ? 1 : 0,
          134 + strength * 53 + push * 2,
          238,
          142,
        );
        if (finished && time - wonAt < 0.7 && options.motion) {
          for (let j = 0; j < 7; j++) {
            const t = (time - wonAt) * 1.42;
            g.fillStyle = "#ded4b3";
            g.fillRect(
              310 + (j - 3) * t * 16,
              225 - 15 * Math.sin(t * Math.PI) + (j % 3),
              2,
              2,
            );
          }
        }
        if (push > 0.1) {
          g.strokeStyle = "#fbe4ac";
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.moveTo(180 + i * 6, 210);
            g.lineTo(169 + i * 5, 202 - i * 3);
            g.stroke();
          }
        }
      } else {
        const catchAge = time - lastCatch;
        const landing = catchAge < .72 || finished;
        const recast = !finished && catchAge >= .72 && catchAge < 1.08;
        const tension = pulseGood ? Math.max(0, 1 - (time - pulseAt) / .36) : 0;
        reeled += (strength - reeled) * (1 - Math.exp(-10 * dt));
        const pose = landing || recast ? 0 : tension > .12 ? 2 : 3;
        const wetX = 221 - 35 * reeled;
        const wetY = 182 + 12 * reeled + (options.motion ? Math.sin(time * 2.4) * 1.1 : 0);
        let floatX = wetX, floatTop = wetY;
        if (landing) {
          const u = Math.min(1, catchAge / .72);
          floatX = catchFromX + (146 - catchFromX) * u;
          floatTop = catchFromY + (200 - catchFromY) * u - 4 * u * (1 - u) * 39;
        } else if (recast) {
          const u = Math.min(1, (catchAge - .72) / .36);
          floatX = 146 + (wetX - 146) * u;
          floatTop = 200 + (wetY - 200) * u - 4 * u * (1 - u) * 19;
        } else {
          const phase = options.motion ? (time * .62) % 1 : .4;
          g.strokeStyle = "rgba(255,231,179," + (.66 * (1 - phase)) + ")";
          g.lineWidth = 1;
          g.beginPath();
          g.ellipse(floatX, wetY + 8, 4 + 10 * phase, 1 + 2 * phase, 0, 0, Math.PI * 2);
          g.stroke();
        }
        friend(5, pose, 115, 252, 104);
        fishingLine(g, pose, 115, 252, 104, floatX, floatTop, landing || recast ? 1 : 6 * (1 - tension));
        drawSprite("props", floatX, floatTop + 12, 12, 6);
        if (landing) {
          g.save();
          g.translate(floatX, floatTop + 11);
          g.strokeStyle = "#f5e1b9";
          g.lineWidth = .8;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, 5);
          g.stroke();
          g.translate(0, 5);
          g.rotate(.9);
          const [mouthX, mouthY] = mouths[visualFish];
          drawSprite("props", 45 * (.5 - mouthX / 128), 45 * (1 - mouthY / 128), 45, 8 + visualFish);
          g.restore();
        }
        const cx = 348,
          cy = 216,
          r = 69,
          angle = (v: number) => Math.PI * (1 + v),
          green = 0.16 - Math.min(fish, 2) * 0.023;
        g.fillStyle = "#172e3bdc";
        g.beginPath();
        g.arc(cx, cy, r + 12, Math.PI, 2 * Math.PI);
        g.fill();
        function arc(a: number, b: number, col: string) {
          g.strokeStyle = col;
          g.lineWidth = 12;
          g.beginPath();
          g.arc(cx, cy, r, angle(a), angle(b));
          g.stroke();
        }
        if (pulseGood && time - lastPull < 0.4 && lastPull > 0) {
          g.fillStyle = "#8df0b8";
          g.font = "bold 15px system-ui";
          g.textAlign = "center";
          g.fillText("Kéo trúng!", cx, cy - r - 23);
          g.strokeStyle = "#9dffd2";
          g.lineWidth = 2;
          g.beginPath();
          g.arc(cx, cy, r + 11, Math.PI, 2 * Math.PI);
          g.stroke();
        }
        arc(0, 1, "#8d7770");
        arc(0.54 - green, 0.54 + green, "#87e1ab");
        const a = angle(needle());
        g.strokeStyle = "#ffe4a2";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a) * (r + 4), cy + Math.sin(a) * (r + 4));
        g.stroke();
      }
      if (!rhythm && time - pulseAt < 0.18 && !pulseGood) {
        g.fillStyle = "#e2a05e24";
        g.fillRect(0, 0, 480, 270);
      }
    }
    function key(e: KeyboardEvent) {
      if (closed) return;
      if (e.code === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        close(finished);
        return;
      }
      if (!playing) return;
      const lane = dance
        ? ["ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight"].indexOf(e.code)
        : ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code);
      if (
        (id === "cat" && lane > 2) ||
        (["bin", "fish"].includes(id) ? e.code !== "Space" : lane < 0)
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) input(Math.max(0, lane));
    }
    window.addEventListener("keydown", key, {
      capture: true,
      signal: life.signal,
    });
    document.addEventListener(
      "visibilitychange",
      () => {
        if (!playing) return;
        if (document.hidden) {
          clockKey = "hidden";
          time = now() - origin;
          void ctx?.suspend();
        } else if (clockKey) {
          clockKey = "";
          void ctx?.resume();
          origin = now() - time;
        }
      },
      { signal: life.signal },
    );
    modal.dataset.state = "talk";
    talkBeforeJob(
      modal,
      id,
      options.hero,
      !!options.replay,
      options.fish ?? 0,
      () => {
        accepted = true;
        modal.dataset.state = "loading";
        answer("Đang mở cảnh…");
        if (options.audio && !ctx) {
          try {
            ctx = new AudioContext();
            void ctx.resume().catch(() => {});
          } catch {}
        }
        void start();
      },
      () => close(false),
      life.signal,
    );
    const files: Record<string, string> = {
      [id]: "scene-" + id,
      props: "scene-props",
    };
    if (id === "guitar") files.shore = "scene-fish";
    if (id === "cat" || id === "bin") {
      files.helpers = "scene-helpers";
      files.lift = "scene-lift";
    }
    if (id === "cat") files.cat = "scene-courtyard";
    if (id === "guitar" || id === "fish") files.company = "lake-company";
    if (dance)
      for (let i = 0; i < 4; i++) files["dancer" + i] = "venue-dance" + i;
    void Promise.all(
      Object.entries(files).map(async ([key, name]) =>
        art.set(key, await loadPainting(name)),
      ),
    )
      .then(() => {
        if (closed) return;
        loading = false;
        if (accepted) void start();
        paint();
      })
      .catch(() => {
        answer("Cảnh chưa tải được. Đóng rồi mở lại để thử.");
      });
  });
}
