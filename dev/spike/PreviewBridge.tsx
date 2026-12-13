'use client'
import { useRouter } from 'next/navigation.js'
import { useEffect } from 'react'

// M0 spike 2: refresh on request, report back once the new render has painted.
export function PreviewBridge({ stamp }: { stamp: string }) {
  const router = useRouter()

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === 'atelier:refresh') {
        router.refresh()
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [router])

  useEffect(() => {
    // two frames: the first runs before paint, the second after it
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        window.parent.postMessage(
          { type: 'atelier:painted', at: performance.timeOrigin + performance.now(), stamp },
          window.location.origin,
        ),
      ),
    )
  }, [stamp])

  return null
}
