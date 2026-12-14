import { describe, expect, it } from 'vitest'

import { type Flat, flatten, moveSubtree, shift, toTree } from './menuTree.js'

const item = (id: string) => ({ id, label: id.toUpperCase() })
const shape = (flat: Flat[]) => flat.map((f) => `${'-'.repeat(f.depth)}${f.item.id}`)

describe('menu tree (FR-MENU-02)', () => {
  const stored = [{ ...item('a'), children: [item('a1'), item('a2')] }, { ...item('b'), children: [] }, item('c')]

  it('flattens and rebuilds the stored tree, with children down to the depth only', () => {
    const flat = flatten(stored)
    expect(shape(flat)).toEqual(['a', '-a1', '-a2', 'b', 'c'])
    expect(toTree(flat, 1)).toEqual([
      { ...item('a'), children: [{ ...item('a1') }, { ...item('a2') }] },
      { ...item('b'), children: [] },
      { ...item('c'), children: [] },
    ])
    expect(toTree(flatten([item('x')]), 0)).toEqual([item('x')])
  })

  it('moves an item with its children', () => {
    expect(shape(moveSubtree(flatten(stored), 0, 2, 1))).toEqual(['b', 'c', 'a', '-a1', '-a2'])
  })

  it('nests under the item above and promotes back out, with children', () => {
    const flat = flatten(stored)
    const nested = shift(flat, 3, 1, 1) // b under a
    expect(shape(nested)).toEqual(['a', '-a1', '-a2', '-b', 'c'])
    expect(shape(shift(nested, 3, -1, 1))).toEqual(shape(flat))
    // a has children, so nesting it would go past depth 1; the first item has nothing above it
    expect(shift(flat, 0, 1, 1)).toBe(flat)
    // a location with no children allowed never nests
    const flatOnly = flatten([item('x'), item('y')])
    expect(shift(flatOnly, 1, 1, 0)).toBe(flatOnly)
  })

  it('a moved child landing first becomes a top-level item', () => {
    expect(shape(moveSubtree(flatten(stored), 1, 0, 1))).toEqual(['a1', 'a', '-a2', 'b', 'c'])
  })
})
