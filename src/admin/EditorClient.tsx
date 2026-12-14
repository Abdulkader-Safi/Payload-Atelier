'use client'
import type { SanitizedDocumentPermissions } from 'payload'

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'

import { deviceFor } from '../lib/responsive.js'
import { BlockPicker } from './BlockPicker.js'
import { DeviceContext } from './device.js'
import { EditorShell } from './EditorShell.js'
import { type BlockMeta, editorReducer, initialState, newRow, type Row, rowLabel } from './editorState.js'
import { useConfig } from './payload-ui.js'
import { readPrefs, writePrefs } from './prefs.js'
import { Preview } from './Preview.js'
import { RowSettings } from './RowSettings.js'
import { createSaver, type SaveState } from './saver.js'
import { SectionList } from './SectionList.js'
import { type PageStatus, Toolbar } from './Toolbar.js'

export type EditorClientProps = {
  backHref: string
  blocks: BlockMeta[]
  /** Responsive breakpoints, so responsive fields edit the device the preview shows (FR-RESP-03). */
  breakpoints: { mobile: number; tablet: number }
  /** Whether this user may publish this page; the server checks again (FR-PUB-06). */
  canPublish: boolean
  collectionSlug: string
  docId: string
  docPermissions?: SanitizedDocumentPermissions
  /** The published page's URL in this locale, when there is one. */
  liveUrl?: string
  locale?: string
  /** Every configured locale; the switcher hides when there's one or none (FR-EDIT-07). */
  locales: { code: string; label: string }[]
  /** The draft page with a preview token: what the iframe shows. */
  previewUrl: string
  /** Payload's revisions screen for this page (FR-PUB-04). */
  revisionsHref: string
  sections: Row[]
  status: PageStatus
  title: string
  /** Preview widths in pixels, widest first (FR-EDIT-06). */
  widths: number[]
}

export const EditorClient = ({ backHref, blocks, breakpoints, canPublish, collectionSlug, docId, docPermissions, liveUrl, locale, locales, previewUrl, revisionsHref, sections, status: initialStatus, title, widths }: EditorClientProps) => {
  const [state, dispatch] = useReducer(editorReducer, sections, initialState)
  const bySlug = new Map(blocks.map((b) => [b.slug, b]))
  const list = useRef<HTMLOListElement>(null)
  const selected = state.sections.find((row) => row.id === state.selectedId)
  const onRowChange = useCallback((row: Row) => dispatch({ type: 'updateRow', at: Date.now(), row }), [])

  const { config } = useConfig()
  const api = `${config.serverURL}${config.routes.api}`
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [status, setStatus] = useState<PageStatus>(initialStatus)
  const [publishing, setPublishing] = useState(false)
  /** Where the picker inserts, or null when it's closed. */
  const [pickAt, setPickAt] = useState<null | number>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const [width, setWidth] = useState(widths[0])
  // The last width is remembered per browser; read after mount so server and client render alike.
  useEffect(() => {
    const saved = readPrefs().width
    if (typeof saved === 'number' && widths.includes(saved)) {
      setWidth(saved)
    }
  }, [widths])
  const chooseWidth = (w: number) => {
    setWidth(w)
    writePrefs({ width: w })
  }
  // Switching locale reloads the editor in that locale, after any pending save lands.
  const chooseLocale = async (code: string) => {
    await saver.flush()
    const url = new URL(window.location.href)
    url.searchParams.set('locale', code)
    window.location.assign(url)
  }
  const [refreshing, setRefreshing] = useState(false)
  const [stylesOk, setStylesOk] = useState(true)
  const saver = useMemo(() => {
    const url = `${api}/${collectionSlug}/${encodeURIComponent(docId)}?draft=true&autosave=true&depth=0${locale ? `&locale=${locale}` : ''}`
    return createSaver<Row[]>({
      onSaved: () => {
        setStatus((s) => (s === 'draft' ? 'draft' : 'changed'))
        // the draft is stored: the preview re-renders it (FR-EDIT-04)
        setRefreshing(true)
        frame.current?.contentWindow?.postMessage({ type: 'atelier:refresh' }, window.location.origin)
      },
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

  // Every change to the working copy autosaves the draft, including an undo back to the copy
  // the page loaded with; loading itself doesn't.
  const scheduled = useRef(sections)
  useEffect(() => {
    if (state.sections !== scheduled.current) {
      scheduled.current = state.sections
      saver.schedule(state.sections)
    }
  }, [saver, state.sections])

  // Messages from the preview, accepted only from its own window and origin (FR-EDIT-08).
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.origin !== window.location.origin) {
        return
      }
      const data = e.data as { blockId?: string; stylesOk?: boolean; type?: string }
      if (data.type === 'atelier:select' && data.blockId) {
        dispatch({ id: data.blockId, type: 'select' })
      } else if (data.type === 'atelier:ready') {
        setStylesOk(data.stylesOk !== false)
      } else if (data.type === 'atelier:painted') {
        setRefreshing(false)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  // Keyboard shortcuts (FR-EDIT-19). In a text field, Ctrl/Cmd+Z stays the field's own undo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing = !!target?.closest('input, textarea, select, [contenteditable="true"], [role="combobox"]')
      const mod = e.metaKey || e.ctrlKey
      const key = e.key.toLowerCase()
      if (mod && key === 's') {
        e.preventDefault()
        void saver.flush()
      } else if (mod && !typing && (key === 'z' || key === 'y')) {
        e.preventDefault()
        dispatch({ type: key === 'y' || e.shiftKey ? 'redo' : 'undo' })
      } else if (key === 'escape' && !typing && !e.defaultPrevented && !document.querySelector('dialog[open]')) {
        dispatch({ type: 'back' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [saver])

  // Leaving with an unsaved change asks first.
  useEffect(() => {
    if (saveState === 'idle' || saveState === 'saved') {
      return
    }
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saveState])

  // A fresh signed link for the draft, to send to someone without a login (FR-PUB-05).
  const shareLink = async () => {
    const res = await fetch(`${api}/atelier/preview-link`, {
      body: JSON.stringify({ pageId: docId }),
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    })
    if (!res.ok) {
      throw new Error(`preview link failed: ${res.status}`)
    }
    const { expiresIn, url } = (await res.json()) as { expiresIn: number; url: string }
    return { expiresIn, url: new URL(url, window.location.origin).href }
  }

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
      preview={<Preview loading={refreshing} ref={frame} stylesOk={stylesOk} title={title} url={previewUrl} width={width} />}
      title={title}
      toolbar={
        <Toolbar
          breakpoints={breakpoints}
          canPublish={canPublish}
          canRedo={state.future.length > 0}
          canUndo={state.past.length > 0}
          liveUrl={liveUrl}
          locale={locale}
          locales={locales}
          onLocale={(code) => void chooseLocale(code)}
          onPublish={publish}
          onRedo={() => dispatch({ type: 'redo' })}
          onRetry={() => void saver.retry()}
          onShare={shareLink}
          onUndo={() => dispatch({ type: 'undo' })}
          onWidth={chooseWidth}
          previewUrl={previewUrl}
          publishing={publishing}
          revisionsHref={revisionsHref}
          saveState={saveState}
          status={status}
          width={width}
          widths={widths}
        />
      }
    >
      {selected ? (
        <section aria-label="Section settings" className="atelier-settings">
          <div className="atelier-settings__head">
            <button className="atelier-link" onClick={() => dispatch({ type: 'back' })} type="button">
              ← Sections
            </button>
            <h2>{rowLabel(selected, bySlug.get(selected.blockType))}</h2>
          </div>
          <DeviceContext value={deviceFor(width, breakpoints)}>
            <RowSettings
              collectionSlug={collectionSlug}
              docId={docId}
              docPermissions={docPermissions}
              key={`${selected.id}:${locale}:${state.version}`}
              locale={locale}
              onChange={onRowChange}
              row={selected}
            />
          </DeviceContext>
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
