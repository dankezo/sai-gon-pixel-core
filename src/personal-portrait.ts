const files = [
  "segment.js",
  "ort.wasm.min.js",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
  "selfie.onnx",
];
type PortableWindow = Window & { saigonPortraitFiles?: Record<string, string> };
function canvas(w: number, h: number) {
  const sheet = document.createElement("canvas");
  sheet.width = w;
  sheet.height = h;
  return sheet;
}

async function segment(
  pixels: Uint8ClampedArray,
  signal: AbortSignal,
): Promise<Uint8ClampedArray> {
  const embedded = (window as PortableWindow).saigonPortraitFiles;
  const urls: Record<string, string> = {};
  let worker: Worker | undefined;
  try {
    for (const file of files) {
      signal.throwIfAborted();
      if (embedded) {
        const type = file.endsWith(".wasm")
          ? "application/wasm"
          : file.endsWith(".onnx")
            ? "application/octet-stream"
            : "text/javascript";
        urls[file] =
          file === "segment.js"
            ? URL.createObjectURL(new Blob([atob(embedded[file])], { type }))
            : "data:" + type + ";base64," + embedded[file];
      } else
        urls[file] = new URL("portrait-engine/" + file, document.baseURI).href;
    }
    const thread = (worker = new Worker(urls["segment.js"]));
    return await new Promise<Uint8ClampedArray>((resolve, reject) => {
      const stop = () => reject(new DOMException("Đã hủy", "AbortError"));
      signal.addEventListener("abort", stop, { once: true });
      thread.onerror = (e) => reject(new Error(e.message));
      thread.onmessage = (e) => {
        signal.removeEventListener("abort", stop);
        if (e.data.error) reject(new Error(e.data.error));
        else resolve(e.data.mask);
      };
      thread.postMessage({ files: urls, pixels }, [pixels.buffer]);
    });
  } finally {
    worker?.terminate();
    if (embedded && urls["segment.js"]) URL.revokeObjectURL(urls["segment.js"]);
  }
}

// Split the subject's own colours. Large areas of sky or wall have already been removed.
function reducePalette(data: Uint8ClampedArray) {
  type ColourBin = { rgb: number[]; weight: number };
  const buckets = new Map<number, ColourBin>();
  function keyAt(i: number) {
    return (
      ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3)
    );
  }
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const key = keyAt(i),
      bin = buckets.get(key);
    if (bin) bin.weight++;
    else
      buckets.set(key, { rgb: [data[i], data[i + 1], data[i + 2]], weight: 1 });
  }
  function group(colours: ColourBin[]) {
    const low = [255, 255, 255],
      high = [0, 0, 0];
    let weight = 0;
    for (const c of colours) {
      weight += c.weight;
      for (let k = 0; k < 3; k++) {
        low[k] = Math.min(low[k], c.rgb[k]);
        high[k] = Math.max(high[k], c.rgb[k]);
      }
    }
    const spans = high.map((value, k) => (value - low[k]) * [1, 1.13, 0.82][k]);
    const range = Math.max(...spans);
    return {
      colours,
      weight,
      axis: spans.indexOf(range),
      score: range * Math.sqrt(weight),
    };
  }
  const groups = [group(Array.from(buckets.values()))];
  while (groups.length < 40) {
    groups.sort((a, b) => b.score - a.score);
    const { colours, axis, weight, score } = groups[0];
    if (score === 0) break;
    colours.sort((a, b) => a.rgb[axis] - b.rgb[axis]);
    let cut = 0,
      sum = 0;
    while (cut < colours.length - 1 && sum < weight / 2)
      sum += colours[cut++].weight;
    groups.splice(
      0,
      1,
      group(colours.slice(0, cut)),
      group(colours.slice(cut)),
    );
  }
  const palette = groups.map(({ colours, weight }) =>
    [0, 1, 2].map((k) =>
      Math.round(
        colours.reduce((sum, c) => sum + c.rgb[k] * c.weight, 0) / weight,
      ),
    ),
  );
  // Pick the nearest merged colour once per occupied bin to avoid visible split boundaries.
  const lookup = new Map<number, number[]>();
  for (const [key, { rgb }] of buckets) {
    let best = palette[0],
      distance = Infinity;
    for (const c of palette) {
      const d =
        (c[0] - rgb[0]) ** 2 +
        1.3 * (c[1] - rgb[1]) ** 2 +
        0.8 * (c[2] - rgb[2]) ** 2;
      if (d < distance) {
        distance = d;
        best = c;
      }
    }
    lookup.set(key, best);
  }
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3]) data.set(lookup.get(keyAt(i))!, i);
}

async function cutout(file: File, signal: AbortSignal) {
  const url = URL.createObjectURL(file),
    image = new Image();
  try {
    image.src = url;
    await image.decode();
    signal.throwIfAborted();
    const probe = canvas(256, 256),
      ctx = probe.getContext("2d")!;
    ctx.drawImage(image, 0, 0, 256, 256);
    const mask = await segment(ctx.getImageData(0, 0, 256, 256).data, signal);
    const scale = Math.min(1, 160 / Math.max(image.width, image.height));
    const w = Math.max(1, Math.round(image.width * scale)),
      h = Math.max(1, Math.round(image.height * scale));
    const out = canvas(w, h),
      g = out.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(image, 0, 0, w, h);
    const rgba = g.getImageData(0, 0, w, h),
      data = rgba.data;
    let left = w,
      top = h,
      right = -1,
      bottom = -1,
      count = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const mx = Math.floor(((x + 0.5) * 256) / w),
          my = Math.floor(((y + 0.5) * 256) / h);
        const alpha = mask[my * 256 + mx];
        if (alpha < 125 || data[i + 3] < 100) {
          data[i + 3] = 0;
          continue;
        }
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
        count++;
        // Three tone channels stay independent to preserve skin and clothing hues.
        const ink =
          x > 0 &&
          y > 0 &&
          Math.min(
            mask[my * 256 + Math.max(0, mx - 2)],
            mask[Math.max(0, my - 2) * 256 + mx],
          ) < 125;
        for (let c = 0; c < 3; c++) {
          const light = (data[i + c] - 116) * 1.07 + 116;
          data[i + c] = Math.round((ink ? light * 0.57 : light) / 14) * 14;
        }
        data[i + 3] = 255;
      }
    if (count < w * h * 0.025 || bottom - top < 8) throw new Error("no-person");
    reducePalette(data);
    g.putImageData(rgba, 0, 0);
    const cropped = canvas(right - left + 1, bottom - top + 1);
    cropped.getContext("2d")!.drawImage(out, -left, -top);
    return cropped;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function personalPortrait(
  change: (portrait: HTMLCanvasElement | null) => void,
  busy: (value: boolean) => void,
  shutter: () => void,
) {
  const box = document.createElement("div"),
    choose = document.createElement("button");
  const input = document.createElement("input"),
    reset = document.createElement("button");
  const status = document.createElement("span");
  box.className = "portrait-picker";
  choose.type = reset.type = "button";
  input.type = "file";
  input.accept = "image/*";
  input.hidden = true;
  choose.textContent = "Ảnh của bạn";
  reset.textContent = "Nhân vật";
  reset.setAttribute("aria-label", "Dùng nhân vật");
  reset.hidden = true;
  status.setAttribute("role", "status");
  const sources = document.createElement("dialog");
  sources.className = "portrait-sources";
  sources.setAttribute("aria-label", "Chọn ảnh chân dung");
  const title = document.createElement("h3");
  title.textContent = "Thêm chân dung";
  const privacy = document.createElement("p");
  privacy.textContent = "Ảnh gốc ở trên máy của bạn. Album trong trình duyệt chỉ lưu ảnh đã ghép.";
  const message = document.createElement("p");
  message.setAttribute("role", "status");
  const video = document.createElement("video");
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;
  video.hidden = true;
  const controls = document.createElement("div");
  function option(label: string, action: () => void) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.onclick = action;
    controls.append(button);
    return button;
  }
  let stream: MediaStream | undefined, session = 0;
  const stopStream = () => {
    session++;
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    video.srcObject = null;
    video.hidden = true;
  };
  function dismiss() {
    stopStream();
    if (sources.open) sources.close();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", dismiss);
  }
  const onVisibility = () => { if (document.hidden) dismiss(); };
  const camera = option("Mở camera", async () => {
    stopStream();
    const current = session;
    camera.disabled = true;
    message.textContent = "Cho phép dùng camera trước để chụp chân dung.";
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("unavailable");
      const media = await navigator.mediaDevices.getUserMedia({audio:false, video:{facingMode:"user",width:{ideal:800},height:{ideal:800}}});
      if (session !== current || !sources.open) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      stream = media;
      video.srcObject = media;
      video.hidden = false;
      await video.play();
      if (session !== current) return;
      take.hidden = false;
      camera.hidden = true;
      message.textContent = "Nhìn vào ống kính rồi bấm Chụp.";
      take.focus();
    } catch (error) {
      if (session !== current) return;
      stopStream();
      message.textContent = error instanceof DOMException && error.name === "NotAllowedError"
        ? "Quyền camera chưa được cấp. Bạn có thể chọn ảnh có sẵn."
        : "Chưa mở được camera. Hãy chọn ảnh có sẵn hoặc thử lại.";
    } finally { if (session === current || !stream) camera.disabled = false; }
  });
  const take = option("Chụp", () => {
    if (!video.videoWidth || !stream) return;
    shutter();
    const frame = document.createElement("canvas");
    frame.width = video.videoWidth; frame.height = video.videoHeight;
    const ctx = frame.getContext("2d")!;
    ctx.translate(frame.width,0); ctx.scale(-1,1);
    ctx.drawImage(video,0,0);
    dismiss();
    const token = session;
    busy(true);
    frame.toBlob(blob => {
      if (token !== session || !box.isConnected) return;
      if (!blob) {busy(false); status.textContent = "Chưa lấy được khung hình. Hãy thử lại."; return;}
      void useFile(new File([blob], "chan-dung.jpg", {type:"image/jpeg"}));
    }, "image/jpeg", .92);
  });
  option("Chọn ảnh", () => { dismiss(); input.click(); });
  const back = option("×", dismiss);
  back.className = "source-close";
  back.setAttribute("aria-label", "Quay lại");
  sources.append(title,back,privacy,video,message,controls);
  sources.addEventListener("cancel", event => {event.preventDefault(); dismiss();});
  sources.addEventListener("keydown", event => event.stopPropagation());
  choose.onclick = () => {
    if (sources.open) return;
    take.hidden = true; camera.hidden = false; camera.disabled = false;
    message.textContent = "";
    sources.showModal();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", dismiss);
  };
  let controller: AbortController | undefined;
  function cancel() {
    dismiss();
    controller?.abort();
    controller = undefined;
  }
  reset.onclick = () => {
    cancel();
    input.value = "";
    change(null);
    busy(false);
    choose.disabled = false;
    status.textContent = "";
    reset.hidden = true;
  };
  async function useFile(file: File) {
    cancel();
    const task = (controller = new AbortController());
    status.textContent = "";
    choose.disabled = true;
    busy(true);
    reset.hidden = false;
    try {
      const result = await cutout(file, task.signal);
      if (task.signal.aborted) return;
      change(result);
      status.textContent = "";
    } catch (e) {
      if (!task.signal.aborted)
        status.textContent =
          e instanceof Error && e.message === "no-person"
            ? "Chưa thấy người. Thử ảnh sáng, rõ mặt nhé."
            : "Chưa xử lý được ảnh. Chọn ảnh khác để thử lại.";
    } finally {
      if (controller === task) {
        busy(false);
        choose.disabled = false;
        input.value = "";
      }
    }
  };
  input.onchange = () => { const file=input.files?.[0]; if (file) void useFile(file); };
  box.append(choose, input, reset, status, sources);
  return { box, cancel };
}
