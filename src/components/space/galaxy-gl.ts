import { makeGalaxy } from "@/lib/space/galaxy";

/**
 * A spiral galaxy in raw WebGL, no library. Particles are seeded once into a static buffer; the vertex
 * shader spins them, so each frame the CPU only sets three uniforms and issues one draw call.
 */

const VERT = `
attribute vec4 aData; // radius, angle, height, colour mix
uniform float uTime;
uniform float uCollapse;
uniform float uDim;
uniform vec2 uScale;
uniform float uPx;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float r0 = aData.x;
  float r = r0 * (1.0 - 0.94 * uCollapse);
  // inner stars turn faster; collapsing winds the arms tighter
  float ang = aData.y + uTime * (1.35 - r0 * 0.75) + uCollapse * 4.0 * (1.0 - r0);
  vec3 p = vec3(cos(ang) * r, aData.z, sin(ang) * r);
  // tilt the disc toward us, then lay it on a diagonal like the fest intro
  float ct = cos(0.45), st = sin(0.45);
  vec3 q = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);
  float persp = 1.0 / (1.55 - q.z * 0.55);
  vec2 s = q.xy * persp;
  float cr = cos(-0.5), sr = sin(-0.5);
  s = vec2(s.x * cr - s.y * sr, s.x * sr + s.y * cr);
  gl_Position = vec4(s * uScale, 0.0, 1.0);
  float core = 1.0 - smoothstep(0.0, 0.18, r0);
  gl_PointSize = uPx * (1.5 + core * 1.2 + (1.0 - r0) * 0.8) * persp;
  // champagne core, a violet seam, ion-blue arms
  vec3 gold = vec3(0.953, 0.851, 0.643);
  vec3 violet = vec3(0.706, 0.549, 1.0);
  vec3 blue = vec3(0.498, 0.659, 1.0);
  float m = aData.w;
  vColor = m < 0.5 ? mix(gold, violet, m * 2.0 * 0.35) : mix(mix(gold, violet, 0.35), blue, (m - 0.5) * 2.0);
  float twinkle = 0.7 + 0.3 * sin(uTime * 2.3 + aData.y * 17.0);
  vAlpha = (0.42 + 0.3 * (1.0 - r0) - 0.2 * core) * twinkle * uDim * (1.0 + uCollapse * 1.2) * (1.0 - 0.92 * smoothstep(0.7, 1.0, uCollapse));
}`;

const FRAG = `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a *= a;
  gl_FragColor = vec4(vColor * a * vAlpha, a * vAlpha);
}`;

export type GalaxyHandle = { stop(): void; resize(): void; pause(paused: boolean): void };

export function startGalaxy(
  canvas: HTMLCanvasElement,
  opts: { count: number; seed?: number; speed: number; dim?: number; collapse?: () => number; onFail?: () => void },
): GalaxyHandle | null {
  const attrs: WebGLContextAttributes = { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power", premultipliedAlpha: true };
  const gl = (canvas.getContext("webgl2", attrs) ?? canvas.getContext("webgl", attrs)) as WebGLRenderingContext | null;
  if (!gl) return null;

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = shader(gl.VERTEX_SHADER, VERT);
  const fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, makeGalaxy(opts.count, opts.seed ?? 2027), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "aData");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);

  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uTime = u("uTime"), uCollapse = u("uCollapse"), uDim = u("uDim"), uScale = u("uScale"), uPx = u("uPx");
  gl.uniform1f(uDim, opts.dim ?? 1);
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE); // additive: overlapping stars brighten the core
  gl.clearColor(0, 0, 0, 0);

  const rate = (Math.PI * 2) / Math.max(1, opts.speed); // radians per second
  let frame = 0;
  let paused = false;
  let stopped = false;
  let last = performance.now();
  let t = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    const R = 0.78 * Math.min(w, h);
    gl.uniform2f(uScale, (R / w) * 2, (R / h) * 2);
    gl.uniform1f(uPx, Math.max(2, 3 * dpr * Math.min(1.4, Math.min(w, h) / (700 * dpr))));
  };

  const draw = (now: number) => {
    frame = 0;
    if (stopped || paused) return;
    t += Math.min(0.05, (now - last) / 1000) * rate;
    last = now;
    gl.uniform1f(uTime, t);
    gl.uniform1f(uCollapse, opts.collapse ? Math.min(1, Math.max(0, opts.collapse())) : 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, opts.count);
    frame = requestAnimationFrame(draw);
  };

  const lost = (e: Event) => {
    e.preventDefault();
    stopped = true;
    cancelAnimationFrame(frame);
    opts.onFail?.();
  };
  canvas.addEventListener("webglcontextlost", lost);

  resize();
  frame = requestAnimationFrame(draw);

  return {
    resize,
    pause(p) {
      if (p === paused || stopped) return;
      paused = p;
      if (!p) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      } else cancelAnimationFrame(frame);
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      // no loseContext(): the same canvas can be started again (React remounts), and a lost context
      // would leave it dead
    },
  };
}
