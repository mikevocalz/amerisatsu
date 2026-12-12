export default {
  transpilePackages: [
    '@amerisatsu/app',
    '@amerisatsu/ui',
    '@amerisatsu/theme',
    '@amerisatsu/auth',
    '@amerisatsu/spatial',
    'lucide-react-native',
    'react-native-svg',
    'react-native-safe-area-context',
  ],
  webpack(config) {
    config.resolve.alias['react-native$'] = 'react-native-web'
    config.resolve.extensions.unshift('.web.tsx', '.web.ts', '.web.js')
    return config
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination:
          (process.env.API_ORIGIN || 'http://127.0.0.1:8787') + '/api/:path*',
      },
    ]
  },
}
