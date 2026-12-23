import type { NextConfig } from 'next'

const DEFAULT_POSTHOG_PROXY_PATH = '/ingest'
const IS_VERCEL_PREVIEW = process.env.VERCEL_ENV === 'preview'
const TRAILING_SLASH_REGEX = /\/+$/u

const normalizeHost = (value?: string): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed.replace(TRAILING_SLASH_REGEX, '') : null
}

const posthogHost = normalizeHost(process.env.NEXT_PUBLIC_POSTHOG_HOST)
const posthogProxyPath =
  process.env.NEXT_PUBLIC_POSTHOG_PROXY_PATH?.trim() || DEFAULT_POSTHOG_PROXY_PATH

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self'",
      "connect-src 'self'",
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
]

/**
 * Content negotiation: agents that ask for markdown (or plain text, but not HTML)
 * get the raw post. As rewrites these run in the router, whereas a proxy would
 * run a function in front of every single request.
 */
const markdownRewrites = [
  { has: [{ key: 'accept', type: 'header' as const, value: '.*text/markdown.*' }] },
  {
    has: [{ key: 'accept', type: 'header' as const, value: '.*text/plain.*' }],
    missing: [{ key: 'accept', type: 'header' as const, value: '.*text/html.*' }],
  },
].map((conditions) => ({
  ...conditions,
  destination: '/api/blog/:slug/raw',
  source: '/blog/:slug',
}))

const nextConfig: NextConfig = {
  images: { formats: ['image/avif', 'image/webp'] },
  poweredByHeader: false,
  productionBrowserSourceMaps: true,
  trailingSlash: false,
  headers: async () => [
    {
      source: '/(.*)',
      headers: IS_VERCEL_PREVIEW
        ? [...securityHeaders, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }]
        : securityHeaders,
    },
  ],
  rewrites: async () => ({
    afterFiles: posthogHost
      ? [{ destination: `${posthogHost}/:path*`, source: `${posthogProxyPath}/:path*` }]
      : [],
    beforeFiles: markdownRewrites,
    fallback: [],
  }),
  redirects: async () => [
    {
      source: '/about',
      destination: '/journey',
      permanent: true,
    },
    {
      source: '/projects',
      destination: '/open-source',
      permanent: true,
    },
    {
      source: '/resume',
      destination: '/resume-anmol-mahatpurkar.pdf',
      permanent: true,
    },
    {
      source: '/.well-known/llms.txt',
      destination: '/llms.txt',
      permanent: true,
    },
    {
      source: '/.well-known/ai.txt',
      destination: '/ai.txt',
      permanent: true,
    },
    {
      source: '/.well-known/security.txt',
      destination: '/security.txt',
      permanent: true,
    },
    {
      source: '/.well-known/humans.txt',
      destination: '/humans.txt',
      permanent: true,
    },
    {
      source: '/blog/prompts-are-declarative-code',
      destination: '/blog/the-intent-layer',
      permanent: true,
    },
    {
      source: '/blog/react-prompts-specs-declarative-engineering',
      destination: '/blog/the-intent-layer',
      permanent: true,
    },
  ],
}

export default nextConfig
