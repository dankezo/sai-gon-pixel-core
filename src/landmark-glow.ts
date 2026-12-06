const masks = new WeakMap<
  HTMLImageElement | HTMLCanvasElement,
  HTMLCanvasElement
>();
export function lightLandmark(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
  strength: number,
  time: number,
) {
  if (strength <= 0) return;
  let tint = masks.get(image);
  if (!tint) {
    tint = document.createElement("canvas");
    const scale = Math.min(1, 420 / Math.max(image.width, image.height));
    tint.width = Math.max(1, Math.round(image.width * scale));
    tint.height = Math.max(1, Math.round(image.height * scale));
    const g = tint.getContext("2d")!;
    g.drawImage(image, 0, 0, tint.width, tint.height);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "#ffe594";
    g.fillRect(0, 0, tint.width, tint.height);
    masks.set(image, tint);
  }
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = strength * (0.19 + 0.045 * Math.cos(time * 2.5));
  ctx.drawImage(tint, x, y, w, h);
  ctx.restore();
}
