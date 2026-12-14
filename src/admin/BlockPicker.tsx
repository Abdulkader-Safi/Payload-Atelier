'use client'
import { useEffect, useRef, useState } from 'react'

import type { BlockMeta } from './editorState.js'

import { BlockIcon } from './icons.js'

type Props = { blocks: BlockMeta[]; onClose: () => void; onPick: (block: BlockMeta) => void }

/** Allowed blocks grouped by category, with search (FR-EDIT-09). A native modal dialog. */
export const BlockPicker = ({ blocks, onClose, onPick }: Props) => {
  const dialog = useRef<HTMLDialogElement>(null)
  const [q, setQ] = useState('')
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  const term = q.trim().toLowerCase()
  const groups = new Map<string, BlockMeta[]>()
  for (const block of blocks) {
    if (!term || block.label.toLowerCase().includes(term)) {
      const category = block.category || 'Content'
      groups.set(category, [...(groups.get(category) ?? []), block])
    }
  }

  return (
    <dialog aria-label="Add section" className="atelier-picker" onClose={onClose} ref={dialog}>
      <div className="atelier-picker__head">
        <input aria-label="Search sections" onChange={(e) => setQ(e.target.value)} placeholder="Search sections" type="search" value={q} />
        <button aria-label="Close" className="atelier-link" onClick={() => dialog.current?.close()} type="button">
          Close
        </button>
      </div>
      {[...groups].map(([category, list]) => (
        <section aria-label={category} key={category}>
          <h3>{category}</h3>
          <ul>
            {list.map((block) => (
              <li key={block.slug}>
                <button
                  className="atelier-picker__block"
                  onClick={() => {
                    onPick(block)
                    dialog.current?.close()
                  }}
                  type="button"
                >
                  {block.thumbnail ? <img alt="" className="atelier-picker__thumb" loading="lazy" src={block.thumbnail} /> : null}
                  <span className="atelier-picker__name">
                    <BlockIcon name={block.icon} />
                    {block.label}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {groups.size ? null : <p className="atelier-muted">No section matches "{q.trim()}".</p>}
    </dialog>
  )
}
