'use client'
import type { SanitizedDocumentPermissions } from 'payload'

import { useCallback, useEffect, useReducer, useRef } from 'react'

import { EditorShell } from './EditorShell.js'
import { type BlockMeta, editorReducer, initialState, type Row, rowLabel } from './editorState.js'
import { RowSettings } from './RowSettings.js'

export type EditorClientProps = {
  backHref: string
  blocks: BlockMeta[]
  collectionSlug: string
  docId: string
  docPermissions?: SanitizedDocumentPermissions
  locale?: string
  sections: Row[]
  title: string
}

export const EditorClient = ({ backHref, blocks, collectionSlug, docId, docPermissions, locale, sections, title }: EditorClientProps) => {
  const [state, dispatch] = useReducer(editorReducer, sections, initialState)
  const bySlug = new Map(blocks.map((b) => [b.slug, b]))
  const list = useRef<HTMLOListElement>(null)
  const selected = state.sections.find((row) => row.id === state.selectedId)
  const onRowChange = useCallback((row: Row) => dispatch({ type: 'updateRow', row }), [])

  // Back returns keyboard focus to the row that was open.
  useEffect(() => {
    if (!state.selectedId && state.focusId) {
      list.current?.querySelector<HTMLButtonElement>(`[data-row-id="${CSS.escape(state.focusId)}"]`)?.focus()
    }
  }, [state.focusId, state.selectedId])

  return (
    <EditorShell backHref={backHref} title={title}>
      {selected ? (
        <section aria-label="Section settings" className="atelier-settings">
          <div className="atelier-settings__head">
            <button className="atelier-link" onClick={() => dispatch({ type: 'back' })} type="button">
              ← Sections
            </button>
            <h2>{rowLabel(selected, bySlug.get(selected.blockType))}</h2>
          </div>
          <RowSettings
            collectionSlug={collectionSlug}
            docId={docId}
            docPermissions={docPermissions}
            key={`${selected.id}:${locale}`}
            locale={locale}
            onChange={onRowChange}
            row={selected}
          />
        </section>
      ) : state.sections.length ? (
        <ol className="atelier-rows" ref={list}>
          {state.sections.map((row) => {
            const block = bySlug.get(row.blockType)
            return (
              <li key={row.id}>
                <button
                  className="atelier-row"
                  data-hidden={row.hidden ? '' : undefined}
                  data-row-id={row.id}
                  disabled={!block}
                  onClick={() => dispatch({ id: row.id, type: 'select' })}
                  type="button"
                >
                  <span className="atelier-row__label">{rowLabel(row, block)}</span>
                  {block && block.label !== rowLabel(row, block) ? <span className="atelier-muted">{block.label}</span> : null}
                </button>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="atelier-empty">Add your first section</p>
      )}
    </EditorShell>
  )
}
