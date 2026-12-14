import { describe, expect, it } from 'vitest'

import { editorReducer, initialState, newRow, type Row, rowLabel } from './editorState.js'

const hero = { slug: 'hero', label: 'Hero', labelField: 'heading' }
const rows: Row[] = [
  { id: 'a', blockType: 'hero', heading: 'We build for the Gulf' },
  { id: 'b', blockType: 'hero', heading: '  ' },
]

describe('rowLabel (FR-BLOCK-09)', () => {
  it('uses the labelField value', () => expect(rowLabel(rows[0], hero)).toBe('We build for the Gulf'))
  it('falls back to the block label when the value is blank', () => expect(rowLabel(rows[1], hero)).toBe('Hero'))
  it('falls back when the block names no labelField', () => expect(rowLabel(rows[0], { slug: 'hero', label: 'Hero' })).toBe('Hero'))
  it('names an unknown block', () => expect(rowLabel({ id: 'x', blockType: 'gone' }, undefined)).toBe('Unknown block gone'))
})

describe('editorReducer (FR-EDIT-02)', () => {
  it('select then back returns to the list focused on the same row', () => {
    const selected = editorReducer(initialState(rows), { id: 'b', type: 'select' })
    expect(selected.selectedId).toBe('b')
    const back = editorReducer(selected, { type: 'back' })
    expect(back).toMatchObject({ focusId: 'b', selectedId: null })
  })
  it('ignores selecting a row that does not exist', () => {
    const state = initialState(rows)
    expect(editorReducer(state, { id: 'nope', type: 'select' })).toBe(state)
  })
  it('updateRow replaces only that row', () => {
    const next = editorReducer(initialState(rows), { type: 'updateRow', row: { ...rows[1], heading: 'New' } })
    expect(next.sections[1].heading).toBe('New')
    expect(next.sections[0]).toBe(rows[0])
  })
})

describe('insert (FR-EDIT-10)', () => {
  it('"add below" on section 2 makes the new section third, and opens it', () => {
    const three = [...rows, { id: 'c', blockType: 'hero' }]
    const row = newRow({ slug: 'hero', defaults: { heading: 'Hi' }, label: 'Hero' })
    const next = editorReducer(initialState(three), { type: 'insert', at: 2, row })
    expect(next.sections.map((r) => r.id)).toEqual(['a', 'b', row.id, 'c'])
    expect(next.selectedId).toBe(row.id)
  })
  it('a new row gets a Payload-shaped id and its own copy of the defaults', () => {
    const defaults = { items: [{ q: 'x' }] }
    const row = newRow({ slug: 'faq', defaults, label: 'FAQ' })
    expect(row.id).toMatch(/^[0-9a-f]{24}$/)
    expect(row).toMatchObject({ blockType: 'faq', hidden: false, items: [{ q: 'x' }] })
    expect(row.items).not.toBe(defaults.items)
  })
})
