/** One row of the `sections` blocks field, in the editing locale. */
export type Row = { [field: string]: unknown; blockType: string; id: string }

/** What the editor needs to know about a registered block. Plain data, so it crosses to the client. */
export type BlockMeta = {
  category?: string
  /** Starting values for a new row, already narrowed to the editing locale. */
  defaults?: Record<string, unknown>
  icon?: string
  label: string
  labelField?: string
  slug: string
  thumbnail?: string
}

export type EditorState = {
  /** The row to focus when the list comes back, so Back keeps the keyboard place (FR-EDIT-02). */
  focusId: null | string
  /** Redo stack, newest first (FR-EDIT-15). */
  future: Row[][]
  /** The row and time of the last field edit, so typing in one row merges into one undo step. */
  lastEdit: { at: number; id: string } | null
  /** Undo stack, newest last, at most HISTORY_LIMIT entries. */
  past: Row[][]
  sections: Row[]
  selectedId: null | string
  /** Bumped by undo and redo, so an open settings form rebuilds from the restored row. */
  version: number
}

export const HISTORY_LIMIT = 100
/** Field edits to one row closer together than this are one undo step. */
export const COALESCE_MS = 400

export type EditorAction =
  | { at: number; row: Row; type: 'insert' }
  | { at?: number; row: Row; type: 'updateRow' }
  | { id: string; to: number; type: 'move' }
  | { id: string; type: 'delete' }
  | { id: string; type: 'duplicate' }
  | { id: string; type: 'select' }
  | { id: string; type: 'toggleHidden' }
  | { type: 'back' }
  | { type: 'redo' }
  | { type: 'undo' }

export const initialState = (sections: Row[]): EditorState => ({ focusId: null, future: [], lastEdit: null, past: [], sections, selectedId: null, version: 0 })

/** Every change to the sections goes through here, so each one is a single undo step. */
export const editorReducer = (state: EditorState, action: EditorAction): EditorState => {
  if (action.type === 'undo' || action.type === 'redo') {
    const from = action.type === 'undo' ? state.past : state.future
    if (!from.length) {
      return state
    }
    const sections = action.type === 'undo' ? from[from.length - 1] : from[0]
    const rest = action.type === 'undo' ? from.slice(0, -1) : from.slice(1)
    const selectedId = sections.some((row) => row.id === state.selectedId) ? state.selectedId : null
    return {
      ...state,
      focusId: selectedId ? null : state.selectedId,
      future: action.type === 'undo' ? [state.sections, ...state.future] : rest,
      lastEdit: null,
      past: action.type === 'undo' ? rest : [...state.past, state.sections],
      sections,
      selectedId,
      version: state.version + 1,
    }
  }
  const next = apply(state, action)
  if (next.sections === state.sections) {
    return next
  }
  const edit = action.type === 'updateRow' && action.at !== undefined ? { id: action.row.id, at: action.at } : null
  // typing in one row merges into the step it started
  const merge = edit && state.lastEdit && state.lastEdit.id === edit.id && edit.at - state.lastEdit.at < COALESCE_MS
  return { ...next, future: [], lastEdit: edit, past: merge ? state.past : [...state.past, state.sections].slice(-HISTORY_LIMIT) }
}

const apply = (state: EditorState, action: Exclude<EditorAction, { type: 'redo' } | { type: 'undo' }>): EditorState => {
  switch (action.type) {
    case 'back':
      return { ...state, focusId: state.selectedId, selectedId: null }
    case 'delete': {
      const sections = state.sections.filter((row) => row.id !== action.id)
      if (sections.length === state.sections.length) {
        return state
      }
      return { ...state, focusId: null, sections, selectedId: state.selectedId === action.id ? null : state.selectedId }
    }
    case 'duplicate': {
      const at = state.sections.findIndex((row) => row.id === action.id)
      if (at < 0) {
        return state
      }
      const copy = withNewIds(state.sections[at])
      return { ...state, focusId: copy.id, sections: [...state.sections.slice(0, at + 1), copy, ...state.sections.slice(at + 1)] }
    }
    case 'insert': {
      const at = Math.max(0, Math.min(action.at, state.sections.length))
      const sections = [...state.sections.slice(0, at), action.row, ...state.sections.slice(at)]
      // a new row opens straight into its settings
      return { ...state, focusId: null, sections, selectedId: action.row.id }
    }
    case 'move': {
      const from = state.sections.findIndex((row) => row.id === action.id)
      const to = Math.max(0, Math.min(action.to, state.sections.length - 1))
      if (from < 0 || from === to) {
        return state
      }
      const sections = [...state.sections]
      sections.splice(to, 0, ...sections.splice(from, 1))
      return { ...state, focusId: action.id, sections }
    }
    case 'select':
      return state.sections.some((row) => row.id === action.id) ? { ...state, focusId: null, selectedId: action.id } : state
    case 'toggleHidden':
      return { ...state, sections: state.sections.map((row) => (row.id === action.id ? { ...row, hidden: !row.hidden } : row)) }
    case 'updateRow':
      return state.sections.some((row) => row.id === action.row.id)
        ? { ...state, sections: state.sections.map((row) => (row.id === action.row.id ? action.row : row)) }
        : state
  }
}

/** The row's label: its `labelField` value when that's non-empty text, otherwise the block's label (FR-BLOCK-09). */
export const rowLabel = (row: Row, block: BlockMeta | undefined): string => {
  if (!block) {
    return `Unknown block ${row.blockType}`
  }
  const value = block.labelField ? row[block.labelField] : undefined
  return typeof value === 'string' && value.trim() ? value.trim() : block.label
}

/** A row id in the shape Payload gives block rows: 24 hex characters. */
export const rowId = (): string => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('')

export const newRow = (block: BlockMeta): Row => ({ ...structuredClone(block.defaults ?? {}), id: rowId(), blockType: block.slug, hidden: false })

/**
 * A deep copy with a fresh `id` on the row and on every nested row (array items, child
 * blocks). Postgres keys array rows by id, so a copy that kept them would clash on save.
 */
export const withNewIds = <T>(value: T): T => {
  if (Array.isArray(value)) {
    return value.map(withNewIds) as T
  }
  if (value && typeof value === 'object') {
    const copy = Object.fromEntries(Object.entries(value).map(([key, v]) => [key, withNewIds(v)]))
    if (typeof copy.id === 'string') {
      copy.id = rowId()
    }
    return copy as T
  }
  return value
}
