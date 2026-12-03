import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Semi_Condensed } from "next/font/google";
import "./globals.css";
import { Preloader } from "@/components/brand/Preloader";
import { daysBetween, todayIST } from "@/lib/domain/ist";

// DIN lineage, like the fest site's D-DIN: Semi Condensed for titles and HUD signage, Barlow for text.
const display = Barlow_Semi_Condensed({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const body = Barlow({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "CUBYC Sponsorship", template: "%s · CUBYC Sponsorship" },
  description: "Sponsorship tracker for CUBYC Fest 2027, CHRIST University, Yeshwanthpur Campus",
  robots: { index: false, follow: false },
  // link previews in WhatsApp, Slack, LinkedIn, X; the image comes from app/opengraph-image.tsx
  openGraph: {
    type: "website",
    siteName: "CUBYC Sponsorship",
    title: "CUBYC Sponsorship desk",
    description: "Sponsorship tracker for CUBYC Fest 2027, CHRIST University, Yeshwanthpur Campus",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "CUBYC Sponsorship desk",
    description: "Sponsorship tracker for CUBYC Fest 2027, CHRIST University, Yeshwanthpur Campus",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f1ea" },
    { media: "(prefers-color-scheme: dark)", color: "#070914" },
  ],
};

/* Applies a saved light/dark choice before first paint; with none saved, CSS follows the system. */
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

/* Marks the first load of a browser session so the boot sequence shows from the first paint, and never again until sign-in. */
const bootScript = `(function(){try{if(sessionStorage.getItem("cubyc-boot")===null)document.documentElement.setAttribute("data-boot","")}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${display.variable} ${body.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="min-h-full">
        {children}
        <Preloader days={Math.max(0, daysBetween(todayIST(), "2027-02-04"))} />
      </body>
    </html>
  );
}
