'use client'
import type { SaveState } from './saver.js'

import { DEVICE_LABELS, deviceFor } from '../lib/responsive.js'

export type PageStatus = 'changed' | 'draft' | 'published'

const statusText: Record<PageStatus, string> = { changed: 'Unpublished changes', draft: 'Draft', published: 'Published' }
const saveText: Partial<Record<SaveState, string>> = { failed: "Couldn't save", saved: 'Saved', saving: 'Saving', unsaved: 'Unsaved' }


/** Every editor shortcut, as the shortcuts list shows it (FR-EDIT-19). */
export const SHORTCUTS = [
  ['Ctrl or ⌘ + Z', 'Undo'],
  ['Shift + Ctrl or ⌘ + Z', 'Redo'],
  ['Ctrl or ⌘ + S', 'Save now'],
  ['Escape', 'Back to the section list'],
] as const

type Props = {
  /** Names each width by the device it falls in. */
  breakpoints: { mobile: number; tablet: number }
  /** Whether there's a change to redo or undo (FR-EDIT-15). */
  canRedo: boolean
  canUndo: boolean
  /** The published page; absent until the page is first published. */
  liveUrl?: string
  locale?: string
  locales: { code: string; label: string }[]
  onLocale: (code: string) => void
  onPublish: () => void
  onRedo: () => void
  onRetry: () => void
  onUndo: () => void
  onWidth: (width: number) => void
  /** The draft, rendered with a preview token. */
  previewUrl: string
  publishing: boolean
  saveState: SaveState
  status: PageStatus
  width: number
  widths: number[]
}

/** Save state, page status and Publish (FR-EDIT-16, FR-EDIT-17). */
export const Toolbar = ({ breakpoints, canRedo, canUndo, liveUrl, locale, locales, onLocale, onPublish, onRedo, onRetry, onUndo, onWidth, previewUrl, publishing, saveState, status, width, widths }: Props) => {
  const busy = saveState === 'unsaved' || saveState === 'saving' || saveState === 'failed'
  return (
    <>
      <div aria-label="History" className="atelier-widths" role="group">
        <button aria-keyshortcuts="Control+Z Meta+Z" disabled={!canUndo} onClick={onUndo} type="button">
          Undo
        </button>
        <button aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z" disabled={!canRedo} onClick={onRedo} type="button">
          Redo
        </button>
      </div>
      <details className="atelier-menu">
        <summary className="atelier-link">Shortcuts</summary>
        <dl aria-label="Keyboard shortcuts" className="atelier-menu__list atelier-shortcuts">
          {SHORTCUTS.map(([keys, what]) => (
            <div key={what}>
              <dt>
                <kbd>{keys}</kbd>
              </dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </details>
      <div aria-label="Preview width" className="atelier-widths" role="group">
        {widths.map((w) => (
          <button aria-pressed={w === width} key={w} onClick={() => onWidth(w)} title={`${w} px`} type="button">
            {widths.filter((x) => deviceFor(x, breakpoints) === deviceFor(w, breakpoints)).length > 1 ? `${w} px` : DEVICE_LABELS[deviceFor(w, breakpoints)]}
          </button>
        ))}
      </div>
      {locales.length > 1 ? (
        <select aria-label="Editing language" className="atelier-locale" onChange={(e) => onLocale(e.target.value)} value={locale}>
          {locales.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      ) : null}
      <span aria-live="polite" className="atelier-save" data-state={saveState}>
        {saveText[saveState]}
        {saveState === 'failed' ? (
          <button className="atelier-link" onClick={onRetry} type="button">
            Retry
          </button>
        ) : null}
      </span>
      <a className="atelier-link" href={previewUrl} rel="noopener" target="_blank">
        Preview
      </a>
      {liveUrl && status !== 'draft' ? (
        <a className="atelier-link" href={liveUrl} rel="noopener" target="_blank">
          View live
        </a>
      ) : null}
      <span className="atelier-badge" data-status={status}>
        {statusText[status]}
      </span>
      <button
        className="btn btn--style-primary btn--size-small"
        disabled={busy || publishing || status === 'published'}
        onClick={onPublish}
        style={{ margin: 0 }}
        type="button"
      >
        {publishing ? 'Publishing' : 'Publish'}
      </button>
    </>
  )
}
