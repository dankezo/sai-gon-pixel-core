/** The host owns progression. Closing a menu cannot silently complete a meal. */
export function openDining(
  container: HTMLElement,
  foodId: string,
  onFinish: () => void,
  options: { muted?: boolean } = {},
): () => void {
  if (!/^food-[0-4]-[01]$/.test(foodId))
    throw new Error("Mã món ăn không hợp lệ");
  const root = document.createElement("section");
  root.className = "dining-scene";
  const picture = document.createElement("div");
  picture.className = "dining-picture";
  const poster = document.createElement("img");
  poster.alt = "";
  const packed = window as Window & {
    saigonDining?: Record<string, string>;
    saigonDishPosters?: Record<string, string>;
  };
  poster.src =
    packed.saigonDishPosters?.[foodId] ??
    new URL("art/dining/" + foodId + ".webp", document.baseURI).href;
  const video = document.createElement("video");
  video.playsInline = true;
  video.muted = options.muted ?? false;
  video.preload = "auto";
  video.tabIndex = -1;
  video.setAttribute(
    "aria-label",
    "Cảnh thưởng thức món ăn ở góc nhìn người chơi",
  );
  Object.assign(video.style, {
    display: "block",
    width: "100%",
    maxHeight: "min(54dvh, 440px)",
    aspectRatio: "16 / 9",
    objectFit: "contain",
    opacity: "0",
    transition: "opacity 420ms ease-out",
    background: "transparent",
    imageRendering: "pixelated",
    position: "absolute",
    inset: "0",
    height: "100%",
  });
  video.poster = poster.src;
  video.src =
    packed.saigonDining?.[foodId] ??
    new URL("art/dining/" + foodId + ".mp4", document.baseURI).href;
  const controls = document.createElement("div");
  controls.className = "actions";
  const play = document.createElement("button");
  play.type = "button";
  play.textContent = "Phát cảnh";
  play.hidden = true;
  const skip = document.createElement("button");
  skip.type = "button";
  skip.textContent = "Bỏ qua cảnh";
  const error = document.createElement("p");
  error.setAttribute("role", "status");
  error.hidden = true;
  let closed = false;
  const teardown = () => {
    if (closed) return;
    closed = true;
    video.onended = video.onerror = null;
    video.pause();
    video.removeAttribute("src");
    video.load();
    root.remove();
  };
  const finish = () => {
    if (closed) return;
    teardown();
    onFinish();
  };
  function start() {
    if (closed) return;
    void video
      .play()
      .then(() => {
        play.hidden = true;
      })
      .catch(() => {
        if (!closed && !video.error) play.hidden = false;
      });
  }
  const reveal = () => {
    if (!closed) video.style.opacity = "1";
  };
  video.addEventListener(
    "playing",
    () => {
      if ("requestVideoFrameCallback" in video)
        video.requestVideoFrameCallback(reveal);
      else reveal();
    },
    { once: true },
  );
  video.onended = finish;
  video.onerror = () => {
    if (closed) return;
    error.hidden = false;
    error.textContent =
      "Chưa tải được đoạn phim. Bạn có thể thử lại hoặc bỏ qua.";
    play.textContent = "Thử lại";
    play.hidden = false;
  };
  play.onclick = () => {
    error.hidden = true;
    if (video.error) video.load();
    start();
  };
  skip.onclick = finish;
  controls.append(play, skip);
  picture.append(poster, video);
  root.append(picture, error, controls);
  container.append(root);
  start();
  return teardown;
}
