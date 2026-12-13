'use client'
import { useForm } from '@payloadcms/ui'
import { useEffect, useRef } from 'react'

declare global {
  interface Window {
    __atelierLatency: number[]
  }
}

// M0 spike 2: 500 ms after the last keystroke, save the draft, then tell the preview to refresh.
export function Autosave({ action, frameId }: { action: string; frameId: string }) {
  const { getData } = useForm()
  const lastInput = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    window.__atelierLatency = []
    const onInput = () => {
      lastInput.current = performance.timeOrigin + performance.now()
      clearTimeout(timer.current)
      timer.current = setTimeout(async () => {
        await fetch(action, {
          body: JSON.stringify(getData()),
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          method: 'PATCH',
        })
        const frame = document.getElementById(frameId) as HTMLIFrameElement | null
        frame?.contentWindow?.postMessage({ type: 'atelier:refresh' }, window.location.origin)
      }, 500)
    }
    const onPainted = (e: MessageEvent) => {
      if (e.data?.type === 'atelier:painted' && lastInput.current) {
        window.__atelierLatency.push(Math.round(e.data.at - lastInput.current))
        lastInput.current = 0
      }
    }
    const form = document.getElementById('spike-form')
    form?.addEventListener('input', onInput)
    window.addEventListener('message', onPainted)
    return () => {
      form?.removeEventListener('input', onInput)
      window.removeEventListener('message', onPainted)
    }
  }, [action, frameId, getData])

  return null
}
