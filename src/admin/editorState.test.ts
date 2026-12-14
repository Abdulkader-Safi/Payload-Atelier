import { describe, expect, it } from 'vitest'

import { type EditorAction, editorReducer, HISTORY_LIMIT, initialState, newRow, type Row, rowLabel } from './editorState.js'

const ids = (rows: Row[]) => rows.map((r) => r.id)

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

describe('move, duplicate and hide (FR-EDIT-11 to FR-EDIT-13)', () => {
  const three: Row[] = [...rows, { id: 'c', blockType: 'hero' }]
  it('moves a row and keeps focus on it', () => {
    const next = editorReducer(initialState(three), { id: 'a', type: 'move', to: 2 })
    expect(ids(next.sections)).toEqual(['b', 'c', 'a'])
    expect(next.focusId).toBe('a')
    expect(ids(editorReducer(next, { id: 'a', type: 'move', to: 1 }).sections)).toEqual(['b', 'a', 'c'])
  })
  it('ignores a move past either end', () => {
    expect(ids(editorReducer(initialState(three), { id: 'a', type: 'move', to: -1 }).sections)).toEqual(['a', 'b', 'c'])
    expect(ids(editorReducer(initialState(three), { id: 'c', type: 'move', to: 9 }).sections)).toEqual(['a', 'b', 'c'])
  })
  it('duplicates directly below with new ids all the way down, leaving the original alone', () => {
    const faq: Row = { id: 'f', blockType: 'faq', children: [{ id: 'n1', blockType: 'note' }], items: [{ id: 'i1', q: 'Why?' }] }
    const next = editorReducer(initialState([faq, rows[0]]), { id: 'f', type: 'duplicate' })
    const copy = next.sections[1]
    expect(next.sections.map((r) => r.blockType)).toEqual(['faq', 'faq', 'hero'])
    expect(copy.id).not.toBe('f')
    expect((copy.items as { id: string; q: string }[])[0]).toMatchObject({ q: 'Why?' })
    expect((copy.items as { id: string }[])[0].id).not.toBe('i1')
    expect((copy.children as { id: string }[])[0].id).not.toBe('n1')
    ;(copy.items as { q: string }[])[0].q = 'changed'
    expect((faq.items as { q: string }[])[0].q).toBe('Why?')
  })
  it('toggles hidden', () => {
    const once = editorReducer(initialState(rows), { id: 'a', type: 'toggleHidden' })
    expect(once.sections[0].hidden).toBe(true)
    expect(editorReducer(once, { id: 'a', type: 'toggleHidden' }).sections[0].hidden).toBe(false)
  })
})

describe('delete, undo and redo (FR-EDIT-14, FR-EDIT-15)', () => {
  const three: Row[] = [...rows, { id: 'c', blockType: 'hero' }]
  const run = (actions: EditorAction[], from = initialState(three)) => actions.reduce(editorReducer, from)

  it('deletes a row, closes its settings, and undo puts it back in place', () => {
    const deleted = run([{ id: 'b', type: 'select' }, { id: 'b', type: 'delete' }])
    expect(ids(deleted.sections)).toEqual(['a', 'c'])
    expect(deleted.selectedId).toBeNull()
    expect(ids(editorReducer(deleted, { type: 'undo' }).sections)).toEqual(['a', 'b', 'c'])
  })

  it('undoes ten mixed changes back to the opening state and redoes them', () => {
    const start = initialState(three)
    const changes: EditorAction[] = [
      { id: 'a', type: 'move', to: 2 },
      { id: 'b', type: 'toggleHidden' },
      { id: 'c', type: 'duplicate' },
      { type: 'updateRow', at: 0, row: { id: 'b', blockType: 'hero', heading: 'One' } },
      { type: 'updateRow', at: 1000, row: { id: 'c', blockType: 'hero', heading: 'Two' } },
      { type: 'insert', at: 2, row: { id: 'n', blockType: 'hero' } },
      { id: 'a', type: 'delete' },
      { id: 'b', type: 'move', to: 3 },
      { id: 'c', type: 'toggleHidden' },
      { id: 'n', type: 'duplicate' },
    ]
    const end = run(changes, start)
    expect(end.past).toHaveLength(10)
    const undone = run(Array<EditorAction>(10).fill({ type: 'undo' }), end)
    expect(undone.sections).toEqual(start.sections)
    expect(editorReducer(undone, { type: 'undo' })).toBe(undone)
    expect(run(Array<EditorAction>(10).fill({ type: 'redo' }), undone).sections).toEqual(end.sections)
  })

  it('merges typing in one row into one step, and a new change clears redo', () => {
    const typed = run([
      { type: 'updateRow', at: 0, row: { id: 'a', blockType: 'hero', heading: 'H' } },
      { type: 'updateRow', at: 300, row: { id: 'a', blockType: 'hero', heading: 'He' } },
      { type: 'updateRow', at: 600, row: { id: 'a', blockType: 'hero', heading: 'Hey' } },
      { type: 'updateRow', at: 1200, row: { id: 'a', blockType: 'hero', heading: 'Hey!' } },
    ])
    expect(typed.past).toHaveLength(2)
    const back = editorReducer(typed, { type: 'undo' })
    expect(back.sections[0].heading).toBe('Hey')
    expect(back.version).toBe(1)
    expect(editorReducer(back, { id: 'a', type: 'toggleHidden' }).future).toEqual([])
  })

  it('keeps at most 100 steps', () => {
    const many = run(Array.from({ length: 120 }, () => ({ id: 'a', type: 'toggleHidden' }) as EditorAction))
    expect(many.past).toHaveLength(HISTORY_LIMIT)
  })

  it('closes the settings when undo removes the open row', () => {
    const added = run([{ type: 'insert', at: 0, row: { id: 'n', blockType: 'hero' } }])
    expect(added.selectedId).toBe('n')
    expect(editorReducer(added, { type: 'undo' }).selectedId).toBeNull()
  })
})
