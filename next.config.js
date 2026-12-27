/** @type {import('next').NextConfig} */

const path = require('path')

/** Shared NFT includes for Remotion serverless render routes (V7 + legacy export). */
const REMOTION_SERVERLESS_TRACE_INCLUDES = [
  './lib/remotion/**/*',
  './lib/motion/**/*',
  './node_modules/ffmpeg-static/**/*',
  // @remotion/renderer resolves compositor via dynamic require(); NFT does not follow it.
  // Includes the Ubuntu 2.35 glibc235/ tree produced by scripts/patch-remotion-compositor-glibc.mjs.
  './node_modules/@remotion/compositor-linux-x64-gnu/**/*',
  // Serverless Chromium + Linux .so archives; NFT does not follow dynamic import().
  './node_modules/@sparticuz/chromium/**/*',
]

const nextConfig = {
  turbopack: {},
  // Standalone file tracing fails on Windows (ENOENT in collect-build-traces).
  // Set NEXT_OUTPUT_STANDALONE=1 for self-hosted Docker/Linux builds only.
  ...(process.env.NEXT_OUTPUT_STANDALONE === '1' ? { output: 'standalone' } : {}),

  experimental: {
    optimizePackageImports: ['framer-motion'],
    // Next 14.2: keep native/heavy packages out of webpack bundles (avoids BSON OOM at build).
    serverComponentsExternalPackages: [
      'ffmpeg-static',
      '@resvg/resvg-js',
      'mongodb',
      '@remotion/renderer',
      '@remotion/bundler',
      'remotion',
      '@sparticuz/chromium',
    ],
    // Remotion bundle() reads composition sources from disk at runtime; NFT must ship them
    // including @/lib/motion and sibling remotion modules (NFT does not follow @/ inside those files).
    outputFileTracingIncludes: {
      // Caption PNG ke liye resvg native binary + bundled font bhi chahiye;
      // live FFmpeg mein drawtext nahi hai, isliye text PNG overlay hota hai.
      '/api/director/render-scene': [
        './node_modules/ffmpeg-static/**/*',
        './node_modules/@resvg/**/*',
        './lib/mugtee-studio/fonts/**/*',
      ],
      '/api/director/render': [
        './node_modules/ffmpeg-static/**/*',
        './node_modules/@resvg/**/*',
        './lib/mugtee-studio/fonts/**/*',
      ],
      '/api/director/assemble': ['./node_modules/ffmpeg-static/**/*'],
      '/api/highlight': [
        './node_modules/ffmpeg-static/**/*',
        './node_modules/@resvg/**/*',
        './lib/mugtee-studio/fonts/**/*',
      ],
    },
  },

  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'oikvspgxllujvgyxatbb.supabase.co', pathname: '/storage/v1/object/**' },
      { protocol: 'https', hostname: '**.supabase.co', pathname: '/storage/v1/object/public/**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
      { protocol: 'https', hostname: 'images.pexels.com', pathname: '/**' },
      { protocol: 'https', hostname: 'image.pollinations.ai', pathname: '/**' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com', pathname: '/**' },
      { protocol: 'https', hostname: 'yt3.ggpht.com', pathname: '/**' },
      { protocol: 'https', hostname: 'i.ytimg.com', pathname: '/**' },
      { protocol: 'https', hostname: 'oaidalleapiprodscus.blob.core.windows.net', pathname: '/**' },
      { protocol: 'https', hostname: 'placehold.co', pathname: '/**' },
      { protocol: 'https', hostname: '**.amazonaws.com', pathname: '/**' },
      { protocol: 'https', hostname: 'replicate.delivery', pathname: '/**' },
    ],
  },

  webpack(config, { dev }) {
    if (dev) {
      config.watchOptions = {
        poll: 2000,
        aggregateTimeout: 300,
        ignored: ['**/node_modules'],
      }
    }

    return config
  },

  onDemandEntries: {
    maxInactiveAge: 10000,
    pagesBufferLength: 2,
  },

  async rewrites() {
    return [
      // Standalone deploys omit /public — serve Next metadata manifest at /manifest.json.
      { source: '/manifest.json', destination: '/manifest.webmanifest' },
    ]
  },

  async headers() {
    // Cross-origin isolation for browser MP4 export (SharedArrayBuffer + threaded ffmpeg.wasm).
    // credentialless COEP: enables crossOriginIsolated in Chromium while allowing Supabase/CDN
    // images with crossOrigin="anonymous". same-origin-allow-popups COOP: OAuth popups work.
    const crossOriginIsolationHeaders = [
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
      { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
    ]

    const crossOriginIsolationRoutes = [
      '/create/:path*',
      '/quick-cut/:path*',
      '/workspace',
      '/workspace/:path*',
      '/project/:path*',
      '/cinematic/:path*',
    ]

    return [
      {
        source: '/ffmpeg/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
      // Match /create: credentialless COEP so Supabase/CDN thumbs load (no CORP failures).
      {
        source: '/studio/:path*',
        headers: crossOriginIsolationHeaders,
      },
      ...crossOriginIsolationRoutes.map((source) => ({
        source,
        headers: crossOriginIsolationHeaders,
      })),
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },
}

module.exports = nextConfig