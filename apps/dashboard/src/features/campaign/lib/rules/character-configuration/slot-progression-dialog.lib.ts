import {
  formatRestRecoveryLabel,
  type RestKind,
  type RestRecovery,
  type SlotProgression,
} from '@rpg/contracts'
import { joinInlineMetadata } from '@rpg/contracts/primitives'

import {
  createFixedLevelsTableBuilderDraft,
  isTableBuilderCellBlank,
  type TableBuilderFormValues,
} from '@/lib/table-builder/domain'

import {
  buildSlotProgressionHostConfig,
  createSlotProgressionBuilderSession,
  type SlotProgressionTableKind,
} from './slot-progression-host.lib'

export const SLOT_PROGRESSION_RECOVERY_OPTIONS = [
  {
    value: 'long' as const satisfies RestKind,
    label: formatRestRecoveryLabel({ minimumRest: 'long' }),
  },
  {
    value: 'short' as const satisfies RestKind,
    label: formatRestRecoveryLabel({ minimumRest: 'short' }),
  },
] as const

export function defaultSlotProgressionRecovery(kind: SlotProgressionTableKind): RestRecovery {
  return kind === 'pact' ? { minimumRest: 'short' } : { minimumRest: 'long' }
}

export function applySlotProgressionRecovery(
  progression: SlotProgression,
  recovery: RestRecovery,
): SlotProgression {
  return { ...progression, recovery }
}

type EmptySlotProgressionShell = SlotProgression & { rows: [] }

export const SLOT_PROGRESSION_FORMAT_RADIO_OPTIONS = [
  {
    value: 'leveled' as const satisfies SlotProgressionTableKind,
    label: 'By spell level',
    description: 'Enter separate counts for each spell level, like Full caster or Half caster.',
  },
  {
    value: 'pact' as const satisfies SlotProgressionTableKind,
    label: 'One shared spell level',
    description: 'Enter a slot count and the level of all those slots, like Pact Magic.',
  },
] as const

export function formatSlotProgressionFormatLabel(kind: SlotProgressionTableKind): string {
  return kind === 'pact' ? 'One shared spell level' : 'By spell level'
}

export function allocateCustomSlotProgressionId(existingIds: readonly string[]): string {
  const existing = new Set(existingIds)
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const id = `custom:${crypto.randomUUID()}`
    if (!existing.has(id)) return id
  }
  return `custom:${crypto.randomUUID()}-${Date.now()}`
}

export function isDuplicateSlotProgressionLabel(
  label: string,
  progressions: readonly SlotProgression[],
  excludeId?: string,
): boolean {
  const normalized = label.trim().toLowerCase()
  if (normalized === '') return false
  return progressions.some(
    (entry) => entry.id !== excludeId && entry.label.trim().toLowerCase() === normalized,
  )
}

export function slotProgressionDraftHasAuthoredTableWork(draft: TableBuilderFormValues): boolean {
  if ((draft.authoredLevels?.length ?? 0) > 0) return true
  for (const row of draft.rows) {
    for (const value of Object.values(row.cells)) {
      if (typeof value === 'string' && !isTableBuilderCellBlank(value)) return true
    }
  }
  return false
}

export function formatSlotProgressionMetadata(
  progression: SlotProgression,
  effectiveMaxLevel: number,
): string {
  const authoredMaxLevel = progression.rows.reduce((max, row) => Math.max(max, row.level), 0)
  const derivedCount = Math.max(0, effectiveMaxLevel - authoredMaxLevel)
  const kindLabel = progression.kind === 'pact' ? 'Pact' : 'Leveled'
  const parts = [`${effectiveMaxLevel} levels`]
  if (derivedCount > 0) {
    parts.push(`${derivedCount} level${derivedCount === 1 ? '' : 's'} derived`)
  }
  parts.push(kindLabel)
  return joinInlineMetadata(parts)
}

export function createEmptySlotProgressionTableDraft(input: {
  progression: SlotProgression
  frozenEffectiveMaxLevel: number
  maxCharacterLevel: number
  extendedTierName?: string
}): TableBuilderFormValues {
  const session = createSlotProgressionBuilderSession({
    progression: input.progression,
    frozenEffectiveMaxLevel: input.frozenEffectiveMaxLevel,
    maxCharacterLevel: input.maxCharacterLevel,
    extendedTierName: input.extendedTierName,
    requirePositiveGrant: false,
  })
  const config = buildSlotProgressionHostConfig(session)
  const draft = createFixedLevelsTableBuilderDraft(config, {
    name: input.progression.label,
    seedRowCells: () => undefined,
  })
  return { ...draft, authoredLevels: [] }
}

export function createCustomSlotProgression(input: {
  id: string
  label: string
  kind: SlotProgressionTableKind
  recovery?: RestRecovery
}): EmptySlotProgressionShell {
  const recovery = input.recovery ?? defaultSlotProgressionRecovery(input.kind)
  if (input.kind === 'pact') {
    return {
      id: input.id,
      label: input.label,
      kind: 'pact',
      extension: 'carryForward',
      recovery,
      rows: [],
    }
  }

  return {
    id: input.id,
    label: input.label,
    kind: 'leveled',
    extension: 'carryForward',
    recovery,
    rows: [],
  }
}
