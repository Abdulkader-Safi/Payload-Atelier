export type SaveState = 'failed' | 'idle' | 'saved' | 'saving' | 'unsaved'

type Options<T> = {
  debounceMs?: number
  onSaved?: () => void
  onState: (state: SaveState) => void
  /** Waits before each retry; a save that fails them all reports 'failed'. */
  retryDelays?: number[]
  save: (data: T) => Promise<void>
}

/**
 * Draft autosave (FR-EDIT-16): debounced, one save in flight, a change during a save queues
 * one follow-up, retries at 1 s, 2 s and 4 s. The latest data stays here after a failure,
 * so `retry()` sends it.
 */
export const createSaver = <T>({ debounceMs = 500, onSaved, onState, retryDelays = [1000, 2000, 4000], save }: Options<T>) => {
  let latest: { data: T } | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let inFlight = false
  let queued = false
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  const flush = async (): Promise<void> => {
    clearTimeout(timer)
    timer = undefined
    if (!latest) {
      return
    }
    if (inFlight) {
      queued = true
      return
    }
    inFlight = true
    const { data } = latest
    latest = undefined
    onState('saving')
    for (let attempt = 0; ; attempt++) {
      try {
        await save(data)
        break
      } catch {
        if (attempt >= retryDelays.length) {
          inFlight = false
          queued = false
          // keep the newest data: a change made meanwhile wins over the one that failed
          latest ??= { data }
          onState('failed')
          return
        }
        await wait(retryDelays[attempt])
      }
    }
    inFlight = false
    onSaved?.()
    if (queued || latest) {
      queued = false
      return flush()
    }
    onState('saved')
  }

  return {
    /** Sends any pending change now, skipping the debounce. */
    flush,
    retry: flush,
    schedule(data: T) {
      latest = { data }
      clearTimeout(timer)
      if (!inFlight) {
        onState('unsaved')
      }
      timer = setTimeout(() => void flush(), debounceMs)
    },
  }
}
