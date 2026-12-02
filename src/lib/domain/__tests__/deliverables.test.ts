import { describe, expect, it } from "vitest";
import { deliverablesToSeed } from "../deliverables";

describe("deliverablesToSeed", () => {
  const defaults = ["Logo on banners", "Stall"];
  it("seeds the tier's defaults the first time", () => {
    expect(deliverablesToSeed(0, defaults, "c1")).toEqual([
      { company_id: "c1", item: "Logo on banners" },
      { company_id: "c1", item: "Stall" },
    ]);
  });
  it("seeds nothing when items already exist", () => {
    expect(deliverablesToSeed(2, defaults, "c1")).toEqual([]);
  });
  it("seeds nothing for a tier with no defaults", () => {
    expect(deliverablesToSeed(0, [], "c1")).toEqual([]);
  });
});
