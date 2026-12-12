'use client'
import { useEffect } from 'react'
import dynamic from 'next/dynamic'
const App = dynamic(() => import('@amerisatsu/app/App').then((m) => m.App), {
  ssr: false,
})
export default function Page() {
  useEffect(() => {
    let stop,
      disposed = false
    import('./motion')
      .then(({ mountMotion }) => {
        if (!disposed) stop = mountMotion()
      })
      .catch((e) => console.error('Motion unavailable', e))
    return () => {
      disposed = true
      stop?.()
    }
  }, [])
  return (
    <main
      style={{ height: '100dvh', display: 'flex', flexDirection: 'column' }}
    >
      <App preview={process.env.NEXT_PUBLIC_PREVIEW === '1'} />
    </main>
  )
}
