type Surface = HTMLCanvasElement | HTMLImageElement;
type Pass = {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  program: WebGLProgram;
  colour: WebGLTexture;
  material: WebGLTexture;
  white: WebGLTexture;
  cache: WeakMap<Surface, WebGLTexture>;
  sizes: WeakMap<WebGLTexture, [number, number]>;
  locations: Record<string, WebGLUniformLocation | null>;
};
let instance: Pass | null | undefined;
const vertex = `#version 300 es
const vec2 p[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));
out vec2 uv;
void main(){vec2 pos=p[gl_VertexID];gl_Position=vec4(pos,0.,1.);uv=vec2(pos.x*.5+.5,.5-pos.y*.5);}`;
const fragment = `#version 300 es
precision highp float;
uniform sampler2D colour, material;
uniform float moving, actor, time, light, night, evening, streetX, nearFeet;
uniform vec2 gameSize, texel;
in vec2 uv;
out vec4 pixel;
float luma(vec3 v){return dot(v,vec3(.25,.55,.20));}
void main(){
 vec4 paint=texture(colour,uv);
 if(paint.a<.003){pixel=vec4(0.);return;}
 vec4 m=texture(material,uv);
 float x=uv.x*gameSize.x, y=uv.y*gameSize.y;
 float groundRay=streetX+x-(gameSize.y-y)*.37;
 float leaf=.5+.5*sin(groundRay*.052+time*.8)*cos(groundRay*.125+time*.64);
 float shaft=pow(.5+.5*cos(groundRay*.022+time*.29),3.);
 float local=exp(-abs(x-actor)/(moving>.5?25.:48.));
 float left=luma(texture(colour,uv-vec2(texel.x,0.)).rgb);
 float top=luma(texture(colour,uv-vec2(0.,texel.y)).rgb);
 float relief=clamp(luma(paint.rgb)-top,-.3,.3);
 float lip=moving>.5?relief:m.r*.65-m.b*.55;
 float exposure=moving>.5?texture(material,vec2(clamp((x-(nearFeet-y)*.12)/gameSize.x,0.,1.),.5)).r:light;
 float dark=(1.-exposure)*.36+(1.-shaft)*.068;
 vec3 cold=mix(vec3(.49,.64,.83),vec3(.25,.43,.82),night);
 vec3 rgb=paint.rgb*mix(vec3(1.),cold,dark*(.62+.38*leaf));
 vec3 sun=mix(vec3(1.,.83,.55),vec3(.99,.66,.36),evening);
 float rim=max(0.,lip)*(shaft*.27+.04)+max(0.,luma(paint.rgb)-left)*.08;
 rgb+=sun*rim*exposure+(sun-vec3(.58,.61,.66))*(shaft*leaf*.08);
 float attenuation=exp(-abs(nearFeet-y)/max(24.,gameSize.y*.4));
 // A passing person breaks the warm spill at street level; the diffuse
 // bounce changes side as they go past each material sample.
 rgb-=rgb*local*attenuation*(moving>.5?.045:.115);
 rgb+=sun*local*max(lip,0.)*.14;
 float window=moving>.5?0.:m.g;
 float cadence=.75+.25*sin(time*.67+floor(x/9.)*1.43);
 rgb+=sun*window*(.035+night*.29+evening*.11)*cadence;
 pixel=vec4(clamp(rgb,0.,1.),paint.a);
}`;

function initialize(): Pass | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    failIfMajorPerformanceCaveat: true,
    premultipliedAlpha: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const locations: Pass["locations"] = {};
  for (const name of [
    "colour",
    "material",
    "moving",
    "actor",
    "time",
    "light",
    "night",
    "evening",
    "streetX",
    "nearFeet",
    "gameSize",
    "texel",
  ])
    locations[name] = gl.getUniformLocation(program, name);
  gl.uniform1i(locations.colour, 0);
  gl.uniform1i(locations.material, 1);
  const make = () => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    return tex;
  };
  const colour = make(),
    material = make(),
    white = make();
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([0, 0, 0, 255]),
  );
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    instance = null;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    instance = undefined;
  });
  return {
    gl,
    canvas,
    program,
    colour,
    material,
    white,
    locations,
    cache: new WeakMap(),
    sizes: new WeakMap(),
  };
}

export const useCanvasLighting = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

// Draws to an isolated GPU canvas, then composites its transparent result in
// one pass without changing the collision lane, sprites or 2D transforms.
export function lightPass(
  target: CanvasRenderingContext2D,
  source: Surface,
  mask: Surface | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  streetX: number,
  actorX: number,
  ground: number,
  ch: number,
  t: number,
  light: number,
  replace = false,
) {
  if (useCanvasLighting) return false;
  if (instance === undefined) instance = initialize();
  if (!instance || w < 1 || h < 1) return false;
  const { gl, canvas, locations: loc, cache } = instance;
  const width = Math.ceil(w),
    height = Math.ceil(h);
  // Never rescale the WebGL default framebuffer when alternating a facade
  // and a character pass. The 2D consumer takes only the active viewport.
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;
  const bind = (unit: number, img: Surface | undefined, update: boolean) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    if (!img) {
      gl.bindTexture(gl.TEXTURE_2D, instance!.white);
      return;
    }
    let tex = update
      ? unit === 0
        ? instance!.colour
        : instance!.material
      : cache.get(img);
    if (tex && !update) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      return;
    }
    if (!tex) {
      tex = gl.createTexture()!;
      cache.set(img, tex);
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const size = instance!.sizes.get(tex);
    if (!size) {
      for (const p of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    }
    if (size && size[0] === img.width && size[1] === img.height) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      instance!.sizes.set(tex, [img.width, img.height]);
    }
  };
  bind(0, source, replace);
  bind(1, mask, replace);
  for (const [key, value] of Object.entries({
    moving: replace ? 1 : 0,
    actor: actorX - x,
    time: t,
    light,
    night: ch === 2 ? 1 : 0,
    evening: ch === 1 || ch === 4 ? 1 : 0,
    streetX,
    nearFeet: ground - y,
  })) {
    gl.uniform1f(loc[key], value);
  }
  gl.uniform2f(loc.gameSize, w, h);
  gl.uniform2f(loc.texel, 1 / source.width, 1 / source.height);
  gl.viewport(0, 0, width, height);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (replace) target.clearRect(x, y, w, h);
  target.drawImage(
    canvas,
    0,
    canvas.height - height,
    width,
    height,
    x,
    y,
    w,
    h,
  );
  return true;
}
