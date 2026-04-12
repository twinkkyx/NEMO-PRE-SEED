import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Turbopack must resolve from the app directory (where you run `next dev`). Using
  // import.meta.url here can resolve to the wrong folder after Next compiles the config,
  // which breaks `@import "tailwindcss"` (e.g. looking in ~/Documents instead of this project).
  turbopack: {
    root: path.resolve(process.cwd()),
  },
};

export default nextConfig;
