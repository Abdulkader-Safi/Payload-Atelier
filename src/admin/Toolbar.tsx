'use client'
import { useState } from 'react'

import type { SaveState } from './saver.js'

import { DEVICE_LABELS, deviceFor } from '../lib/responsive.js'
import { Icon } from './icons.js'

export type PageStatus = 'changed' | 'draft' | 'published'

const statusText: Record<PageStatus, string> = { changed: 'Unpublished changes', draft: 'Draft', published: 'Published' }
const saveText: Partial<Record<SaveState, string>> = { failed: "Couldn't save", saved: 'Saved', saving: 'Saving', unsaved: 'Unsaved' }


const lifetime = (seconds: number) =>
  seconds % 86400 === 0 && seconds >= 172800 ? `${seconds / 86400} days` : seconds >= 7200 ? `${Math.round(seconds / 3600)} hours` : `${Math.round(seconds / 60)} minutes`

const NO_PUBLISH = "You can edit this page, but publishing it needs someone with publish access."

/** A share link for the draft, made when the menu opens (FR-PUB-05, FR-EDIT-20). */
const ShareLink = ({ onShare }: { onShare: () => Promise<{ expiresIn: number; url: string }> }) => {
  const [link, setLink] = useState<{ expiresIn: number; url: string } | null>(null)
  const url = link?.url
  const [state, setState] = useState<'copied' | 'failed' | 'idle' | 'loading'>('idle')
  const open = async (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    if (!e.currentTarget.open || state === 'loading') {
      return
    }
    setState('loading')
    try {
      setLink(await onShare())
      setState('idle')
    } catch {
      setState('failed')
    }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url!)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  return (
    <details className="atelier-menu" onToggle={(e) => void open(e)}>
      <summary className="atelier-tool" title="A link to the draft for people without a login">
        <Icon name="share" />
        <span className="atelier-tool__text">Share</span>
      </summary>
      <div className="atelier-menu__list atelier-share">
        {state === 'loading' ? <p aria-busy="true">Making a link</p> : null}
        {state === 'failed' && !url ? <p role="alert">Couldn't make a link. Try again.</p> : null}
        {url ? (
          <>
            <label htmlFor="atelier-share-url">Anyone with this link sees the draft, without logging in, for {lifetime(link.expiresIn)}.</label>
            <input id="atelier-share-url" onFocus={(e) => e.currentTarget.select()} readOnly value={url} />
            <button className="atelier-link" onClick={() => void copy()} type="button">
              {state === 'copied' ? 'Copied' : 'Copy link'}
            </button>
          </>
        ) : null}
      </div>
    </details>
  )
}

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
  canPublish: boolean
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
  /** Makes a share link for the draft. */
  onShare: () => Promise<{ expiresIn: number; url: string }>
  onUndo: () => void
  onWidth: (width: number) => void
  /** The draft, rendered with a preview token. */
  previewUrl: string
  publishing: boolean
  revisionsHref: string
  saveState: SaveState
  status: PageStatus
  width: number
  widths: number[]
}

/** Save state, page status and Publish (FR-EDIT-16, FR-EDIT-17). */
export const Toolbar = ({ breakpoints, canPublish, canRedo, canUndo, liveUrl, locale, locales, onLocale, onPublish, onRedo, onRetry, onShare, onUndo, onWidth, previewUrl, publishing, revisionsHref, saveState, status, width, widths }: Props) => {
  const busy = saveState === 'unsaved' || saveState === 'saving' || saveState === 'failed'
  return (
    <>
      <span className="atelier-badge" data-status={status}>
        {statusText[status]}
      </span>
      <div className="atelier-bar__center">
        <div aria-label="History" className="atelier-seg" role="group">
          <button aria-keyshortcuts="Control+Z Meta+Z" aria-label="Undo" disabled={!canUndo} onClick={onUndo} title="Undo (Ctrl or ⌘ + Z)" type="button">
            <Icon name="undo" />
          </button>
          <button aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z" aria-label="Redo" disabled={!canRedo} onClick={onRedo} title="Redo (Shift + Ctrl or ⌘ + Z)" type="button">
            <Icon name="redo" />
          </button>
        </div>
        <div aria-label="Preview width" className="atelier-seg atelier-widths" role="group">
          {widths.map((w) => {
            const device = deviceFor(w, breakpoints)
            const label = widths.filter((x) => deviceFor(x, breakpoints) === device).length > 1 ? `${w} px` : DEVICE_LABELS[device]
            return (
              <button aria-pressed={w === width} key={w} onClick={() => onWidth(w)} title={`${label}, ${w} px`} type="button">
                <Icon name={device} />
                <span className="atelier-tool__text">{label}</span>
              </button>
            )
          })}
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
      </div>
      <div className="atelier-bar__end">
        <span aria-live="polite" className="atelier-save" data-state={saveState}>
          {saveText[saveState]}
          {saveState === 'failed' ? (
            <button className="atelier-link" onClick={onRetry} type="button">
              Retry
            </button>
          ) : null}
        </span>
        <a className="atelier-tool" href={previewUrl} rel="noopener" target="_blank" title="Open the draft in a new tab">
          <Icon name="eye" />
          <span className="atelier-tool__text">Preview</span>
        </a>
        <ShareLink onShare={onShare} />
        <a className="atelier-tool" href={revisionsHref} title="Earlier versions of this page">
          <Icon name="history" />
          <span className="atelier-tool__text">Revisions</span>
        </a>
        {liveUrl && status !== 'draft' ? (
          <a className="atelier-tool" href={liveUrl} rel="noopener" target="_blank" title="The published page, in a new tab">
            <Icon name="external" />
            <span className="atelier-tool__text">View live</span>
          </a>
        ) : null}
        <details className="atelier-menu">
          <summary className="atelier-tool" title="Keyboard shortcuts">
            <Icon name="keyboard" />
            <span className="atelier-sr">Shortcuts</span>
          </summary>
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
        <button
          // aria-disabled, not disabled, so the reason stays reachable by hover and keyboard
          aria-disabled={!canPublish || undefined}
          className="btn btn--style-primary btn--size-small"
          disabled={canPublish && (busy || publishing || status === 'published')}
          onClick={canPublish ? onPublish : undefined}
          style={{ margin: 0 }}
          title={canPublish ? undefined : NO_PUBLISH}
          type="button"
        >
          {publishing ? 'Publishing' : 'Publish'}
        </button>
      </div>
    </>
  )
}
