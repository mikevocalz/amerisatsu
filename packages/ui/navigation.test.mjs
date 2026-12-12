import { expect, test } from 'bun:test'
import { resolveAdaptiveNavigationPlacement as resolve } from './adaptive-navigation.ts'
const base = {
  platform: 'android',
  folds: [],
  isRTL: false,
  heightDp: 840,
  sizeClass: 'compact',
}
test('Atelier placements for cover, tablet, phone, web and headset', () => {
  expect(resolve({ ...base, isFoldable: true }).position).toBe('right')
  expect(resolve({ ...base, isTablet: true }).position).toBe('right')
  expect(
    resolve({ ...base, isTablet: false, sizeClass: 'expanded' }).position,
  ).toBe('bottom')
  expect(resolve({ ...base, platform: 'web', isTablet: true }).position).toBe(
    'top',
  )
  expect(resolve({ ...base, isHeadset: true }).position).toBe('left')
})
