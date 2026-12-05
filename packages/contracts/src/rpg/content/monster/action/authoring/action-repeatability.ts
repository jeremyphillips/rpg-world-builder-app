import { parseFamilyAcquisitionItemId } from '../../../preset-family/family-acquisition-id'
import type { ActionPresetId } from '../presets/action-presets'
import { getPresetFamily } from '../../../preset-family/mechanical-definition-registry'
import { isPrimarySpellcastingAction } from '../../spellcasting/spell-casting-source'
import { monsterActionOccurrenceMessages } from './action-occurrence-messages'
import {
  monsterActionSectionRowPath,
  monsterActionSectionRows,
  type MonsterActionSectionBody,
} from '../../sections/action-section-access'
import type { MonsterActionSection } from '../../sections/action-sections'
import { MONSTER_ACTION_SECTIONS } from '../../sections/action-sections'
export const MONSTER_SINGLETON_KINDS = {
  actions: ['multiattack'] as const,
  bonusActions: ['leap', 'teleport', 'take-actions'] as const,
  reactions: ['parry'] as const,
} as const satisfies Partial<Record<MonsterActionSection, readonly string[]>>

export const MONSTER_SINGLETON_PRESET_IDS = [
  'constrict',
] as const satisfies readonly ActionPresetId[]

export type MonsterActionRowLike = {
  id?: string
  kind?: string
  familyId?: string
  recognizedPresetId?: string
  form?: string
  equipmentEntryId?: string
  profile?: string
}

export type MonsterActionSectionRows = MonsterActionSectionBody

export type RepeatabilityViolation = {
  message: string
  path: (string | number)[]
}

export type AcquisitionItemState = {
  disabled?: boolean
  note?: string
}

function sectionRows(
  sections: MonsterActionSectionRows,
  section: MonsterActionSection,
): readonly MonsterActionRowLike[] {
  return monsterActionSectionRows<MonsterActionRowLike>(sections, section)
}

function pushSingletonKindViolations(
  sections: MonsterActionSectionRows,
  prefix: (string | number)[],
  violations: RepeatabilityViolation[],
): void {
  for (const section of MONSTER_ACTION_SECTIONS) {
    const kinds = MONSTER_SINGLETON_KINDS[section as keyof typeof MONSTER_SINGLETON_KINDS]
    if (!kinds) continue
    for (const kind of kinds as readonly string[]) {
      const rows = sectionRows(sections, section)
      const matches = rows.flatMap((row, index) => (row.kind === kind ? [index] : []))
      for (const index of matches.slice(1)) {
        violations.push({
          message: monsterActionOccurrenceMessages.singletonKind({ kind }),
          path: [...prefix, ...monsterActionSectionRowPath(section, index, 'kind')],
        })
      }
    }
  }
}

function pushConstrictViolations(
  sections: MonsterActionSectionRows,
  prefix: (string | number)[],
  violations: RepeatabilityViolation[],
): void {
  const rows = sectionRows(sections, 'actions')
  const matches = rows.flatMap((row, index) =>
    row.recognizedPresetId === 'constrict' ? [index] : [],
  )
  for (const index of matches.slice(1)) {
    violations.push({
      message: monsterActionOccurrenceMessages.constrictPresetDuplicate(),
      path: [...prefix, 'actions', index, 'recognizedPresetId'],
    })
  }
}

function pushWeaponEquipmentViolations(
  sections: MonsterActionSectionRows,
  prefix: (string | number)[],
  violations: RepeatabilityViolation[],
): void {
  const seen = new Map<string, number>()
  const rows = sectionRows(sections, 'actions')
  rows.forEach((row, index) => {
    if (row.kind !== 'weapon' || !row.equipmentEntryId) return
    const prior = seen.get(row.equipmentEntryId)
    if (prior !== undefined) {
      violations.push({
        message: monsterActionOccurrenceMessages.weaponEquipmentDuplicate(),
        path: [...prefix, 'actions', index, 'equipmentEntryId'],
      })
      return
    }
    seen.set(row.equipmentEntryId, index)
  })
}

function pushNaturalFormViolations(
  sections: MonsterActionSectionRows,
  prefix: (string | number)[],
  violations: RepeatabilityViolation[],
): void {
  const seen = new Map<string, number>()
  const rows = sectionRows(sections, 'actions')
  rows.forEach((row, index) => {
    if (row.kind !== 'natural-weapon' || !row.form) return
    const prior = seen.get(row.form)
    if (prior !== undefined) {
      violations.push({
        message: monsterActionOccurrenceMessages.naturalFormDuplicate(),
        path: [...prefix, 'actions', index, 'form'],
      })
      return
    }
    seen.set(row.form, index)
  })
}

/** Publish-time repeatability violations (excludes primary spellcasting — spell-refinements owns that). */
export function collectRepeatabilityViolations(
  sections: MonsterActionSectionRows,
  prefix: (string | number)[] = [],
): RepeatabilityViolation[] {
  const violations: RepeatabilityViolation[] = []
  pushSingletonKindViolations(sections, prefix, violations)
  pushConstrictViolations(sections, prefix, violations)
  pushWeaponEquipmentViolations(sections, prefix, violations)
  pushNaturalFormViolations(sections, prefix, violations)
  pushShapeShiftViolations(sections, prefix, violations)
  return violations
}

function pushShapeShiftViolations(
  sections: MonsterActionSectionRows,
  prefix: (string | number)[],
  violations: RepeatabilityViolation[],
): void {
  const matches: { section: MonsterActionSection; index: number }[] = []
  for (const section of MONSTER_ACTION_SECTIONS) {
    sectionRows(sections, section).forEach((row, index) => {
      if (row.kind === 'shape-shift') matches.push({ section, index })
    })
  }
  for (const match of matches.slice(1)) {
    violations.push({
      message: monsterActionOccurrenceMessages.singletonKind({ kind: 'shape-shift' }),
      path: [...prefix, ...monsterActionSectionRowPath(match.section, match.index, 'kind')],
    })
  }
}

function hasSingletonKindInSection(
  sections: MonsterActionSectionRows,
  section: MonsterActionSection,
  kind: string,
): boolean {
  const kinds = MONSTER_SINGLETON_KINDS[section as keyof typeof MONSTER_SINGLETON_KINDS]
  if (!kinds || !(kinds as readonly string[]).includes(kind)) return false
  return sectionRows(sections, section).some((row) => row.kind === kind)
}

function hasConstrictPreset(sections: MonsterActionSectionRows): boolean {
  return sectionRows(sections, 'actions').some((row) => row.recognizedPresetId === 'constrict')
}

function findNaturalByForm(
  sections: MonsterActionSectionRows,
  form: string,
): MonsterActionRowLike | undefined {
  return sectionRows(sections, 'actions').find(
    (row) => row.kind === 'natural-weapon' && row.form === form,
  )
}

function primarySpellcastingRow(
  sections: MonsterActionSectionRows,
): MonsterActionRowLike | undefined {
  return sectionRows(sections, 'actions').find((row) => isPrimarySpellcastingAction(row))
}

function disabledWhenSingleton(
  sections: MonsterActionSectionRows,
  section: MonsterActionSection,
  kind: string,
): AcquisitionItemState {
  if (!hasSingletonKindInSection(sections, section, kind)) return {}
  return { disabled: true, note: monsterActionOccurrenceMessages.singletonKind({ kind }) }
}

function acquisitionStateForFixedItem(
  itemId: string,
  sections: MonsterActionSectionRows,
): AcquisitionItemState | undefined {
  if (itemId === 'create:spell') {
    return primarySpellcastingRow(sections)
      ? { disabled: true, note: monsterActionOccurrenceMessages.primarySpellcastingDuplicate() }
      : {}
  }
  if (itemId === 'preset:multiattack') {
    return disabledWhenSingleton(sections, 'actions', 'multiattack')
  }
  if (itemId === 'preset:constrict') {
    return hasConstrictPreset(sections)
      ? { disabled: true, note: monsterActionOccurrenceMessages.constrictPresetDuplicate() }
      : {}
  }
  if (itemId === 'reaction:parry') {
    return disabledWhenSingleton(sections, 'reactions', 'parry')
  }
  if (itemId === 'create:shape-shift') {
    for (const section of MONSTER_ACTION_SECTIONS) {
      if (sectionRows(sections, section).some((row) => row.kind === 'shape-shift')) {
        return {
          disabled: true,
          note: monsterActionOccurrenceMessages.singletonKind({ kind: 'shape-shift' }),
        }
      }
    }
    return {}
  }
  return undefined
}

function acquisitionStateForBonusItem(
  itemId: string,
  sections: MonsterActionSectionRows,
): AcquisitionItemState | undefined {
  if (!itemId.startsWith('bonus:')) return undefined
  return disabledWhenSingleton(sections, 'bonusActions', itemId.slice('bonus:'.length))
}

const PORTABLE_CREATE_KINDS = new Set(['leap', 'teleport', 'take-actions'])

function portableCreateKindFromItemId(itemId: string): string | undefined {
  const prefix = 'create:'
  if (!itemId.startsWith(prefix)) return undefined
  const kind = itemId.slice(prefix.length)
  return PORTABLE_CREATE_KINDS.has(kind) ? kind : undefined
}

function singletonLockSectionForPortableKind(
  kind: string,
  menuSection: MonsterActionSection | undefined,
): MonsterActionSection | undefined {
  if (kind === 'teleport' && menuSection) return menuSection
  if (menuSection === 'bonusActions') return 'bonusActions'
  return undefined
}

function acquisitionStateForPortableCreateItem(
  itemId: string,
  sections: MonsterActionSectionRows,
  section?: MonsterActionSection,
): AcquisitionItemState | undefined {
  const kind = portableCreateKindFromItemId(itemId)
  if (!kind) return undefined
  const lockSection = singletonLockSectionForPortableKind(kind, section)
  if (!lockSection) return {}
  return disabledWhenSingleton(sections, lockSection, kind)
}

function naturalAttackPresetIdFromItemId(itemId: string): ActionPresetId | undefined {
  const leaf = parseFamilyAcquisitionItemId(itemId)
  if (
    leaf?.namespace !== 'monster-action' ||
    leaf.definitionId !== 'natural-weapon' ||
    leaf.familyId !== 'natural-attack' ||
    leaf.generic
  )
    return undefined
  return leaf.presetId as ActionPresetId
}

function acquisitionStateForNaturalPreset(
  itemId: string,
  sections: MonsterActionSectionRows,
): AcquisitionItemState {
  const presetId = naturalAttackPresetIdFromItemId(itemId)
  if (!presetId) return {}
  const family = getPresetFamily('monster-action', 'natural-weapon', 'natural-attack')
  const presetRow = family?.presets.find((row) => row.id === presetId)
  if (!presetRow) return {}
  const form = presetRow.publishConfig.form
  if (typeof form !== 'string') return {}
  const existing = findNaturalByForm(sections, form)
  return existing?.id
    ? { disabled: true, note: monsterActionOccurrenceMessages.naturalFormDuplicate() }
    : {}
}

/** Acquisition menu state for a known add-menu id. */
export function acquisitionStateForItem(
  itemId: string,
  sections: MonsterActionSectionRows,
  options?: { section?: MonsterActionSection },
): AcquisitionItemState {
  return (
    acquisitionStateForFixedItem(itemId, sections) ??
    acquisitionStateForBonusItem(itemId, sections) ??
    acquisitionStateForPortableCreateItem(itemId, sections, options?.section) ??
    acquisitionStateForNaturalPreset(itemId, sections)
  )
}
