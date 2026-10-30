import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Draft previews and approval checks read the wiki and photo sizes at request time, so every server function
  // carries them (the admin, spec 2026-10-30-admin-panel-design.md §5.2).
  // a picture upload is at most 4 MB after the browser shrinks it (lib/admin/images.ts); Vercel's own limit is 4.5 MB
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  outputFileTracingIncludes: { "/**": ["./wiki/**/*.md", "./public/photos/**/*"] },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Routes of the old site (spec §5).
  async redirects() {
    return [
      { source: "/porodice", destination: "/loze", permanent: true },
      { source: "/porodice/:slug", destination: "/loze/:slug", permanent: true },
      { source: "/istorija", destination: "/letopis", permanent: true },
      { source: "/istorija/:path*", destination: "/letopis", permanent: true },
      { source: "/o-selu", destination: "/atar", permanent: true },
      { source: "/monografija", destination: "/o-knjigama", permanent: true },
      { source: "/monografija/:path*", destination: "/o-knjigama", permanent: true },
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
