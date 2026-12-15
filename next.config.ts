import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  // Local sessions are runtime records, never deployment inputs.
  outputFileTracingExcludes: {
    "/*": ["./data/**/*"],
    "next-server": ["./data/**/*"],
  },
};
export default config;
