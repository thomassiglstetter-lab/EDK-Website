/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/news/:file(.+\\.(?:png|jpg|jpeg|webp|svg|gif|avif))",
        destination: "/uploads/news/:file",
      },
      {
        source: "/teams/:file(.+\\.(?:png|jpg|jpeg|webp|svg|gif|avif))",
        destination: "/uploads/teams/:file",
      },
      {
        source: "/sponsors/:file(.+\\.(?:png|jpg|jpeg|webp|svg|gif|avif))",
        destination: "/uploads/sponsors/:file",
      },
    ];
  },
};

export default nextConfig;
