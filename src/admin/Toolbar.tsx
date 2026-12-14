'use client'
import type { SaveState } from './saver.js'

import { DEVICE_LABELS, deviceFor } from '../lib/responsive.js'

export type PageStatus = 'changed' | 'draft' | 'published'

const statusText: Record<PageStatus, string> = { changed: 'Unpublished changes', draft: 'Draft', published: 'Published' }
const saveText: Partial<Record<SaveState, string>> = { failed: "Couldn't save", saved: 'Saved', saving: 'Saving', unsaved: 'Unsaved' }


type Props = {
  /** Names each width by the device it falls in. */
  breakpoints: { mobile: number; tablet: number }
  /** The published page; absent until the page is first published. */
  liveUrl?: string
  locale?: string
  locales: { code: string; label: string }[]
  onLocale: (code: string) => void
  onPublish: () => void
  onRetry: () => void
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
export const Toolbar = ({ breakpoints, liveUrl, locale, locales, onLocale, onPublish, onRetry, onWidth, previewUrl, publishing, saveState, status, width, widths }: Props) => {
  const busy = saveState === 'unsaved' || saveState === 'saving' || saveState === 'failed'
  return (
    <>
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
