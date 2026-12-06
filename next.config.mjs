/** @type {import('next').NextConfig} */

// Where the Express backend runs. Override with BACKEND_URL if you use another port.
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000"

const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Proxy /api/* to the Express server so the browser talks to one origin.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_URL}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
