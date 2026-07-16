import type { NextConfig } from "next";

// STATIC_EXPORT=true produces a fully static build for GitHub Pages (which
// can't run the image optimizer or a server). The default build keeps full
// Next.js features for `next dev` and Vercel.
const staticExport = process.env.STATIC_EXPORT === "true";

// GitHub Pages serves this repo at /omary-portfolio/, not the domain root
// (only a repo literally named <user>.github.io gets the root). basePath
// only rewrites next/link and the router — next/image, raw <img>/<video>
// src, and CSS url()s need the matching lib/asset-path.ts helper.
const basePath = staticExport ? "/omary-portfolio" : "";

const nextConfig: NextConfig = {
  output: staticExport ? "export" : undefined,
  basePath: basePath || undefined,
  images: {
    unoptimized: staticExport,
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
    ],
  },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;
