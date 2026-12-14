import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep every URL exactly as the old site had it (all end in "/"), so Google rankings carry over.
  trailingSlash: true,
  images: { formats: ["image/avif", "image/webp"] },

  // Carried over from the old Hostinger .htaccess. (The apex -> www redirect is set on the Vercel domain instead.)
  async redirects() {
    return [
      { source: "/locations/shepherd", destination: "/locations/montrose/", permanent: true },
      { source: "/locations/tidwell", destination: "/locations/north-houston/", permanent: true },
      { source: "/blog", destination: "/resources/", permanent: true },
      { source: "/blog/:path*", destination: "/resources/", permanent: true },
      { source: "/specials", destination: "/specials/polish-ceramic-coating-special/", permanent: true },
      { source: "/public_html", destination: "/", permanent: true },
      { source: "/public_html/:path*", destination: "/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
