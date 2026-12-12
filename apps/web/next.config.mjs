import path from 'node:path'
export default {
  transpilePackages: [
    'kinetrell',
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
    // Bun installs the pinned Git source without its ignored dist folder.
    const root = path.resolve(process.cwd(), '../../node_modules/kinetrell/src')
    for (const id of ['core', 'web/gsap', 'web/lenis', 'web/gsap-lenis'])
      config.resolve.alias['kinetrell/' + id + '$'] = path.join(
        root,
        id === 'core' ? 'core/index.ts' : id + '.ts',
      )
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      '.js': ['.js', '.ts', '.tsx'],
    }
    config.resolve.alias['@react-native/assets-registry/registry$'] =
      'react-native-web/dist/modules/AssetRegistry'
    config.resolve.alias['react-native$'] = 'react-native-web'
    config.resolve.extensions.unshift('.web.tsx', '.web.ts', '.web.js')
    return config
  },
  async rewrites() {
    return [
      ...['blog', 'comics', 'series', 'cast', 'guide', 'toys'].map(
        (section) => ({
          source: '/' + section + '/:segments*',
          destination: '/',
        }),
      ),
      {
        source: '/api/:path*',
        destination:
          (process.env.API_ORIGIN || 'http://127.0.0.1:8787') + '/api/:path*',
      },
    ]
  },
}
