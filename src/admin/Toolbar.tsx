'use client'
import type { SaveState } from './saver.js'

export type PageStatus = 'changed' | 'draft' | 'published'

const statusText: Record<PageStatus, string> = { changed: 'Unpublished changes', draft: 'Draft', published: 'Published' }
const saveText: Partial<Record<SaveState, string>> = { failed: "Couldn't save", saved: 'Saved', saving: 'Saving', unsaved: 'Unsaved' }

type Props = {
  onPublish: () => void
  onRetry: () => void
  publishing: boolean
  saveState: SaveState
  status: PageStatus
}

/** Save state, page status and Publish (FR-EDIT-16, FR-EDIT-17). */
export const Toolbar = ({ onPublish, onRetry, publishing, saveState, status }: Props) => {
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
