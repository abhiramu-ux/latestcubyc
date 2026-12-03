import type { NextConfig } from "next";

// Every page is per-user and live (Supabase session cookies), so nothing is prerendered:
// cacheComponents stays off.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
    // Nav links fully prefetch each section (data included) and keep it in the browser, so switching
    // between Today, Companies, Report… is instant. Saves call revalidatePath, which clears this cache;
    // other people's changes show within a minute or on reload.
    staleTimes: { dynamic: 60, static: 60 },
  },
};

export default nextConfig;
