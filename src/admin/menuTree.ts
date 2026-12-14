import type { StoredMenuItem } from '../globals/menus.js'

import { rowId } from './editorState.js'

export type Item = { id: string } & Omit<StoredMenuItem, 'children'>
/** The tree as a list: each item knows its depth, children follow their parent. */
export type Flat = { depth: number; item: Item }

export const flatten = (list: null | StoredMenuItem[] | undefined, depth = 0): Flat[] =>
  (list ?? []).flatMap(({ children, ...item }) => [{ depth, item: { ...item, id: item.id || rowId() } }, ...flatten(children, depth + 1)])

/** Back to the stored tree. `maxDepth` levels of `children` exist; empty ones stay empty arrays. */
export const toTree = (flat: Flat[], maxDepth: number): StoredMenuItem[] => {
  const root: StoredMenuItem[] = []
  const parents: StoredMenuItem[][] = [root]
  for (const { depth, item } of flat) {
    const node: StoredMenuItem = { ...item, ...(depth < maxDepth ? { children: [] } : {}) }
    parents[depth].push(node)
    parents[depth + 1] = node.children ?? []
  }
  return root
}

/** How many rows from `index` belong to that item: itself and everything deeper after it. */
export const subtreeSize = (flat: Flat[], index: number) => {
  let end = index + 1
  while (end < flat.length && flat[end].depth > flat[index].depth) {
    end++
  }
  return end - index
}

/** Moves an item with its children so it starts at `to` (an index in the list without them). */
export const moveSubtree = (flat: Flat[], from: number, to: number, maxDepth: number): Flat[] => {
  const size = subtreeSize(flat, from)
  const block = flat.slice(from, from + size)
  const rest = [...flat.slice(0, from), ...flat.slice(from + size)]
  const at = Math.max(0, Math.min(to, rest.length))
  return normalize([...rest.slice(0, at), ...block, ...rest.slice(at)], maxDepth)
}

/** Shifts an item and its children one level in (+1) or out (-1), when the tree allows it. */
export const shift = (flat: Flat[], index: number, by: -1 | 1, maxDepth: number): Flat[] => {
  const size = subtreeSize(flat, index)
  const block = flat.slice(index, index + size)
  const deepest = Math.max(...block.map((f) => f.depth))
  const target = flat[index].depth + by
  if (target < 0 || deepest + by > maxDepth || (by === 1 && (index === 0 || flat[index - 1].depth < flat[index].depth))) {
    return flat
  }
  return [...flat.slice(0, index), ...block.map((f) => ({ ...f, depth: f.depth + by })), ...flat.slice(index + size)]
}

/** No item deeper than one below the item before it, nor past the location's depth. */
const normalize = (flat: Flat[], maxDepth: number): Flat[] => {
  let prev = -1
  return flat.map((f) => {
    const depth = Math.min(f.depth, prev + 1, maxDepth)
    prev = depth
    return depth === f.depth ? f : { ...f, depth }
  })
}

