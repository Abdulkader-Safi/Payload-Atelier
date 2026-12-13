/** One row of the `sections` blocks field, in the editing locale. */
export type Row = { [field: string]: unknown; blockType: string; id: string }

/** What the editor needs to know about a registered block. Plain data, so it crosses to the client. */
export type BlockMeta = { category?: string; icon?: string; label: string; labelField?: string; slug: string }

export type EditorState = {
  /** The row to focus when the list comes back, so Back keeps the keyboard place (FR-EDIT-02). */
  focusId: null | string
  sections: Row[]
  selectedId: null | string
}

export type EditorAction = { id: string; type: 'select' } | { row: Row; type: 'updateRow' } | { type: 'back' }

export const initialState = (sections: Row[]): EditorState => ({ focusId: null, sections, selectedId: null })

export const editorReducer = (state: EditorState, action: EditorAction): EditorState => {
  switch (action.type) {
    case 'back':
      return { ...state, focusId: state.selectedId, selectedId: null }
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
