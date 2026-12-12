/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: __dirname
  },
  agentRules: true,
  experimental: {
    agentUpgrade: false
  }
};

module.exports = nextConfig;
