"use client";
import { toXlsx } from "@/lib/export";
import type { Cred } from "./actions";
export type { Cred };


const VOID = "#070914";
const GOLD = "#E9C27A";
const INK = "#EDEAF4";
const INK_2 = "#9A97AC";
const LINE = "rgba(233,194,122,0.28)";

export const signInUrl = () => `${window.location.origin}/login`;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "member";
const ROLE_LABEL: Record<string, string> = { admin: "Admin", member: "Team member", faculty: "Faculty (view only)" };

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** The message to paste into WhatsApp or email, if you'd rather send text than the card. */
export function credMessage(c: Cred) {
  return [
    `Hi ${c.fullName.split(" ")[0]}, here is your login for the CUBYC Sponsorship desk.`,
    ``,
    `Sign in: ${signInUrl()}`,
    `Email: ${c.email}`,
    `Password: ${c.password}`,
    ``,
    `Please keep this private.`,
  ].join("\n");
}

let cube: Promise<HTMLImageElement> | null = null;
function loadCube() {
  cube ??= new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = "/icon.svg";
  });
  return cube;
}

/** Shrinks the font until the text fits the width. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, family: string, max: number) {
  let s = size;
  do ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(text).width > max && --s > 14);
}

/** Draws a 1080×1080 login card, ready to send on WhatsApp. */
export async function credCard(c: Cred): Promise<Blob> {
  await document.fonts.ready;
  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue("--font-display").trim() || "system-ui, sans-serif";
  const body = css.getPropertyValue("--font-body").trim() || "system-ui, sans-serif";
  const W = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = W;
  const ctx = canvas.getContext("2d")!;

  // ground: void with a faint glow and fixed stars
  ctx.fillStyle = VOID;
  ctx.fillRect(0, 0, W, W);
  const glow = ctx.createRadialGradient(W * 0.8, W * 0.15, 0, W * 0.8, W * 0.15, W * 0.75);
  glow.addColorStop(0, "#1c1936");
  glow.addColorStop(1, "rgba(7,9,20,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, W);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 110; i++) {
    ctx.globalAlpha = 0.2 + rnd() * 0.55;
    ctx.fillStyle = "#fff";
    const r = rnd() < 0.85 ? 1.2 : 2.2;
    ctx.fillRect(rnd() * W, rnd() * W, r, r);
  }
  ctx.globalAlpha = 1;

  // frame and corner ticks
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 40, W - 80, W - 80);
  ctx.fillStyle = GOLD;
  for (const [x, y] of [[34, 34], [W - 46, 34], [34, W - 46], [W - 46, W - 46]]) ctx.fillRect(x, y, 12, 12);

  const X = 100;
  const inner = W - 2 * X;

  try {
    ctx.drawImage(await loadCube(), X, 96, 92, 98);
  } catch {
    /* card still works without the mark */
  }
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK;
  ctx.font = `700 40px ${display}`;
  ctx.letterSpacing = "6px";
  ctx.fillText("CUBYC", X + 118, 140);
  ctx.fillStyle = INK_2;
  ctx.font = `600 20px ${display}`;
  ctx.letterSpacing = "5px";
  ctx.fillText("SPONSORSHIP DESK", X + 120, 176);

  ctx.letterSpacing = "0px";
  ctx.fillStyle = GOLD;
  ctx.font = `600 26px ${display}`;
  ctx.letterSpacing = "5px";
  ctx.fillText("YOUR LOGIN", X, 300);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = INK;
  fit(ctx, c.fullName, 700, 76, display, inner);
  ctx.fillText(c.fullName, X, 380);
  if (c.role) {
    ctx.fillStyle = INK_2;
    ctx.font = `500 28px ${body}`;
    ctx.fillText(ROLE_LABEL[c.role] ?? c.role, X, 428);
  }

  // three labelled fields
  const field = (label: string, value: string, y: number, strong = false) => {
    ctx.strokeStyle = strong ? GOLD : LINE;
    ctx.lineWidth = strong ? 2 : 1.5;
    ctx.fillStyle = strong ? "rgba(233,194,122,0.08)" : "rgba(255,255,255,0.03)";
    ctx.beginPath();
    ctx.rect(X, y, inner, 118);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = strong ? GOLD : INK_2;
    ctx.font = `600 20px ${display}`;
    ctx.letterSpacing = "4px";
    ctx.fillText(label.toUpperCase(), X + 28, y + 40);
    ctx.letterSpacing = "0px";
    ctx.fillStyle = INK;
    fit(ctx, value, strong ? 700 : 600, strong ? 46 : 38, strong ? display : body, inner - 56);
    ctx.fillText(value, X + 28, y + 92);
  };
  field("Sign in at", signInUrl().replace(/^https?:\/\//, ""), 488);
  field("Email", c.email, 628);
  field("Password", c.password, 768, true);

  ctx.fillStyle = INK_2;
  ctx.font = `500 25px ${body}`;
  ctx.fillText("Keep this private. Forgot it? Ask your team lead to reset it.", X, 960);

  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't draw the card"))), "image/png"));
}

export async function downloadCard(c: Cred) {
  save(await credCard(c), `cubyc-login-${slug(c.fullName)}.png`);
}

/** One card after another; the browser may ask once to allow several downloads. */
export async function downloadAllCards(list: Cred[]) {
  for (const c of list) {
    await downloadCard(c);
    await new Promise((r) => setTimeout(r, 350));
  }
}

export async function downloadSheet(list: Cred[]) {
  const url = signInUrl();
  const buf = await toXlsx(
    "Logins",
    ["Name", "Email", "Password", "Phone", "Access", "Sign in at"],
    list.map((c) => [c.fullName, c.email, c.password, c.phone ?? "", c.role ? ROLE_LABEL[c.role] ?? c.role : "", url]),
  );
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  save(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `cubyc-logins-${day}.xlsx`);
}
