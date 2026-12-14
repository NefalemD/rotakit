import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    // Explizit dieses Verzeichnis als Root setzen, damit Turbopack
    // nicht durch andere package-lock.json-Dateien verwirrt wird.
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
