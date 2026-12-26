/**
 * The hero's dots, drawn by the graphics card (hero-stage.tsx). A wide screen has about six thousand
 * of them, and stamping each one with its own canvas call thirty times a second kept a processor
 * core half busy for as long as the hero was on screen. Here each dot's numbers go to the card once,
 * when it is born or sent to a new place, and one call draws them all: the card works out where each
 * is and how bright. The look is the same, dot for dot; the shader is the
 * arithmetic of `canvasPainter` below, which draws them where there is no WebGL.
 */
export interface Dot {
  /** Where it is across the page in the pattern before and in this one, -1 to 1. */
  u: number;
  v: number;
  /** Down the page, 0 to 1. */
  y: number;
  /** Its share of the glide it waits before it starts. */
  wait: number;
  /** When it was born, on the hero's own clock, ms, and how long it lasts. */
  born: number;
  life: number;
  size: number;
  pale: boolean;
}

export interface Frame {
  /** The hero's clock, ms. */
  clock: number;
  /** How far through the glide it is: 0 to 1, and beyond once it is over. */
  glide: number;
  width: number;
  height: number;
  dpr: number;
}

export interface DotSettings {
  peak: number;
  lag: number;
  clear: { readonly from: number; readonly to: number };
}

/** Slow away, slow to a stop (a quintic), so no dot starts or stops with a jerk. */
export const ease = (p: number) => {
  const x = Math.min(1, Math.max(0, p));
  return x * x * x * (x * (6 * x - 15) + 10);
};

/** The numbers each dot sends to the card. */
const EACH = 8;

const VERTEX = `
attribute vec4 place;
attribute vec4 life;
uniform float clock, glide, dpr, peak, lag, clearFrom, clearTo;
uniform vec2 page;
varying float alpha;
varying float pale;
float ease(float p) {
  float x = clamp(p, 0.0, 1.0);
  return x * x * x * (x * (6.0 * x - 15.0) + 10.0);
}
void main() {
  float age = clamp((clock - life.x) / life.y, 0.0, 1.0);
  float fade = sin(3.14159265 * age);
  float u = mix(place.x, place.y, ease((glide - place.w) / (1.0 - lag)));
  float y = place.z * page.y;
  float clear = min(1.0, (y - clearFrom) / (clearTo - clearFrom));
  pale = life.w;
  alpha = fade < 0.06 || clear <= 0.0 ? 0.0 : peak * fade * clear * (life.w > 0.5 ? 0.8 : 1.0);
  float x = page.x / 2.0 + u * page.x * 0.49;
  gl_Position = vec4(x / page.x * 2.0 - 1.0, 1.0 - y / page.y * 2.0, 0.0, 1.0);
  gl_PointSize = life.z * 2.0 * dpr;
}`;

const FRAGMENT = `
precision mediump float;
uniform sampler2D hue, light;
varying float alpha;
varying float pale;
void main() {
  if (alpha <= 0.0) discard;
  gl_FragColor = (pale > 0.5 ? texture2D(light, gl_PointCoord) : texture2D(hue, gl_PointCoord)) * alpha;
}`;

/**
 * Draws the dots on a canvas, or undefined where the browser has no card to give it. The card first has
 * to make its program, which takes some phones a second or two, and asking whether it worked holds up
 * the whole page until it is made. So this gives back something to ask later: `ready` never waits, and
 * `painter` is quick once it is true.
 */
export function dotPainter(canvas: HTMLCanvasElement, settings: DotSettings) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    // A background: it never asks for the faster, hungrier card, and does without rather than have
    // the processor pretend to be one, which is slower than stamping the dots.
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return undefined;
  const shader = (kind: number, source: string) => {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  };
  const program = gl.createProgram()!;
  shader(gl.VERTEX_SHADER, VERTEX);
  shader(gl.FRAGMENT_SHADER, FRAGMENT);
  gl.linkProgram(program);
  // Where a browser cannot say, it is taken to be ready, and `painter` waits for it.
  const later = gl.getExtension("KHR_parallel_shader_compile") as {
    COMPLETION_STATUS_KHR: number;
  } | null;
  return {
    ready: () => !later || Boolean(gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)),
    painter: () => paintWith(gl, program, canvas, settings),
  };
}

function paintWith(
  gl: WebGLRenderingContext,
  program: WebGLProgram,
  canvas: HTMLCanvasElement,
  settings: DotSettings,
) {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
  gl.useProgram(program);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const where = {
    clock: at("clock"),
    glide: at("glide"),
    dpr: at("dpr"),
    page: at("page"),
  };
  gl.uniform1f(at("peak"), settings.peak);
  gl.uniform1f(at("lag"), settings.lag);
  gl.uniform1f(at("clearFrom"), settings.clear.from);
  gl.uniform1f(at("clearTo"), settings.clear.to);
  gl.uniform1i(at("hue"), 0);
  gl.uniform1i(at("light"), 1);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (const [i, name] of ["place", "life"].entries()) {
    const a = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 4, gl.FLOAT, false, EACH * 4, i * 16);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const unit of [gl.TEXTURE0, gl.TEXTURE1]) {
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  let count = 0;
  const numbers = (d: Dot) => [d.u, d.v, d.y, d.wait, d.born, d.life, d.size, d.pale ? 1 : 0];
  return {
    /** How long between drawings while the pattern rests, ms. */
    restMs: 0,
    /** The two stamps: the pattern's colour, and the few pale dots. */
    stamps(hue: HTMLCanvasElement, light?: HTMLCanvasElement) {
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hue);
      if (!light) return;
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, light);
    },
    /** Every dot, when they are first made or all sent to a new pattern. */
    all(dots: readonly Dot[]) {
      count = dots.length;
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dots.flatMap(numbers)), gl.DYNAMIC_DRAW);
    },
    /** One dot, born again in its own place in the list. */
    one(i: number, d: Dot) {
      gl.bufferSubData(gl.ARRAY_BUFFER, i * EACH * 4, new Float32Array(numbers(d)));
    },
    draw(f: Frame) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(where.clock, f.clock);
      gl.uniform1f(where.glide, f.glide);
      gl.uniform1f(where.dpr, f.dpr);
      gl.uniform2f(where.page, f.width, f.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
    },
  };
}

/** The same dots stamped one by one, for a browser with no graphics card to give it. */
export function canvasPainter(canvas: HTMLCanvasElement, { peak, lag, clear }: DotSettings) {
  const g = canvas.getContext("2d");
  if (!g) return undefined;
  let dots: readonly Dot[] = [];
  let hue: CanvasImageSource | undefined;
  let light: CanvasImageSource | undefined;
  return {
    // While the pattern rests a dot only fades, over nine seconds or more: twelve drawings a second
    // look the same as thirty and cost less than half.
    restMs: 1000 / 12,
    stamps(colour: HTMLCanvasElement, pale?: HTMLCanvasElement) {
      hue = colour;
      light = pale ?? light;
    },
    /** Kept by reference: a dot born again is already in the list. */
    all(list: readonly Dot[]) {
      dots = list;
    },
    one(i: number, d: Dot) {
      void i;
      void d;
    },
    draw({ clock, glide, width, height, dpr }: Frame) {
      if (!hue || !light) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, width, height);
      for (const d of dots) {
        const fade = Math.sin(Math.PI * Math.min(1, (clock - d.born) / d.life));
        if (fade < 0.06) continue;
        const u = d.u + (d.v - d.u) * ease((glide - d.wait) / (1 - lag));
        const s = d.size * 2;
        const y = d.y * height;
        // Nothing behind the header, then more until the pattern is whole.
        const clearing = Math.min(1, (y - clear.from) / (clear.to - clear.from));
        if (clearing <= 0) continue;
        g.globalAlpha = peak * fade * clearing * (d.pale ? 0.8 : 1);
        g.drawImage(d.pale ? light : hue, width / 2 + u * width * 0.49 - s / 2, y - s / 2, s, s);
      }
      g.globalAlpha = 1;
    },
  };
}
