import type { NextConfig } from "next";

// STATIC_EXPORT=true produces a fully static build for GitHub Pages (which
// can't run the image optimizer or a server). The default build keeps full
// Next.js features for `next dev` and Vercel.
const staticExport = process.env.STATIC_EXPORT === "true";

const nextConfig: NextConfig = {
  output: staticExport ? "export" : undefined,
  images: {
    unoptimized: staticExport,
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
    ],
  },
};

export default nextConfig;
