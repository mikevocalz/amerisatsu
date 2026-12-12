import { useFonts } from 'expo-font'
export function useDisplay() {
  const [loaded] = useFonts({
    AmeriDisplay: require('@expo-google-fonts/barlow-condensed/800ExtraBold/BarlowCondensed_800ExtraBold.ttf'),
  })
  return loaded ? 'AmeriDisplay' : undefined
}
