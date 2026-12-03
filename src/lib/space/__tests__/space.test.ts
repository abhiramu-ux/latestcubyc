import { describe, expect, it } from "vitest";
import { angleFor, layoutOrbit, orbitFor } from "../orbit";
import { pickTier, PARTICLES } from "../tier";
import { shouldBoot, BOOT_KEY } from "../boot";
import { makeGalaxy } from "../galaxy";

describe("orbitFor", () => {
  it("groups stages by how close the deal is", () => {
    expect(orbitFor("Email sent")).toBe("out");
    expect(orbitFor("Call or meeting scheduled")).toBe("reply");
    expect(orbitFor("Negotiation")).toBe("deal");
    expect(orbitFor("Payment received")).toBe("won");
    expect(orbitFor("Declined")).toBe("lost");
    expect(orbitFor("Cold")).toBe("cold");
  });
  it("treats an unknown stage as outreach instead of failing", () => {
    expect(orbitFor("Something new")).toBe("out");
  });
});

describe("angleFor", () => {
  it("is stable per id and differs between ids", () => {
    expect(angleFor("abc")).toBe(angleFor("abc"));
    expect(angleFor("abc")).not.toBe(angleFor("abd"));
  });
  it("stays within one turn", () => {
    for (const id of ["", "a", "0b6f-11", "zzzzzzzzzzzzzzzzzzz"]) {
      const a = angleFor(id);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThan(Math.PI * 2);
    }
  });
});

describe("layoutOrbit", () => {
  const stages = ["Email sent", "Replied", "Proposal sent", "Agreement signed", "Declined", "Cold"];
  const many = Array.from({ length: 1500 }, (_, i) => ({ id: `c${i}`, stage: stages[i % stages.length], amount: (i % 7) * 1_00_000 }));

  it("draws four rings and no dots when there are no companies", () => {
    const o = layoutOrbit([], 400);
    expect(o.rings.map((r) => r.group)).toEqual(["out", "reply", "deal", "won"]);
    expect(o.dots).toHaveLength(0);
  });

  it("places every live company and leaves out declined and cold", () => {
    const o = layoutOrbit(many, 400);
    expect(o.dots).toHaveLength(many.filter((c) => c.stage !== "Declined" && c.stage !== "Cold").length);
    for (const d of o.dots) expect(Math.hypot(d.x - 200, d.y - 200)).toBeLessThanOrEqual(200);
  });

  it("puts won deals closer to the core than outreach", () => {
    const o = layoutOrbit([{ id: "a", stage: "Email sent", amount: 0 }, { id: "b", stage: "Payment received", amount: 0 }], 400);
    const dist = (g: string) => { const d = o.dots.find((x) => x.group === g)!; return Math.hypot(d.x - 200, d.y - 200); };
    expect(dist("won")).toBeLessThan(dist("out"));
  });

  it("caps dot size for very large deals", () => {
    const o = layoutOrbit([{ id: "a", stage: "Negotiation", amount: 5_00_00_000 }], 400);
    expect(o.dots[0].r).toBeLessThanOrEqual(6.5);
  });
});

describe("pickTier", () => {
  const base = { webgl: true, reducedMotion: false, saveData: false, width: 1440, cores: 8 };
  it("falls back to static without WebGL, with reduced motion or with data saver", () => {
    expect(pickTier({ ...base, webgl: false })).toBe("static");
    expect(pickTier({ ...base, reducedMotion: true })).toBe("static");
    expect(pickTier({ ...base, saveData: true })).toBe("static");
  });
  it("uses the light galaxy on phones and weak machines", () => {
    expect(pickTier({ ...base, width: 390 })).toBe("low");
    expect(pickTier({ ...base, cores: 4 })).toBe("low");
  });
  it("uses the full galaxy on a capable desktop", () => {
    expect(pickTier(base)).toBe("high");
    expect(PARTICLES).toEqual({ high: 6000, low: 2500, static: 0 });
  });
});

describe("shouldBoot", () => {
  it("plays the preloader once per session", () => {
    expect(shouldBoot({ getItem: () => null })).toBe(true);
    expect(shouldBoot({ getItem: (k) => (k === BOOT_KEY ? "1" : null) })).toBe(false);
  });
  it("skips it when storage is missing or blocked", () => {
    expect(shouldBoot(null)).toBe(false);
    expect(shouldBoot({ getItem: () => { throw new Error("blocked"); } })).toBe(false);
  });
});

describe("makeGalaxy", () => {
  it("is deterministic per seed with four floats per particle", () => {
    const a = makeGalaxy(100, 7);
    expect(a).toHaveLength(400);
    expect(Array.from(a)).toEqual(Array.from(makeGalaxy(100, 7)));
    expect(Array.from(a)).not.toEqual(Array.from(makeGalaxy(100, 8)));
  });
  it("keeps radius and colour mix in 0..1", () => {
    const a = makeGalaxy(500, 3);
    for (let i = 0; i < 500; i++) {
      expect(a[i * 4]).toBeGreaterThanOrEqual(0);
      expect(a[i * 4]).toBeLessThanOrEqual(1);
      expect(a[i * 4 + 3]).toBeGreaterThanOrEqual(0);
      expect(a[i * 4 + 3]).toBeLessThanOrEqual(1);
    }
  });
});
