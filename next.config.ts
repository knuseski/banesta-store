import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Cache Components is off deliberately. Every page here reads live stock and prices that the
  // sync rewrites every few minutes, so there is nothing worth caching at the component level,
  // and leaving it on would mean wrapping each read in a Suspense boundary for no benefit.
  cacheComponents: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css'
      }
    }
  }
};

export default nextConfig;
