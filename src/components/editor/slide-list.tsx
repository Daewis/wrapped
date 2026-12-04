'use client'

/**
 * SlideList — drag-reorderable list of slide thumbnails + "Add slide" menu.
 *
 * Built on @dnd-kit/core + @dnd-kit/sortable. The drag handle is the only
 * part of each card that picks up drag listeners, so clicking the card body
 * still selects the slide instead of starting a drag.
 *
 * Below the list, a dropdown lists all 10 slide types from `slideTypeLabels`.
 * Deleting a slide asks for confirmation via the browser confirm() dialog
 * with `copy.editor.deleteSlideConfirm`.
 */

import * as React from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Plus, Trash2 } from 'lucide-react'
import { copy } from '@/lib/copy'
import { cn } from '@/lib/utils'
import { slideTypeLabels } from '@/components/slides'
import type { SlideDTO } from '@/lib/dto'
import type { SlideType } from '@/lib/validators/slides'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export type SlideListProps = {
  slides: SlideDTO[]
  selectedId: string | null
  onSelect: (id: string) => void
  onReorder: (newOrder: string[]) => void
  onAddSlide: (type: SlideType) => void
  onDeleteSlide: (id: string) => void
}

const ALL_TYPES = Object.keys(slideTypeLabels) as SlideType[]

/** Pull a short preview string out of arbitrary slide content. */
function previewText(slide: SlideDTO): string {
  const c = slide.content as Record<string, unknown> | null
  if (!c) return ''
  if (typeof c.title === 'string' && c.title.trim()) return c.title.trim()
  if (typeof c.text === 'string' && c.text.trim()) {
    return c.text.trim().slice(0, 40)
  }
  if (typeof c.body === 'string' && c.body.trim()) {
    return c.body.trim().slice(0, 40)
  }
  if (typeof c.caption === 'string' && c.caption.trim()) {
    return c.caption.trim().slice(0, 40)
  }
  if (typeof c.message === 'string' && c.message.trim()) {
    return c.message.trim().slice(0, 40)
  }
  if (Array.isArray(c.songs) && c.songs.length > 0) {
    const first = c.songs[0] as { title?: string } | undefined
    if (first && typeof first.title === 'string' && first.title.trim()) {
      return first.title.trim().slice(0, 40)
    }
  }
  if (Array.isArray(c.stats) && c.stats.length > 0) {
    const first = c.stats[0] as { label?: string } | undefined
    if (first && typeof first.label === 'string' && first.label.trim()) {
      return first.label.trim().slice(0, 40)
    }
  }
  if (Array.isArray(c.items) && c.items.length > 0) {
    const first = c.items[0] as { title?: string } | undefined
    if (first && typeof first.title === 'string' && first.title.trim()) {
      return first.title.trim().slice(0, 40)
    }
  }
  return ''
}

function SortableSlideCard({
  slide,
  selected,
  onSelect,
  onDelete,
}: {
  slide: SlideDTO
  selected: boolean
  onSelect: (id: string) => void
  onDelete: (id: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: slide.id })

  const label = slideTypeLabels[slide.type as SlideType] ?? slide.type
  const preview = previewText(slide)

  const handleDelete = () => {
    if (confirm(copy.editor.deleteSlideConfirm)) {
      onDelete(slide.id)
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : undefined,
      }}
      className={cn(
        'group relative flex items-stretch gap-2 rounded-xl border bg-surface/60 p-2 transition',
        'focus-within:ring-2 focus-within:ring-ring',
        selected
          ? 'border-brand bg-surface shadow-lg shadow-brand/10'
          : 'border-border hover:border-brand/40',
        isDragging && 'shadow-2xl shadow-brand/20',
      )}
    >
      {/* Drag handle — the only piece that picks up drag listeners */}
      <button
        type="button"
        aria-label="Drag to reorder"
        className={cn(
          'flex w-6 shrink-0 cursor-grab items-center justify-center rounded-md text-muted-foreground transition hover:bg-surface hover:text-foreground',
          'active:cursor-grabbing',
        )}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* Body — click selects */}
      <button
        type="button"
        onClick={() => onSelect(slide.id)}
        aria-label={`Slide ${slide.order + 1}: ${label}`}
        aria-current={selected}
        className="flex min-w-0 flex-1 flex-col items-start gap-1 rounded-md p-2 text-left focus-visible:outline-none"
      >
        <div className="flex w-full items-center gap-2">
          <span
            className={cn(
              'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold tabular-nums',
              selected
                ? 'bg-brand text-white'
                : 'bg-surface-2 text-muted-foreground',
            )}
          >
            {slide.order + 1}
          </span>
          <span
            className={cn(
              'truncate text-xs font-semibold uppercase tracking-wide',
              selected ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {label}
          </span>
        </div>
        {preview ? (
          <span className="line-clamp-2 w-full text-sm text-foreground/90">
            {preview}
          </span>
        ) : (
          <span className="text-xs italic text-muted-foreground">
            {copy.editor.reorderHint}
          </span>
        )}
      </button>

      {/* Delete — appears on hover/focus */}
      <button
        type="button"
        onClick={handleDelete}
        aria-label={copy.editor.deleteSlide}
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-md text-muted-foreground transition',
          'opacity-0 hover:bg-danger/10 hover:text-danger focus-visible:opacity-100',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          'group-hover:opacity-100',
        )}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  )
}

export function SlideList({
  slides,
  selectedId,
  onSelect,
  onReorder,
  onAddSlide,
  onDeleteSlide,
}: SlideListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      // Require a small movement so click-to-select isn't hijacked.
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const ids = React.useMemo(() => slides.map((s) => s.id), [slides])

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIndex = ids.indexOf(active.id as string)
    const newIndex = ids.indexOf(over.id as string)
    if (oldIndex < 0 || newIndex < 0) return
    const next = arrayMove(ids, oldIndex, newIndex)
    onReorder(next)
  }

  return (
    <div className="flex h-full flex-col gap-3">
      {slides.length === 0 ? null : (
        <p className="px-1 text-xs text-muted-foreground">
          {copy.editor.reorderHint}
        </p>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <div className="scroll-thin -mx-1 flex max-h-[70vh] flex-col gap-2 overflow-y-auto px-1">
            {slides.map((s) => (
              <SortableSlideCard
                key={s.id}
                slide={s}
                selected={s.id === selectedId}
                onSelect={onSelect}
                onDelete={onDeleteSlide}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" className="w-full">
            <Plus className="h-4 w-4" />
            {copy.editor.addSlide}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[260px]">
          {ALL_TYPES.map((t) => (
            <DropdownMenuItem
              key={t}
              onSelect={() => onAddSlide(t)}
              className="cursor-pointer"
            >
              {slideTypeLabels[t]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
