'use client'
import { useRouter } from 'next/navigation.js'
import { useEffect } from 'react'

/** Probes one class from Atelier's Tailwind entry: if it has no effect, the site's CSS doesn't include it. */
const stylesLoaded = () => {
  const probe = document.createElement('div')
  // a token colour class the bundled blocks use, so Atelier's entry always generates it
  probe.className = 'bg-atelier-primary'
  probe.setAttribute('aria-hidden', 'true')
  document.body.append(probe)
  const ok = !['', 'rgba(0, 0, 0, 0)', 'transparent'].includes(getComputedStyle(probe).backgroundColor)
  probe.remove()
  return ok
}

/**
 * The preview script, rendered only for a valid preview token (FR-EDIT-03 to FR-EDIT-08).
 * Talks to the editor only, with the origin checked both ways (same origin in one app).
 */
export function PreviewBridge() {
  const router = useRouter()

  useEffect(() => {
    const origin = window.location.origin
    const tell = (data: object) => window.parent.postMessage(data, origin)

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== window.parent) {
        return
      }
      if (e.data?.type === 'atelier:refresh') {
        // a server re-render keeps scroll position and the stylesheet: no flash (FR-EDIT-05)
        router.refresh()
      }
    }
    // Clicking a section selects it in the editor; links don't navigate away from the page being edited.
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null
      if (target?.closest('a')) {
        e.preventDefault()
      }
      const block = target?.closest('[data-atelier-block]')
      if (block) {
        tell({ type: 'atelier:select', blockId: block.getAttribute('data-atelier-block') })
      }
    }
    window.addEventListener('message', onMessage)
    document.addEventListener('click', onClick, true)
    tell({ type: 'atelier:ready', stylesOk: stylesLoaded() })
    return () => {
      window.removeEventListener('message', onMessage)
      document.removeEventListener('click', onClick, true)
    }
  }, [router])

  // After every render (the first and each refresh), say it's on screen: two frames, so after paint.
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => window.parent.postMessage({ type: 'atelier:painted', at: performance.timeOrigin + performance.now() }, window.location.origin)))
  })

  return null
}
