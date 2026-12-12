import config from '@payload-config'
import { RootPage, generatePageMetadata } from '@payloadcms/next/views'
import { importMap } from '../importMap'
type Args = {
  params: Promise<{ segments: string[] }>
  searchParams: Promise<Record<string, string | string[]>>
}
export const generateMetadata = (args: Args) =>
  generatePageMetadata({ config, ...args })
export default function Admin(args: Args) {
  return RootPage({ config, importMap, ...args })
}
