/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  outputFileTracingIncludes: {
    "/share-card": ["./public/images/pack.png", "./public/images/gallery/**/*", "./public/images/stock/**/*"],
  },
};

export default nextConfig;
