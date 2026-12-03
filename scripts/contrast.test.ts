import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const css = readFileSync(path.resolve(__dirname, "../src/app/globals.css"), "utf8");

function block(selector: string): Record<string, string> {
  // the token block is the last standalone block for that selector (earlier ones set color-scheme only)
  const start = css.lastIndexOf("\n" + selector + " {");
  if (start < 0) throw new Error(`no block ${selector}`);
  const body = css.slice(start, css.indexOf("}", start));
  const vars: Record<string, string> = {};
  for (const m of body.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
  return vars;
}

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
function lum(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const TEXT = ["--ink", "--ink-2", "--ink-3", "--signal-text", "--good-text", "--warn-text", "--bad-text", "--cobalt-text", "--amber-text"];

describe("theme contrast", () => {
  for (const [name, sel] of [["light", ":root"], ["dark", ':root[data-theme="dark"]']] as const) {
    const v = block(sel);
    for (const t of TEXT) {
      it(`${name} ${t} passes AA on surface`, () => {
        expect(v[t], `${t} missing`).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(contrast(v[t], v["--surface"])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("light gold text is the deep gold", () => {
    expect(block(":root")["--signal-text"].toLowerCase()).toBe("#8a5e10");
  });

  it("dark ground is the fest void", () => {
    expect(block(':root[data-theme="dark"]')["--paper"].toLowerCase()).toBe("#070914");
  });
});
