'use client'
import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS as DndCSS } from '@dnd-kit/utilities'
import { useEffect, useId, useState } from 'react'

import type { StoredMenuItem } from '../globals/menus.js'

import { safeUrl } from '../lib/safe-url.js'
import { rowId } from './editorState.js'
import { type Flat, flatten, type Item, moveSubtree, shift, subtreeSize, toTree } from './menuTree.js'
import { useConfig } from './payload-ui.js'

type Props = {
  canSave: boolean
  initial: Record<string, StoredMenuItem[]>
  locale?: string
  locales: { code: string; label: string }[]
  locations: { depth: number; key: string; label: string }[]
  pages: { id: number | string; label: string }[]
  /** The menus global's REST path, from the server, so this file stays free of server code. */
  savePath: string
}

const css = `
.atelier-menus{max-width:56rem;padding:2rem var(--gutter-h, 2rem)}
.atelier-menus__bar{display:flex;align-items:center;gap:1rem;flex-wrap:wrap;margin-bottom:1rem}
.atelier-menus__tabs{display:flex;gap:.25rem;border-bottom:1px solid var(--theme-elevation-150);margin-bottom:1rem}
.atelier-menus__tabs button{border:0;background:none;color:inherit;font:inherit;padding:.5rem .9rem;cursor:pointer;border-bottom:2px solid transparent}
.atelier-menus__tabs button[aria-selected=true]{border-bottom-color:currentColor;font-weight:600}
.atelier-menus__list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.35rem}
.atelier-menus__item{display:flex;align-items:center;gap:.5rem;padding:.5rem .75rem;border:1px solid var(--theme-elevation-150);border-radius:4px;background:var(--theme-bg)}
.atelier-menus__item[data-selected]{border-color:var(--theme-elevation-500)}
.atelier-menus__item[data-hidden] .atelier-menus__label{opacity:.5}
.atelier-menus__label{flex:1;min-width:0;border:0;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.atelier-menus__item button.atelier-menus__icon{border:1px solid var(--theme-elevation-150);background:none;color:inherit;border-radius:3px;padding:.15rem .45rem;cursor:pointer;font:inherit;font-size:.85em}
.atelier-menus__item button:disabled{opacity:.35;cursor:default}
.atelier-menus__form{margin-top:1rem;padding:1rem;border:1px solid var(--theme-elevation-150);border-radius:4px;display:grid;gap:.75rem}
.atelier-menus__form label{display:grid;gap:.25rem}
.atelier-menus__form input[type=text],.atelier-menus__form select{font:inherit;padding:.4rem;border:1px solid var(--theme-elevation-200);border-radius:3px;background:var(--theme-input-bg, var(--theme-bg));color:inherit}
.atelier-menus__check{display:flex!important;grid-auto-flow:column;align-items:center;gap:.5rem}
.atelier-menus__error{color:var(--theme-error-500)}
.atelier-menus__muted{opacity:.7;font-size:.9em}
`

const Row = ({
  canIn,
  canOut,
  depth,
  item,
  onDelete,
  onIn,
  onOut,
  onSelect,
  selected,
}: {
  canIn: boolean
  canOut: boolean
  depth: number
  item: Item
  onDelete: () => void
  onIn: () => void
  onOut: () => void
  onSelect: () => void
  selected: boolean
}) => {
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition } = useSortable({ id: item.id })
  const label = item.label || 'Untitled item'
  return (
    <li
      className="atelier-menus__item"
      data-depth={depth}
      data-hidden={item.hidden ? '' : undefined}
      data-selected={selected ? '' : undefined}
      ref={setNodeRef}
      style={{ marginInlineStart: `${depth * 2}rem`, transform: DndCSS.Translate.toString(transform), transition }}
    >
      <button aria-label={`Drag ${label}`} className="atelier-menus__icon" ref={setActivatorNodeRef} type="button" {...attributes} {...listeners}>
        ⠿
      </button>
      <button aria-pressed={selected} className="atelier-menus__label" onClick={onSelect} type="button">
        {label}
        {item.hidden ? <span className="atelier-menus__muted"> (hidden)</span> : null}
      </button>
      <button aria-label={`Move ${label} out a level`} className="atelier-menus__icon" disabled={!canOut} onClick={onOut} type="button">
        ← Out
      </button>
      <button aria-label={`Nest ${label} under the item above`} className="atelier-menus__icon" disabled={!canIn} onClick={onIn} type="button">
        In →
      </button>
      <button aria-label={`Delete ${label}`} className="atelier-menus__icon" onClick={onDelete} type="button">
        Delete
      </button>
    </li>
  )
}

/** The Menus screen: a tab per location, its items as a sortable two-level list, an explicit save (FR-MENU-02). */
export const MenusClient = ({ canSave, initial, locale, locales, locations, pages, savePath }: Props) => {
  const { config } = useConfig()
  const [tab, setTab] = useState(locations[0]?.key)
  const [lists, setLists] = useState(() => Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, flatten(v)])))
  const [selected, setSelected] = useState<null | string>(null)
  const [state, setState] = useState<'dirty' | 'failed' | 'idle' | 'saved' | 'saving'>('idle')
  const [error, setError] = useState<null | string>(null)
  const dndId = useId()
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const location = locations.find((l) => l.key === tab)
  const flat = (tab && lists[tab]) || []
  const maxDepth = location?.depth ?? 1
  const current = flat.find((f) => f.item.id === selected)?.item

  // Leaving with unsaved changes asks first.
  useEffect(() => {
    if (state !== 'dirty' && state !== 'failed') {
      return
    }
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [state])

  const change = (next: Flat[]) => {
    setLists((all) => ({ ...all, [tab]: next }))
    setState('dirty')
  }
  const update = (patch: Partial<Item>) => change(flat.map((f) => (f.item.id === selected ? { ...f, item: { ...f.item, ...patch } } : f)))
  const add = () => {
    const item: Item = { id: rowId(), hidden: false, label: '', linkType: 'page', newTab: false }
    change([...flat, { depth: 0, item }])
    setSelected(item.id)
  }
  const remove = (index: number) => {
    const size = subtreeSize(flat, index)
    const label = flat[index].item.label || 'this item'
    if (window.confirm(size > 1 ? `Delete "${label}" and the ${size - 1} item(s) under it?` : `Delete "${label}"?`)) {
      change([...flat.slice(0, index), ...flat.slice(index + size)])
      setSelected(null)
    }
  }
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return
    }
    const from = flat.findIndex((f) => f.item.id === active.id)
    let to = flat.findIndex((f) => f.item.id === over.id)
    // dropping below: land after the target and its children
    if (to > from) {
      to = to + subtreeSize(flat, to) - subtreeSize(flat, from)
    }
    change(moveSubtree(flat, from, to, maxDepth))
  }
  const urlBad = current?.linkType === 'url' && Boolean(current.url) && safeUrl(current.url) === null

  const save = async () => {
    setState('saving')
    setError(null)
    const locationsData = Object.fromEntries(locations.map((l) => [l.key, toTree(lists[l.key] ?? [], l.depth)]))
    const res = await fetch(`${config.serverURL}${config.routes.api}${savePath}?depth=0${locale ? `&locale=${locale}` : ''}`, {
      body: JSON.stringify({ locations: locationsData }),
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    }).catch(() => null)
    if (res?.ok) {
      setState('saved')
      return
    }
    const body = (await res?.json().catch(() => null)) as { errors?: { data?: { errors?: { message: string }[] }; message: string }[] } | null
    setError(body?.errors?.flatMap((e) => e.data?.errors?.map((d) => d.message) ?? [e.message]).join(' ') || "Couldn't save the menus. Try again.")
    setState('failed')
  }

  const chooseLocale = (code: string) => {
    if (state === 'dirty' && !window.confirm('Switching language drops your unsaved changes. Switch anyway?')) {
      return
    }
    setState('idle')
    const url = new URL(window.location.href)
    url.searchParams.set('locale', code)
    window.location.assign(url)
  }

  return (
    <div className="atelier-menus">
      <style>{css}</style>
      <div className="atelier-menus__bar">
        <h1 style={{ flex: 1, margin: 0 }}>Menus</h1>
        {locales.length > 1 ? (
          <select aria-label="Editing language" onChange={(e) => chooseLocale(e.target.value)} value={locale}>
            {locales.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        ) : null}
        <span aria-live="polite" className="atelier-menus__muted">
          {state === 'saving' ? 'Saving' : state === 'saved' ? 'Saved' : state === 'dirty' ? 'Unsaved changes' : ''}
        </span>
        <button className="btn btn--style-primary btn--size-small" disabled={!canSave || state === 'saving' || state === 'idle' || state === 'saved'} onClick={() => void save()} style={{ margin: 0 }} type="button">
          Save
        </button>
      </div>
      {error ? (
        <p className="atelier-menus__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="atelier-menus__tabs" role="tablist">
        {locations.map((l) => (
          <button aria-selected={l.key === tab} key={l.key} onClick={() => (setTab(l.key), setSelected(null))} role="tab" type="button">
            {l.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {flat.length ? (
          <DndContext collisionDetection={closestCenter} id={dndId} onDragEnd={onDragEnd} sensors={sensors}>
            <SortableContext items={flat.map((f) => f.item.id)} strategy={verticalListSortingStrategy}>
              <ol aria-label={`${location?.label ?? ''} items`} className="atelier-menus__list">
                {flat.map((f, i) => (
                  <Row
                    canIn={shift(flat, i, 1, maxDepth) !== flat}
                    canOut={f.depth > 0}
                    depth={f.depth}
                    item={f.item}
                    key={f.item.id}
                    onDelete={() => remove(i)}
                    onIn={() => change(shift(flat, i, 1, maxDepth))}
                    onOut={() => change(shift(flat, i, -1, maxDepth))}
                    onSelect={() => setSelected(f.item.id === selected ? null : f.item.id)}
                    selected={f.item.id === selected}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
        ) : (
          <p className="atelier-menus__muted">This menu has no items yet.</p>
        )}
        <p>
          <button className="btn btn--style-secondary btn--size-small" onClick={add} type="button">
            Add item
          </button>
        </p>
        {current ? (
          <fieldset aria-label="Menu item" className="atelier-menus__form">
            <label>
              Label
              <input onChange={(e) => update({ label: e.target.value })} required type="text" value={current.label ?? ''} />
            </label>
            <div aria-label="Links to" role="radiogroup" style={{ display: 'flex', gap: '1rem' }}>
              <label className="atelier-menus__check">
                <input checked={current.linkType !== 'url'} name="linkType" onChange={() => update({ linkType: 'page' })} type="radio" />A page
              </label>
              <label className="atelier-menus__check">
                <input checked={current.linkType === 'url'} name="linkType" onChange={() => update({ linkType: 'url' })} type="radio" />A web address
              </label>
            </div>
            {current.linkType === 'url' ? (
              <label>
                Web address
                <input aria-invalid={urlBad || undefined} onChange={(e) => update({ url: e.target.value })} type="text" value={current.url ?? ''} />
                {urlBad ? <span className="atelier-menus__error">Use a web address (https://...), a path (/about), #anchor, mailto: or tel:</span> : null}
              </label>
            ) : (
              <label>
                Page
                <select aria-label="Page" onChange={(e) => update({ page: pages.find((p) => String(p.id) === e.target.value)?.id ?? null })} value={current.page == null ? '' : String(typeof current.page === 'object' ? current.page.id : current.page)}>
                  <option value="">Choose a page</option>
                  {pages.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="atelier-menus__check">
              <input checked={Boolean(current.newTab)} onChange={(e) => update({ newTab: e.target.checked })} type="checkbox" />
              Open in a new tab
            </label>
            <label className="atelier-menus__check">
              <input checked={Boolean(current.hidden)} onChange={(e) => update({ hidden: e.target.checked })} type="checkbox" />
              Hidden (kept here, left off the site)
            </label>
          </fieldset>
        ) : null}
      </div>
    </div>
  )
}
