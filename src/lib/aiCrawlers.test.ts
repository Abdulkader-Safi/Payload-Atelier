import { describe, expect, it } from 'vitest'

import { aiCrawlers, aiRobotsGroups } from './aiCrawlers.js'

describe('AI crawlers', () => {
  it('adds host crawlers without duplicating built-in ones', () => {
    const list = aiCrawlers([{ label: 'x', token: 'GPTBot' }, { label: 'New', token: 'NewBot' }])
    expect(list.filter((c) => c.token === 'GPTBot')).toHaveLength(1)
    expect(list.at(-1)?.token).toBe('NewBot')
  })
  it('writes one Disallow group per blocked token, ignoring unknown ones', () => {
    expect(aiRobotsGroups(['GPTBot', 'ClaudeBot', 'Nope'], aiCrawlers())).toBe('User-agent: GPTBot\nDisallow: /\n\nUser-agent: ClaudeBot\nDisallow: /\n')
  })
})
