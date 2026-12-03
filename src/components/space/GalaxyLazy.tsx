"use client";
import dynamic from "next/dynamic";
import { Starfield } from "./Starfield";

/** The galaxy, fetched only by the pages that show it; the still sky stands in while it loads. */
export const GalaxyLazy = dynamic(() => import("./Galaxy").then((m) => m.Galaxy), {
  ssr: false,
  loading: () => <Starfield core={false} />,
});
