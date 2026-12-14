import { describe, expect, it } from 'vitest'

import { Graph, node, plainText, prune, question } from './graph.js'

describe('JSON-LD graph', () => {
  it('prunes empty values but keeps 0, false and bare @id references', () => {
    expect(prune({ a: null, b: '', c: [], d: 0, e: false, f: { '@id': 'x' }, g: { '@type': 'Person' }, h: [{ '@type': 'Place' }] })).toEqual({ d: 0, e: false, f: { '@id': 'x' } })
    expect(node({ name: '', '@id': 'a', '@type': 'Thing' })).toBeNull()
  })

  it('merges nodes that share an @id: lists concatenate, a repeated @type stays a string', () => {
    const g = new Graph()
    g.add({ '@id': 'p#faq', '@type': 'FAQPage', mainEntity: [{ name: 'A' }] })
    g.add({ '@id': 'p#faq', '@type': 'FAQPage', mainEntity: [{ name: 'B' }] })
    const [faq] = g.toObject()['@graph'] as Record<string, unknown>[]
    expect(faq['@type']).toBe('FAQPage')
    expect(faq.mainEntity).toEqual([{ name: 'A' }, { name: 'B' }])
  })

  it('escapes text that could close the script element, and leaves Arabic alone', () => {
    const json = new Graph().add({ name: '</script><img onerror=1> & \'q\' مرحبا', '@id': 'x' }).toJson()
    expect(json).not.toMatch(/[<>&']/)
    expect(json).toContain('مرحبا')
    expect(JSON.parse(json)['@graph'][0].name).toBe('</script><img onerror=1> & \'q\' مرحبا')
  })

  it('drops a question without an answer, and reads rich text as plain text', () => {
    expect(question('Why?', '')).toBeNull()
    const rich = { root: { children: [{ type: 'paragraph', children: [{ text: 'Because ' }, { text: 'it works.' }] }] } }
    expect(question('<b>Why?</b>', rich)).toEqual({ name: 'Why?', '@type': 'Question', acceptedAnswer: { '@type': 'Answer', text: 'Because it works.' } })
    expect(plainText(rich)).toBe('Because it works.')
  })
})
