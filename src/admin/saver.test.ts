import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createSaver, type SaveState } from './saver.js'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const setup = (save: (data: number) => Promise<void>) => {
  const states: SaveState[] = []
  const saved = vi.fn()
  const saver = createSaver({ onSaved: saved, onState: (s) => states.push(s), save })
  return { saved, saver, states }
}

describe('createSaver (FR-EDIT-16)', () => {
  it('saves once, 500 ms after the last change', async () => {
    const save = vi.fn(async () => {})
    const { saver, states } = setup(save)
    saver.schedule(1)
    await vi.advanceTimersByTimeAsync(300)
    saver.schedule(2)
    await vi.advanceTimersByTimeAsync(499)
    expect(save).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(save).toHaveBeenCalledExactlyOnceWith(2)
    expect(states.at(-1)).toBe('saved')
  })

  it('a change during a save queues one follow-up with the newest data', async () => {
    let release!: () => void
    const save = vi.fn((_: number) => new Promise<void>((resolve) => (release = resolve)))
    const { saver } = setup(save)
    saver.schedule(1)
    await vi.advanceTimersByTimeAsync(500)
    saver.schedule(2)
    saver.schedule(3)
    await vi.advanceTimersByTimeAsync(500)
    expect(save).toHaveBeenCalledTimes(1)
    release()
    await vi.advanceTimersByTimeAsync(0)
    expect(save).toHaveBeenCalledTimes(2)
    expect(save).toHaveBeenLastCalledWith(3)
  })

  it('retries at 1, 2 and 4 seconds, then fails and keeps the data for retry()', async () => {
    const save = vi.fn(async (_: number): Promise<void> => Promise.reject(new Error('offline')))
    const { saver, states } = setup(save)
    saver.schedule(7)
    await vi.advanceTimersByTimeAsync(500)
    expect(save).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1000)
    expect(save).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(2000)
    expect(save).toHaveBeenCalledTimes(3)
    await vi.advanceTimersByTimeAsync(4000)
    expect(save).toHaveBeenCalledTimes(4)
    expect(states.at(-1)).toBe('failed')

    save.mockImplementation(async () => {})
    await saver.retry()
    expect(save).toHaveBeenLastCalledWith(7)
    expect(states.at(-1)).toBe('saved')
  })
})
