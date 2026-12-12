// Use npm's release tags and keep the linked Expo packages on the requested SDK.
import { Glob } from 'bun'
const versions = new Map()
for (const p of [
  'package.json',
  ...new Glob('{apps,packages}/*/package.json').scanSync('.'),
]) {
  const m = await Bun.file(p).json()
  for (const [k, v] of Object.entries({
    ...m.dependencies,
    ...m.devDependencies,
  })) {
    if (v.startsWith('github:') || v.startsWith('workspace:')) continue
    if (versions.has(k) && versions.get(k) !== v)
      throw Error('Version mismatch for ' + k)
    versions.set(k, v)
  }
}
for (const [name, v] of versions) {
  const tag = [
    'expo',
    '@expo/metro-runtime',
    'expo-device',
    'expo-font',
    'expo-secure-store',
  ].includes(name)
    ? 'next'
    : name === 'payload' || name.startsWith('@payloadcms/')
      ? 'beta'
      : 'latest'
  const result = await Bun.$`npm view ${name} dist-tags.${tag}`.quiet()
  const target = result.text().trim()
  console.log(name, v, tag, target)
  if (v !== target) process.exitCode = 1
}
