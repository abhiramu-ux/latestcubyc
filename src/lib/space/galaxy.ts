/** Seeds the galaxy once; the GPU animates it. 4 floats per particle: radius, angle, height, colour mix. */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeGalaxy(n: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const out = new Float32Array(n * 4);
  const ARMS = 2;
  for (let i = 0; i < n; i++) {
    // radius biased toward the core
    const r = Math.pow(rand(), 1.8);
    const arm = (i % ARMS) * ((Math.PI * 2) / ARMS);
    // arms wind outward; spread grows with radius
    const spread = (rand() - 0.5) * (0.35 + r * 0.9);
    const angle = arm + r * 5.2 + spread;
    const height = (rand() - 0.5) * 0.08 * (1 - r);
    // core is gold, arms are ion blue, with a little mixing
    const mix = Math.min(1, Math.max(0, r * 1.6 + (rand() - 0.5) * 0.3));
    out[i * 4] = r;
    out[i * 4 + 1] = angle;
    out[i * 4 + 2] = height;
    out[i * 4 + 3] = mix;
  }
  return out;
}
