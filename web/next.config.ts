import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Only an SVG icon exists; old clients still ask for /favicon.ico.
      { source: "/favicon.ico", destination: "/icon.svg", permanent: false },
      // The series index lives at / now; posts stay under /mistakes/.
      { source: "/mistakes", destination: "/", permanent: true },
      // Flat post URL from before the site grew past one section.
      {
        source: "/001-alter-table-after-column",
        destination: "/mistakes/001-alter-table-after-column",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
