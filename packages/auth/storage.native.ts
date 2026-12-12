import * as store from 'expo-secure-store'
export async function session(token?: string) {
  if (token === undefined) return store.getItemAsync('session')
  if (token) return store.setItemAsync('session', token)
  return store.deleteItemAsync('session')
}
