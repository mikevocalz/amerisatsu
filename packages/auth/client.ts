import { Platform } from 'react-native'
export const native = Platform.OS !== 'web'
export const base = native
  ? process.env.EXPO_PUBLIC_API_URL ||
    'http://' + (Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1') + ':8787'
  : ''
export async function session(token?: string) {
  if (!native) return
  const store = await import('./storage')
  return store.session(token)
}
export async function api<T = any>(
  path: string,
  method = 'GET',
  data?: unknown,
): Promise<T> {
  if (native && !__DEV__ && !base.startsWith('https://'))
    throw Error('Configure HTTPS for the community API.')
  const token = await session()
  const response = await fetch(base + '/api/' + path, {
    method,
    credentials: native ? 'omit' : 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: JSON.stringify(data),
  })
  const value = await response.json()
  if (!response.ok) throw Error(value.error || 'Please try again.')
  return value
}
