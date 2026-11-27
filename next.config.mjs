import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheHandler: require.resolve('./cache-handler.js'),
  // No copy in each instance's memory in front of Redis.
  cacheMaxMemorySize: 0,
};

export default nextConfig;
