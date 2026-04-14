/** @type {import('next').NextConfig} */
const withPWA = require("next-pwa")({
  dest:        "public",
  register:    true,
  skipWaiting: true,
  disable:     process.env.NODE_ENV === "development",
});

const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ibb.co" },        // imgbb
      { protocol: "https", hostname: "ibb.co" },
    ],
  },
};

module.exports = withPWA(nextConfig);
