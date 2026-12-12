'use client'
import dynamic from 'next/dynamic'
const App = dynamic(() => import('@amerisatsu/app/App').then((m) => m.App), {
  ssr: false,
})
export default function Page() {
  return (
    <main
      style={{ height: '100dvh', display: 'flex', flexDirection: 'column' }}
    >
      <App />
    </main>
  )
}
