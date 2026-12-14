'use client'
import type { SanitizedDocumentPermissions } from 'payload'

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'

import { EditorShell } from './EditorShell.js'
import { type BlockMeta, editorReducer, initialState, type Row, rowLabel } from './editorState.js'
import { useConfig } from './payload-ui.js'
import { RowSettings } from './RowSettings.js'
import { createSaver, type SaveState } from './saver.js'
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
