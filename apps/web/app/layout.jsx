import localFont from 'next/font/local'
const display = localFont({
  src: '../../../node_modules/@expo-google-fonts/barlow-condensed/800ExtraBold/BarlowCondensed_800ExtraBold.ttf',
  variable: '--ameri-display',
  display: 'swap',
})
export const metadata = {
  title: 'Amerisatsu • Series & collectors',
  description:
    'Explore American tokusatsu, compare seasons and meet the community.',
}
export default function Layout({ children }) {
  return (
    <html lang="en" className={display.variable}>
      <body style={{ margin: 0, background: '#0b1019' }}>{children}</body>
    </html>
  )
}
