import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    globalNotFound: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
  },
  async redirects() {
    return [
      { source: "/work", destination: "/case-studies", permanent: true },
      { source: "/work/:slug", destination: "/case-studies/:slug", permanent: true },
      { source: "/lead-magnet", destination: "/resources/claude-email-design-playbook", permanent: true },
      { source: "/admin/email-cleaner", destination: "/resources/email-cleaner", permanent: true },
      { source: "/resources/the-q5-playbook-free-preview.pdf", destination: "/resources/q5-playbook-preview.pdf", permanent: true },
    ];
  },
  async rewrites() {
    return [
      // Pitch showcases: one self contained static page each, in public/showcase/<brand>/.
      { source: "/showcase/dang", destination: "/showcase/dang/index.html" },
    ];
  },
};

export default nextConfig;
