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
}

export type EditorState = {
  /** The row to focus when the list comes back, so Back keeps the keyboard place (FR-EDIT-02). */
  focusId: null | string
  sections: Row[]
  selectedId: null | string
}

export type EditorAction =
  | { at: number; row: Row; type: 'insert' }
  | { id: string; type: 'select' }
  | { row: Row; type: 'updateRow' }
  | { type: 'back' }

export const initialState = (sections: Row[]): EditorState => ({ focusId: null, sections, selectedId: null })

export const editorReducer = (state: EditorState, action: EditorAction): EditorState => {
  switch (action.type) {
    case 'back':
      return { ...state, focusId: state.selectedId, selectedId: null }
    case 'insert': {
      const at = Math.max(0, Math.min(action.at, state.sections.length))
      const sections = [...state.sections.slice(0, at), action.row, ...state.sections.slice(at)]
      // a new row opens straight into its settings
      return { ...state, focusId: null, sections, selectedId: action.row.id }
    }
    case 'select':
      return state.sections.some((row) => row.id === action.id) ? { ...state, focusId: null, selectedId: action.id } : state
    case 'updateRow':
      return { ...state, sections: state.sections.map((row) => (row.id === action.row.id ? action.row : row)) }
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
