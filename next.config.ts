import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Routes of the old site (spec §5). /o-selu and /monografija point home until Атар and О књигама exist.
  async redirects() {
    return [
      { source: "/porodice", destination: "/loze", permanent: true },
      { source: "/porodice/:slug", destination: "/loze/:slug", permanent: true },
      { source: "/istorija", destination: "/letopis", permanent: true },
      { source: "/istorija/:path*", destination: "/letopis", permanent: true },
      { source: "/o-selu", destination: "/", permanent: true },
      { source: "/monografija", destination: "/", permanent: true },
      { source: "/monografija/:path*", destination: "/", permanent: true },
      { source: "/stara", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
