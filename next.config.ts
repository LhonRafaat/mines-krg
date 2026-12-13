import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The site reads the published data release from disk at build/request time.
  outputFileTracingIncludes: {
    "/**": ["./data/release/**/*"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
