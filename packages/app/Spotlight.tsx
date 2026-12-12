import React from 'react'
import { View, Text, Pressable, Image, StyleSheet } from 'react-native'
import { ArrowUpRight } from 'lucide-react-native'
import { base } from '@amerisatsu/auth/client'
import { useDisplay } from './display'
import { colors as c } from '@amerisatsu/theme'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

const src = (url: string) => ({
  uri: base + '/api/v1/artwork?url=' + encodeURIComponent(url),
})
const art = 'https://www.boom-studios.com/wp-content/uploads/'
const tile = {
  borderRadius: 18,
  overflow: 'hidden',
  position: 'relative',
} as const
export function Spotlight({
  width,
  open,
}: {
  width: number
  open: (page: 'Book' | 'Topic' | 'Issue', id: string) => void
}) {
  const fontFamily = useDisplay(),
    compact = width < 740
  const title = {
    fontFamily,
    fontWeight: fontFamily ? 'normal' : '900',
    color: '#fff',
    letterSpacing: -0.5,
  } as const
  const stamp = {
    fontWeight: '800',
    color: c.accent,
    letterSpacing: 1.3,
    fontSize: 11,
  } as const
  const side = compact ? Math.max(140, width * 0.42) : 184
  return (
    <View style={{ flexDirection: compact ? 'column' : 'row', gap: 12 }}>
      <Pressable
        nativeID="art-tile-main"
        accessibilityRole="button"
        accessibilityLabel="Power Rangers"
        onPress={() => open('Topic', 'power-rangers')}
        style={({ pressed }) => [
          tile,
          {
            height: compact ? 280 : side * 2 + 12,
            flexGrow: 1,
            flexBasis: compact ? undefined : '60%',
            backgroundColor: '#102b48',
            opacity: pressed ? 0.9 : 1,
          },
        ]}
      >
        <Image
          source={src(
            art + '2024/04/MMPR_120_Cover_F_Variant_PROMO-609x1024.jpg',
          )}
          style={{
            position: 'absolute',
            width: compact ? '94%' : '78%',
            aspectRatio: 0.595,
            left: 0,
            top: '-10%',
          }}
          resizeMode="cover"
        />
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Defs>
            <LinearGradient id="shade" x1="0%" x2="100%" y1="0%" y2="20%">
              <Stop offset="0%" stopColor="#051126" stopOpacity={0} />
              <Stop offset="44%" stopColor="#051126" stopOpacity={0.08} />
              <Stop offset="92%" stopColor="#07162b" stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#shade)" />
        </Svg>
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'flex-end',
            padding: compact ? 18 : 32,
            gap: 14,
          }}
        >
          <Text style={stamp}>1993 — 2023</Text>
          <Text
            style={[
              title,
              {
                fontSize: compact
                  ? Math.min(49, width * 0.137)
                  : Math.min(88, width * 0.073),
                lineHeight: compact
                  ? Math.min(46, width * 0.13)
                  : Math.min(81, width * 0.067),
                textAlign: 'right',
                textShadowColor: '#0009',
                textShadowRadius: 16,
              },
            ]}
          >
            {'POWER\nRANGERS'}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: c.accent,
              paddingHorizontal: 13,
              minHeight: 44,
              borderRadius: 10,
              gap: 8,
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: '800', color: c.paper }}>
              30 seasons
            </Text>
            <ArrowUpRight size={18} color={c.paper} />
          </View>
        </View>
      </Pressable>
      <View
        style={{
          flexDirection: compact ? 'row' : 'column',
          gap: 12,
          flexGrow: 1,
          flexBasis: compact ? undefined : '34%',
        }}
      >
        <Pressable
          nativeID="art-tile-book"
          accessibilityRole="button"
          onPress={() => open('Book', '9781684153435')}
          style={[
            tile,
            {
              flex: 1,
              height: side,
              backgroundColor: '#f6bb38',
              justifyContent: 'flex-end',
              padding: compact ? 12 : 20,
            },
          ]}
        >
          <Image
            source={src(
              'https://images.penguinrandomhouse.com/cover/9781684153435',
            )}
            style={{
              position: 'absolute',
              height: '112%',
              width: '45%',
              right: compact ? -10 : 5,
              top: '-8%',
              transform: [{ rotate: '13deg' }],
            }}
            resizeMode="contain"
          />
          <Text
            style={[
              stamp,
              { color: '#30230a', fontSize: compact ? 9 : 11, marginBottom: 7 },
            ]}
          >
            HARDCOVER
          </Text>
          <Text
            style={[
              title,
              {
                color: '#121724',
                fontSize: compact
                  ? Math.min(20, width * 0.056)
                  : Math.min(36, width * 0.034),
                lineHeight: compact ? 22 : 34,
              },
            ]}
          >
            {'SHATTERED\nGRID'}
          </Text>
        </Pressable>
        <Pressable
          nativeID="art-tile-prime"
          accessibilityRole="button"
          onPress={() => open('Issue', 'power-rangers-prime-2024-11')}
          style={[
            tile,
            {
              flex: 1,
              height: side,
              backgroundColor: '#50182d',
              justifyContent: 'flex-end',
              padding: compact ? 12 : 20,
            },
          ]}
        >
          <Image
            source={src(
              art +
                '2025/09/PowerRangers_Prime_011_Cover_E_Variant_Huset-675x1024.jpg',
            )}
            style={{
              position: 'absolute',
              width: '68%',
              height: '180%',
              right: -16,
              top: '-35%',
            }}
            resizeMode="cover"
          />
          <Text
            style={[
              stamp,
              { marginBottom: 7, fontSize: compact ? 9 : 11, color: '#ffcbba' },
            ]}
          >
            ISSUE 11
          </Text>
          <Text
            style={[
              title,
              {
                fontSize: compact
                  ? Math.min(21, width * 0.057)
                  : Math.min(36, width * 0.034),
                lineHeight: compact ? 23 : 34,
                textShadowColor: '#20030a',
                textShadowRadius: 8,
              },
            ]}
          >
            {'RANGERS\nPRIME'}
          </Text>
        </Pressable>
      </View>
    </View>
  )
}
