'use client'
import type { SaveState } from './saver.js'

export type PageStatus = 'changed' | 'draft' | 'published'

const statusText: Record<PageStatus, string> = { changed: 'Unpublished changes', draft: 'Draft', published: 'Published' }
const saveText: Partial<Record<SaveState, string>> = { failed: "Couldn't save", saved: 'Saved', saving: 'Saving', unsaved: 'Unsaved' }

type Props = {
  /** The published page; absent until the page is first published. */
  liveUrl?: string
  onPublish: () => void
  onRetry: () => void
  /** The draft, rendered with a preview token. */
  previewUrl: string
  publishing: boolean
  saveState: SaveState
  status: PageStatus
}

/** Save state, page status and Publish (FR-EDIT-16, FR-EDIT-17). */
export const Toolbar = ({ liveUrl, onPublish, onRetry, previewUrl, publishing, saveState, status }: Props) => {
  const busy = saveState === 'unsaved' || saveState === 'saving' || saveState === 'failed'
  return (
    <>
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
