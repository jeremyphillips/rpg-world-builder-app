import type { FieldVisibility, FormItem } from '@rpg/ui/form'
import type { ReactNode } from 'react'

export type SpellcastingDcSlotFieldOptions = {
  slotName: string
  dcSourceKindFieldName: string
  render: () => ReactNode
}

export function spellcastingDcVisibleWhen(dcSourceKindFieldName: string): FieldVisibility {
  return {
    dependsOn: [dcSourceKindFieldName],
    visibleWhen: (values) => values[dcSourceKindFieldName] === 'spellcasting',
  }
}

/**
 * Slot for spellcasting-derived save DC — callers supply render (monster casting-ability, trait host, …).
 * Casting-ability resolution (action lists, shared entries, `currentActionId`) stays in the host slot;
 * mechanics only owns visibility and field paths.
 */
export function spellcastingDcSlotField({
  slotName,
  dcSourceKindFieldName,
  render,
}: SpellcastingDcSlotFieldOptions): FormItem {
  return {
    kind: 'slot',
    name: slotName,
    visibility: spellcastingDcVisibleWhen(dcSourceKindFieldName),
    render,
  }
}
