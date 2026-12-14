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
  sections: Row[]
  status: PageStatus
  title: string
  /** Preview widths in pixels, widest first (FR-EDIT-06). */
  widths: number[]
}

export const EditorClient = ({ backHref, blocks, breakpoints, collectionSlug, docId, docPermissions, liveUrl, locale, locales, previewUrl, sections, status: initialStatus, title, widths }: EditorClientProps) => {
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

  // Every change to the working copy autosaves the draft; the copy the page loaded with doesn't.
  useEffect(() => {
    if (state.sections !== sections) {
      saver.schedule(state.sections)
    }
  }, [saver, sections, state.sections])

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
      preview={<Preview loading={refreshing} ref={frame} stylesOk={stylesOk} title={title} url={previewUrl} width={width} />}
      title={title}
      toolbar={
        <Toolbar
          breakpoints={breakpoints}
          liveUrl={liveUrl}
          locale={locale}
          locales={locales}
          onLocale={(code) => void chooseLocale(code)}
          onPublish={publish}
          onRetry={() => void saver.retry()}
          onWidth={chooseWidth}
          previewUrl={previewUrl}
          publishing={publishing}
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
              key={`${selected.id}:${locale}`}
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
