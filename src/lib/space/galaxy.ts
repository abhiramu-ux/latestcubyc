/** Seeds the galaxy once; the GPU animates it. 4 floats per particle: radius, angle, height, colour mix. */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rand: () => number) {
  // Box-Muller, clamped so nothing lands far outside the disc
  const u = Math.max(1e-6, rand());
  return Math.max(-3, Math.min(3, Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand())));
}

export function makeGalaxy(n: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const out = new Float32Array(n * 4);
  const ARMS = 2;
  const bulge = Math.round(n * 0.18);
  for (let i = 0; i < n; i++) {
    let r: number, angle: number, height: number, mix: number;
    if (i < bulge) {
      // a round, warm core
      r = Math.min(1, Math.abs(gauss(rand)) * 0.07);
      angle = rand() * Math.PI * 2;
      height = gauss(rand) * 0.03;
      mix = Math.min(1, rand() * 0.15);
    } else {
      // two arms winding outward, spreading as they go
      r = Math.min(1, 0.06 + Math.pow(rand(), 1.25) * 0.94);
      const arm = (i % ARMS) * ((Math.PI * 2) / ARMS);
      angle = arm + r * 7.2 + gauss(rand) * (0.18 + r * 0.32);
      height = gauss(rand) * 0.02 * (1 - r);
      mix = Math.min(1, Math.max(0, r * 1.5 - 0.1 + gauss(rand) * 0.12));
    }
    out[i * 4] = r;
    out[i * 4 + 1] = angle;
    out[i * 4 + 2] = height;
    out[i * 4 + 3] = mix;
  }
  return out;
}
