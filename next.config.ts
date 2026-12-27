import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

// Scripts are not limited yet: that needs a nonce for the theme script in the layout.
const CONTENT_SECURITY_POLICY =
  "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'"

const securityHeaders = [
  { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Photos are sent through a server action. The browser shrinks them first.
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  headers: async () => [{ source: '/:path*', headers: securityHeaders }],
}

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig)
