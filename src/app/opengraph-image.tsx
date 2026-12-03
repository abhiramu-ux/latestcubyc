import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The card WhatsApp, Slack, LinkedIn and X show when the site link is shared.
export const alt = "CUBYC Sponsorship desk for CUBYC Fest 2027, CHRIST University, Yeshwanthpur Campus";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const VOID = "#070914";
const GOLD = "#E9C27A";
const INK = "#EDEAF4";
const INK_2 = "#9A97AC";

/** Barlow Semi Condensed from Google Fonts; falls back to the built-in face if the fetch fails. */
async function font(weight: number) {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@${weight}`, {
      headers: { "User-Agent": "Mozilla/4.0" }, // older UA gets a TTF, which the renderer can read
    }).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('truetype'\)/)?.[1];
    if (!url) return null;
    return await fetch(url).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

/** A fixed scatter of stars, so the card is the same on every build. */
function stars() {
  const out: { x: number; y: number; r: number; o: number }[] = [];
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) out.push({ x: rnd() * 1200, y: rnd() * 630, r: rnd() < 0.85 ? 1 : 2, o: 0.25 + rnd() * 0.6 });
  return out;
}

export default async function Image() {
  const [logo, bold, semi] = await Promise.all([
    readFile(join(process.cwd(), "public/brand/cubyc-logo.png")), // the fest logo, as on the fest site
    font(700),
    font(600),
  ]);
  const mark = `data:image/png;base64,${logo.toString("base64")}`;
  const fonts = [
    bold && { name: "Barlow", data: bold, weight: 700 as const, style: "normal" as const },
    semi && { name: "Barlow", data: semi, weight: 600 as const, style: "normal" as const },
  ].filter((f) => !!f);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: `radial-gradient(circle at 78% 50%, #1a1733 0%, ${VOID} 58%)`,
          fontFamily: "Barlow",
          color: INK,
        }}
      >
        {stars().map((st, i) => (
          <div
            key={i}
            style={{ position: "absolute", left: st.x, top: st.y, width: st.r, height: st.r, borderRadius: 9, background: "#fff", opacity: st.o }}
          />
        ))}

        {/* gold hairline frame with corner ticks, like the console panels */}
        <div style={{ position: "absolute", inset: 36, border: "1px solid rgba(233,194,122,0.28)", display: "flex" }} />
        {[
          { left: 30, top: 30 },
          { right: 30, top: 30 },
          { left: 30, bottom: 30 },
          { right: 30, bottom: 30 },
        ].map((p, i) => (
          <div key={i} style={{ position: "absolute", width: 13, height: 13, background: GOLD, ...p }} />
        ))}

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 92px", width: 700 }}>
          <div style={{ display: "flex", fontSize: 22, fontWeight: 600, letterSpacing: 6, color: GOLD }}>CUBYC FEST 2027 · 04–05 FEB</div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 22, fontSize: 104, fontWeight: 700, lineHeight: 0.95, letterSpacing: 1 }}>
            <span>Sponsorship</span>
            <span>desk</span>
          </div>
          <div style={{ display: "flex", width: 120, height: 4, background: GOLD, marginTop: 34 }} />
          <div style={{ display: "flex", marginTop: 28, fontSize: 30, fontWeight: 600, color: INK_2, lineHeight: 1.3 }}>
            CHRIST University, Yeshwanthpur Campus
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1, paddingRight: 40 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG, not to the page */}
          <img src={mark} width={500} height={500} alt="" />
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
