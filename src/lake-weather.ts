// The shoreline, swing, hammock, palms and pier remain opaque to both layers.
type SkyOrWater = { day: HTMLCanvasElement; night: HTMLCanvasElement };
function cut(source: CanvasImageSource, mask: HTMLCanvasElement) {
  const layer = document.createElement("canvas");
  layer.width = 1000;
  layer.height = 400;
  const g = layer.getContext("2d")!;
  g.drawImage(source, 0, 0, 1000, 400);
  g.globalCompositeOperation = "destination-in";
  g.drawImage(mask, 0, 0);
  return layer;
}
export function lakeWeather(day: HTMLImageElement, night: HTMLCanvasElement) {
  const mask = document.createElement("canvas");
  mask.width = 1000;
  mask.height = 400;
  const g = mask.getContext("2d")!;
  g.beginPath();
  g.moveTo(276, 227);
  g.lineTo(625, 227);
  g.lineTo(621, 268);
  g.lineTo(580, 276);
  g.lineTo(563, 290);
  g.lineTo(478, 302);
  g.lineTo(336, 307);
  g.lineTo(289, 302);
  g.lineTo(280, 283);
  g.closePath();
  g.fill();
  const water: SkyOrWater = { day: cut(day, mask), night: cut(night, mask) };
  g.clearRect(0, 0, 1000, 400);
  // Sky openings between palm crowns. Feather edges over the distant cloud bank.
  const glow = g.createRadialGradient(423, 123, 30, 425, 122, 175);
  glow.addColorStop(0, "white");
  glow.addColorStop(1, "transparent");
  g.fillStyle = glow;
  g.fillRect(265, 78, 335, 84);
  const sky: SkyOrWater = { day: cut(day, mask), night: cut(night, mask) };
  return (ctx: CanvasRenderingContext2D, time: number, dark: number) => {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const [key, opacity] of [
      ["day", 1 - dark],
      ["night", dark],
    ] as const) {
      if (opacity < 0.015) continue;
      ctx.globalAlpha = opacity;
      const skyShift = Math.round(Math.sin(time * 0.13) * 7);
      ctx.drawImage(sky[key], 265, 78, 335, 84, 265 + skyShift, 78, 335, 84);
      for (let y = 229; y < 307; y += 2) {
        const depth = (y - 227) / 80;
        const swell =
          Math.sin(y * 0.34 - time * 1.8) +
          0.6 * Math.cos(y * 0.63 + time * 1.2);
        const shift = Math.round(swell * (1 + depth * 2.1));
        ctx.drawImage(water[key], 272, y, 360, 2, 272 + shift, y, 360, 2);
      }
    }
    for (let k = 0; k < 22; k++) {
      const row = k * 3.1,
        spread = 8 + row * 0.55;
      const x = 396 + Math.sin(k * 4.72 + time * 0.65) * spread;
      ctx.globalAlpha = 0.09 + 0.12 * (1 + Math.cos(k + time * 2)) * 0.5;
      ctx.fillStyle = dark > 0.5 ? "#b2ccf2" : "#ffe5a6";
      ctx.fillRect(
        Math.round(x),
        Math.round(231 + row),
        3 + Math.round(row * 0.17),
        1,
      );
    }
    ctx.restore();
  };
}
