import type { z } from 'zod'
import {
  addCustomRefinementIssue,
  formatRestRecoveryLabel,
  spellcastingProgressionValidationMessages,
  type RestKind,
  type RestRecovery,
  type SlotProgression,
} from '@rpg/contracts'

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

export function resolveSlotProgressionAuthoredMaxLevel(progression: SlotProgression): number {
  return progression.rows.reduce((max, row) => Math.max(max, row.level), 0)
}

export function formatSlotProgressionCoverageCaption(
  progression: SlotProgression,
  effectiveMaxLevel: number,
): string | undefined {
  const authoredMax = resolveSlotProgressionAuthoredMaxLevel(progression)
  if (authoredMax >= effectiveMaxLevel) return undefined

  const start = authoredMax + 1
  const cap = effectiveMaxLevel

  if (progression.extension === 'carryForward') {
    if (authoredMax === 0) {
      return `Levels 1–${cap} have no slots`
    }
    return `Levels ${start}–${cap} use level ${authoredMax}`
  }

  if (progression.extension === 'zero') {
    return `Levels ${start}–${cap} have no slots`
  }

  if (authoredMax === 0) {
    return `Levels 1–${cap} need slots`
  }

  return `Levels ${start}–${cap} need slots`
}

export function slotProgressionExplicitTailNeedsSlots(
  progression: SlotProgression,
  effectiveMaxLevel: number,
): boolean {
  if (progression.extension !== 'explicit') return false
  return resolveSlotProgressionAuthoredMaxLevel(progression) < effectiveMaxLevel
}

export function refineSlotProgressionExplicitTailCoverage(
  progressions: readonly SlotProgression[],
  effectiveMaxLevel: number,
  ctx: z.RefinementCtx,
): void {
  progressions.forEach((progression, index) => {
    if (!slotProgressionExplicitTailNeedsSlots(progression, effectiveMaxLevel)) return

    const authoredMax = resolveSlotProgressionAuthoredMaxLevel(progression)
    const start = authoredMax === 0 ? 1 : authoredMax + 1

    addCustomRefinementIssue(
      ctx,
      spellcastingProgressionValidationMessages.slotProgressionTailNeedsSlots({
        label: progression.label,
        start,
        cap: effectiveMaxLevel,
      }),
      ['slotProgressions', index],
    )
  })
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
  kind: 'leveled'
  recovery?: RestRecovery
}): Extract<EmptySlotProgressionShell, { kind: 'leveled' }>
export function createCustomSlotProgression(input: {
  id: string
  label: string
  kind: 'pact'
  recovery?: RestRecovery
}): Extract<EmptySlotProgressionShell, { kind: 'pact' }>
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
