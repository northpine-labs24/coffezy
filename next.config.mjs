/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Addresses of the previous static site, so old links and search results keep working.
  async redirects() {
    return [
      { source: '/:path*', has: [{ type: 'host', value: 'www.coffezy.com' }], destination: 'https://coffezy.com/:path*', permanent: true },
      { source: '/za-biznesa', destination: '/wholesale', permanent: true },
      { source: '/wholesale.html', destination: '/wholesale', permanent: true },
      { source: '/produkti', destination: '/shop', permanent: true },
      { source: '/produkti/:slug', destination: '/product/:slug', permanent: false },
      { source: '/kolichka', destination: '/shop', permanent: true },
      { source: '/poruchka/:path*', destination: '/checkout', permanent: false },
      { source: '/:page(index|product|mobile).html', destination: '/', permanent: true }
    ]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' }
        ]
      },
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store' }
        ]
      }
    ]
  }
}
export default nextConfig
