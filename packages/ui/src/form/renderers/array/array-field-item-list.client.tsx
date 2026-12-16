'use client'

import type { CSSProperties } from 'react'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { CSS } from '@dnd-kit/utilities'

import {
  ArrayFieldItemContent,
  type ArrayFieldItemContentProps,
} from './item/content/array-field-item-content.client'
import { Eyebrow } from '../../../components/typography/eyebrow'
import { resolveSortableArrayMove } from './sortable-array-list.lib'
import { resolveFieldArrayRowKey } from './resolve-field-array-row-key.lib'

interface ArrayFieldItemProps extends Omit<
  ArrayFieldItemContentProps,
  'dragHandleProps' | 'collapsed' | 'onToggleCollapse'
> {
  collapsedIds: ReadonlySet<string>
  onToggleCollapse: (itemId: string) => void
}

function SortableArrayFieldItem({
  collapsedIds,
  onToggleCollapse,
  itemId,
  ...props
}: ArrayFieldItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: itemId,
  })

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <ArrayFieldItemContent
        {...props}
        itemId={itemId}
        collapsed={collapsedIds.has(itemId)}
        onToggleCollapse={() => onToggleCollapse(itemId)}
        dragHandleProps={{ attributes, listeners, isDragging }}
      />
    </div>
  )
}

function ArrayFieldItem({ collapsedIds, onToggleCollapse, itemId, ...props }: ArrayFieldItemProps) {
  return (
    <ArrayFieldItemContent
      {...props}
      itemId={itemId}
      collapsed={collapsedIds.has(itemId)}
      onToggleCollapse={() => onToggleCollapse(itemId)}
    />
  )
}

function ArrayItemConjunction({ label }: { label: string }) {
  return (
    <div className="flex justify-center">
      <Eyebrow size="xs">{label}</Eyebrow>
    </div>
  )
}

export interface ArrayFieldItemListProps {
  fields: ReadonlyArray<Record<string, unknown>>
  keyName?: string
  sortableEnabled: boolean
  itemConjunction?: string
  itemProps: (rhfField: Record<string, unknown>, index: number) => ArrayFieldItemProps
  onMove: (from: number, to: number) => void
}

export function ArrayFieldItemList({
  fields,
  keyName,
  sortableEnabled,
  itemConjunction,
  itemProps,
  onMove,
}: ArrayFieldItemListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const resolved = resolveSortableArrayMove(
      fields.map((field) => ({ id: resolveFieldArrayRowKey(field, keyName) })),
      event,
    )
    if (resolved) onMove(resolved.from, resolved.to)
  }

  const list = (
    <>
      {fields.flatMap((rhfField, index) => {
        const rowKey = resolveFieldArrayRowKey(rhfField, keyName)
        const item = sortableEnabled ? (
          <SortableArrayFieldItem key={rowKey} {...itemProps(rhfField, index)} />
        ) : (
          <ArrayFieldItem key={rowKey} {...itemProps(rhfField, index)} />
        )
        if (!itemConjunction || index === 0) return [item]
        return [
          <ArrayItemConjunction key={`${rowKey}-conjunction`} label={itemConjunction} />,
          item,
        ]
      })}
    </>
  )

  if (!sortableEnabled) return list

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={fields.map((field) => resolveFieldArrayRowKey(field, keyName))}
        strategy={verticalListSortingStrategy}
      >
        {list}
      </SortableContext>
    </DndContext>
  )
}
