import mark from "../public/favicon.svg?raw";

const icon = new Image();
icon.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(mark);

export function brandPhoto(
  g: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const scale = width / 720;
  g.save();
  g.scale(scale, scale);
  const x = 12,
    y = Math.round(height / scale) - 37;
  g.fillStyle = "#20383e";
  g.fillRect(x, y, 104, 26);
  g.fillStyle = "#dda967";
  g.fillRect(x, y, 2, 26);
  if (icon.complete && icon.naturalWidth)
    g.drawImage(icon, x + 4, y + 3, 20, 20);
  g.textAlign = "left";
  g.fillStyle = "#ffebbc";
  g.font = "15px VT323, monospace";
  g.fillText("SÀI GÒN", x + 29, y + 12);
  g.fillStyle = "#eab678";
  g.font = "13px VT323, monospace";
  g.fillText("PIXEL CORE", x + 29, y + 22);
  g.restore();
}
