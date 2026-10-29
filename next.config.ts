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
      // houses that were not a tree of the book (scripts/trees-table.ts NOT_A_TREE): Денић-Милана was a
      // split of tree 33; the other two have no single tree, so they lead to the list of houses
      { source: "/loze/andrejevic/:path*", destination: "/loze", permanent: true },
      { source: "/loze/denic-milana/:path*", destination: "/loze/denic-denic", permanent: true },
      { source: "/loze/porodice-roma/:path*", destination: "/loze", permanent: true },
    ];
  },
};

export default nextConfig;
