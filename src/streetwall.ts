import { loadPainting } from "./assets";

type Frontage = { image: HTMLCanvasElement; added: number };
const prepared = new Map<string, Frontage>();
export const frontage = (id: string) => prepared.get(id);
// Fired clay tiles in evening light on the shop houses beside number 42.
const clay = [[125,67,56], [145,78,61], [159,88,66], [173,101,78], [192,129,93], [101,59,54]];

let crown: HTMLCanvasElement | undefined;
async function treeCrown() {
  const artwork = await loadPainting("venue-duongsach");
  if (crown) return crown;
  crown = document.createElement("canvas");
  crown.width = 324;
  crown.height = 110;
  const brush = crown.getContext("2d")!;
  brush.drawImage(artwork, 0, 0, 324, 110, 0, 0, 324, 110);
  // Blend the lower leaves into the painted branches instead of a rectangular seam.
  brush.globalCompositeOperation = "destination-in";
  const base = brush.createLinearGradient(0,72,0,110);
  base.addColorStop(0,"#000"); base.addColorStop(1,"transparent");
  brush.fillStyle = base; brush.fillRect(0,0,324,110);
  return crown;
}

// Extend only silhouettes that actually touch the top of the painted strip.
// Keep the original foot line and scale when compositing the resulting canvas.
export async function prepareFrontage(id: string) {
  const source = await loadPainting("streetwall-" + id);
  if (prepared.has(id)) return;
  const w = source.width, h = source.height, pad = Math.ceil(h * .55);
  const result = document.createElement("canvas");
  result.width = w;
  result.height = h + pad;
  const c = result.getContext("2d")!;
  // The Nguyễn Huệ strip has three rows of feathered alpha along the roofs.
  const join = id === "caphe42" ? 3 : 0;
  c.drawImage(source, 0, join, w, 1, 0, pad+join, w, 1);
  const pixels = c.getImageData(0,pad+join,w,1).data;
  c.clearRect(0,pad+join,w,1);
  const groves: {left:number; width:number}[] = [];
  const extended = c.createImageData(w,pad+join);
  let start = 0;
  for (let x = 0; x <= w; x++) {
    if (x < w && pixels[x*4+3] > 120) continue;
    const length = x-start;
    if (length > 6) {
      let green = 0;
      for (let i=start; i<x; i++) {
        const k=i*4;
        if (pixels[k+1] >= pixels[k]*.93 && pixels[k+1] > pixels[k+2]*1.35) green++;
      }
      if (green > length*.48) {
        groves.push({left:start,width:length});
      } else {
        // A shallow pitched roof with a lit fascia joins the masonry below.
        const tiled = id === "caphe42";
        const depthRoof=Math.max(3,Math.min(pad*(tiled ? .32 : .48),length*.115));
        for (let i=start;i<x;i++) {
          const run=Math.min(i-start+1,x-i);
          const rise=Math.round(Math.min(depthRoof,run*.56));
          const k=i*4;
          for(let d=1;d<=rise;d++){
            const target=((pad+join-d)*w+i)*4;
            const tone=d<3?1.02:d===rise?.87:.63+.09*((i%7===0||d%5===0)?1:0);
            if (tiled) {
              const row = Math.floor(d/4);
              const rib = (i + (row%2)*3) % 7;
              const swatch = d === rise || d === 1 ? 4 : d%4 === 0 ? 5 : rib < 2 ? 0 : 1 + (rib+row)%3;
              extended.data.set(clay[swatch],target);
            } else {
              for(let col=0;col<3;col++) extended.data[target+col]=pixels[k+col]*tone;
            }
            extended.data[target+3]=255;
          }
        }
      }
    }
    start=x+1;
  }
  c.putImageData(extended,0,0);
  c.drawImage(source, 0, pad);
  if (groves.length) {
    const leaves = await treeCrown();
    c.imageSmoothingEnabled = false;
    for (const grove of groves) {
      const count = Math.max(1, Math.round(grove.width/(h*1.65)));
      const interval = grove.width/count;
      for (let i=0;i<count;i++) {
        const left = Math.round(grove.left + i*interval - interval*.18);
        const spread = Math.ceil(interval*1.36);
        const rise = Math.min(pad,Math.max(9,Math.round(spread*(.24+.035*Math.sin(left)))));
        c.save();
        c.translate(left+(i%2 ? spread : 0),pad-rise);
        if (i%2) c.scale(-1,1);
        c.drawImage(leaves,0,0,spread,rise+Math.min(25,h*.16));
        c.restore();
      }
    }
  }
  prepared.set(id,{ image:result, added:pad });
}
