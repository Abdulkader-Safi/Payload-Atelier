'use client'
import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS as DndCSS } from '@dnd-kit/utilities'
import { type Dispatch, type RefObject, useId } from 'react'

import { type BlockMeta, type EditorAction, type Row, rowLabel } from './editorState.js'
import { BlockIcon } from './icons.js'

type Props = {
  bySlug: Map<string, BlockMeta>
  dispatch: Dispatch<EditorAction>
  listRef: RefObject<HTMLOListElement | null>
  onAdd: (at: number) => void
  rows: Row[]
}

/** Closes the row menu a button sits in. */
const closeMenu = (el: HTMLElement) => el.closest('details')?.removeAttribute('open')

/** Puts keyboard focus on a row after the list re-renders, so repeated moves keep working. */
const focusRow = (list: HTMLOListElement | null, id: string) =>
  requestAnimationFrame(() => list?.querySelector<HTMLButtonElement>(`[data-row-id="${CSS.escape(id)}"]`)?.focus())

const SortableRow = ({
  block,
  dispatch,
  index,
  last,
  listRef,
  neighbour,
  onAdd,
  row,
}: {
  block?: BlockMeta
  index: number
  last: boolean
  /** The row that takes keyboard focus if this one is deleted. */
  neighbour?: string
  row: Row
} & Omit<Props, 'bySlug' | 'rows'>) => {
  const { attributes, isDragging, listeners, setActivatorNodeRef, setNodeRef, transform, transition } = useSortable({ id: row.id })
  const label = rowLabel(row, block)
  // marks sections hidden on some devices (FR-RESP-04)
  const hideOn = Array.isArray(row.hideOn) ? (row.hideOn as string[]) : []
  const act = (el: HTMLElement, action: EditorAction, focus = row.id) => {
    closeMenu(el)
    dispatch(action)
    focusRow(listRef.current, focus)
  }
  return (
    <li
      className="atelier-rows__item"
      data-dragging={isDragging ? '' : undefined}
      ref={setNodeRef}
      style={{ transform: DndCSS.Translate.toString(transform), transition }}
    >
      <button aria-label={`Drag ${label}`} className="atelier-handle" ref={setActivatorNodeRef} type="button" {...attributes} {...listeners}>
        ⠿
      </button>
      <button
        className="atelier-row"
        data-hidden={row.hidden ? '' : undefined}
        data-row-id={row.id}
        disabled={!block}
        onClick={() => dispatch({ id: row.id, type: 'select' })}
        type="button"
      >
        <BlockIcon name={block?.icon} />
        <span className="atelier-row__text">
          <span className="atelier-row__label">{label}</span>
          {row.hidden ? (
            <span className="atelier-muted">Hidden</span>
          ) : hideOn.length ? (
            <span className="atelier-muted">Hidden on {hideOn.join(' and ')}</span>
          ) : block && block.label !== label ? (
            <span className="atelier-muted">{block.label}</span>
          ) : null}
        </span>
      </button>
      <details className="atelier-menu">
        <summary aria-label={`Actions for ${label}`}>⋯</summary>
        <div className="atelier-menu__list">
          <button disabled={index === 0} onClick={(e) => act(e.currentTarget, { id: row.id, type: 'move', to: index - 1 })} type="button">
            Move up
          </button>
          <button disabled={last} onClick={(e) => act(e.currentTarget, { id: row.id, type: 'move', to: index + 1 })} type="button">
            Move down
          </button>
          <button disabled={!block} onClick={(e) => act(e.currentTarget, { id: row.id, type: 'duplicate' })} type="button">
            Duplicate
          </button>
          <button onClick={(e) => act(e.currentTarget, { id: row.id, type: 'toggleHidden' })} type="button">
            {row.hidden ? 'Show' : 'Hide'}
          </button>
          <button
            onClick={(e) => {
              closeMenu(e.currentTarget)
              // undo brings it back, but a slip of the mouse shouldn't need it (FR-EDIT-14)
              if (window.confirm(`Delete "${label}"? You can undo this.`)) {
                dispatch({ id: row.id, type: 'delete' })
                if (neighbour) {
                  focusRow(listRef.current, neighbour)
                }
              }
            }}
            type="button"
          >
            Delete
          </button>
          <button onClick={(e) => (closeMenu(e.currentTarget), onAdd(index))} type="button">
            Add above
          </button>
          <button onClick={(e) => (closeMenu(e.currentTarget), onAdd(index + 1))} type="button">
            Add below
          </button>
        </div>
      </details>
    </li>
  )
}

/** Sortable section rows: drag, or the menu's move buttons from the keyboard (FR-EDIT-11). */
export const SectionList = ({ bySlug, dispatch, listRef, onAdd, rows }: Props) => {
  // a stable id, or dnd-kit's counter differs between server and client and hydration fails
  const dndId = useId()
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) {
      dispatch({ id: String(active.id), type: 'move', to: rows.findIndex((r) => r.id === over.id) })
    }
  }
  return (
    <DndContext collisionDetection={closestCenter} id={dndId} onDragEnd={onDragEnd} sensors={sensors}>
      <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
        <ol className="atelier-rows" ref={listRef}>
          {rows.map((row, index) => (
            <SortableRow
              block={bySlug.get(row.blockType)}
              dispatch={dispatch}
              index={index}
              key={row.id}
              last={index === rows.length - 1}
              listRef={listRef}
              neighbour={(rows[index + 1] ?? rows[index - 1])?.id}
              onAdd={onAdd}
              row={row}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  )
}
