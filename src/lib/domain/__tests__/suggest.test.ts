import { describe, expect, it } from "vitest";
import { matchRank, moveHighlight, rankByName } from "../suggest";

const names = ["Infrastructure Ltd", "Rapido", "Bharat Rail", "Radisson Blu", "Red Bull", "Café Rasa"];

describe("matchRank", () => {
  it("ranks a start above a word start above anywhere", () => {
    expect(matchRank("Rapido", "ra")).toBe(0);
    expect(matchRank("Bharat Rail", "ra")).toBe(1);
    expect(matchRank("Infrastructure Ltd", "ra")).toBe(2);
    expect(matchRank("Zomato", "ra")).toBe(-1);
  });
  it("ignores case, accents and spacing", () => {
    expect(matchRank("Café Rasa", "cafe")).toBe(0);
    expect(matchRank("Red Bull", "redbull")).toBe(1);
  });
});

describe("rankByName", () => {
  it("puts names starting with the letters first", () => {
    expect(rankByName(names, "ra", (s) => s)).toEqual(["Rapido", "Radisson Blu", "Café Rasa", "Bharat Rail", "Infrastructure Ltd"]);
  });
  it("respects the limit", () => {
    expect(rankByName(names, "r", (s) => s, 2)).toHaveLength(2);
  });
});

describe("moveHighlight", () => {
  it("wraps around and starts from the right end", () => {
    expect(moveHighlight(-1, 3, 1)).toBe(0);
    expect(moveHighlight(-1, 3, -1)).toBe(2);
    expect(moveHighlight(2, 3, 1)).toBe(0);
    expect(moveHighlight(0, 0, 1)).toBe(-1);
  });
});
