'use client'
import type { SanitizedDocumentPermissions } from 'payload'

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'

import { BlockPicker } from './BlockPicker.js'
import { EditorShell } from './EditorShell.js'
import { type BlockMeta, editorReducer, initialState, newRow, type Row, rowLabel } from './editorState.js'
import { useConfig } from './payload-ui.js'
import { RowSettings } from './RowSettings.js'
import { createSaver, type SaveState } from './saver.js'
import { SectionList } from './SectionList.js'
import { type PageStatus, Toolbar } from './Toolbar.js'

export type EditorClientProps = {
  backHref: string
  blocks: BlockMeta[]
  collectionSlug: string
  docId: string
  docPermissions?: SanitizedDocumentPermissions
  locale?: string
  sections: Row[]
  status: PageStatus
  title: string
}

export const EditorClient = ({ backHref, blocks, collectionSlug, docId, docPermissions, locale, sections, status: initialStatus, title }: EditorClientProps) => {
  const [state, dispatch] = useReducer(editorReducer, sections, initialState)
  const bySlug = new Map(blocks.map((b) => [b.slug, b]))
  const list = useRef<HTMLOListElement>(null)
  const selected = state.sections.find((row) => row.id === state.selectedId)
  const onRowChange = useCallback((row: Row) => dispatch({ type: 'updateRow', row }), [])

  const { config } = useConfig()
  const api = `${config.serverURL}${config.routes.api}`
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [status, setStatus] = useState<PageStatus>(initialStatus)
  const [publishing, setPublishing] = useState(false)
  /** Where the picker inserts, or null when it's closed. */
  const [pickAt, setPickAt] = useState<null | number>(null)
  const saver = useMemo(() => {
    const url = `${api}/${collectionSlug}/${encodeURIComponent(docId)}?draft=true&autosave=true&depth=0${locale ? `&locale=${locale}` : ''}`
    return createSaver<Row[]>({
      onSaved: () => setStatus((s) => (s === 'draft' ? 'draft' : 'changed')),
      onState: setSaveState,
      save: async (rows) => {
        const res = await fetch(url, {
          body: JSON.stringify({ sections: rows }),
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          method: 'PATCH',
        })
        if (!res.ok) {
          throw new Error(`save failed: ${res.status}`)
        }
      },
    })
  }, [api, collectionSlug, docId, locale])

  // Every change to the working copy autosaves the draft; the copy the page loaded with doesn't.
  useEffect(() => {
    if (state.sections !== sections) {
      saver.schedule(state.sections)
    }
  }, [saver, sections, state.sections])

  // Leaving with an unsaved change asks first.
  useEffect(() => {
    if (saveState === 'idle' || saveState === 'saved') {
      return
    }
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saveState])

  const publish = async () => {
    setPublishing(true)
    try {
      const res = await fetch(`${api}/atelier/publish`, {
        body: JSON.stringify({ pageId: docId }),
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      if (res.ok) {
        setStatus('published')
      }
    } finally {
      setPublishing(false)
    }
  }

  // Back returns keyboard focus to the row that was open.
  useEffect(() => {
    if (!state.selectedId && state.focusId) {
      list.current?.querySelector<HTMLButtonElement>(`[data-row-id="${CSS.escape(state.focusId)}"]`)?.focus()
    }
  }, [state.focusId, state.selectedId])

  return (
    <EditorShell
      backHref={backHref}
      title={title}
      toolbar={<Toolbar onPublish={publish} onRetry={() => void saver.retry()} publishing={publishing} saveState={saveState} status={status} />}
    >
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
      ) : (
        <>
          {state.sections.length ? (
            <SectionList bySlug={bySlug} dispatch={dispatch} listRef={list} onAdd={setPickAt} rows={state.sections} />
          ) : (
            <p className="atelier-empty">Add your first section</p>
          )}
          <div className="atelier-add">
            <button className="btn btn--style-secondary btn--size-small" onClick={() => setPickAt(state.sections.length)} style={{ margin: 0 }} type="button">
              Add section
            </button>
          </div>
        </>
      )}
      {pickAt === null ? null : (
        <BlockPicker
          blocks={blocks}
          onClose={() => setPickAt(null)}
          onPick={(block) => dispatch({ type: 'insert', at: pickAt, row: newRow(block) })}
        />
      )}
    </EditorShell>
  )
}
