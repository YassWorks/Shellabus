import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    resolveAlias: {
      // The markdown parser runs in a worker, and the browser build of this package needs a DOM.
      "decode-named-character-reference":
        "./node_modules/decode-named-character-reference/index.js",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
