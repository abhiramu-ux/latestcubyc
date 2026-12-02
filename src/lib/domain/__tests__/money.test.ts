import { describe, expect, it } from "vitest";
import { formatINR, formatLakh } from "../money";

describe("money formatting", () => {
  it("uses Indian digit grouping", () => {
    expect(formatINR(1200000)).toBe("₹12,00,000");
    expect(formatINR(10000000)).toBe("₹1,00,00,000");
    expect(formatINR(0)).toBe("₹0");
  });
  it("shows a dash for missing amounts", () => {
    expect(formatINR(null)).toBe("–");
  });
  it("shortens to lakh and crore", () => {
    expect(formatLakh(1000000)).toBe("10.0 L");
    expect(formatLakh(750000)).toBe("7.5 L");
    expect(formatLakh(10000000)).toBe("1.00 Cr");
  });
});
