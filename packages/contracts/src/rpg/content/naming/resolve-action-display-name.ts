import { isWeaponEquipment, type Equipment } from '../equipment'
import type { EquipmentInstance } from '../equipment/instance/instance'
import type { MagicPropertyDefinitionProvider } from '../equipment/instance/magic-property'
import { resolveEquipmentInstanceSummary } from '../equipment/instance/resolve-equipment-instance-summary'
import {
  getFlatRecognizedPreset,
  getPresetFamily,
  resolveRegisteredPresetLabel,
} from '../preset-family/preset-family-registry'
import { getMonsterActionKindLabel } from '../../vocab/monster-action-kind'
import '../action/action-preset-family-registrations'
import '../creature/traits/light-sensitivity-family-registrations'
import {
  monsterActionAuthoring,
  type MonsterActionNameAuthority,
} from '../monster/monster-action-authoring'
import { isPrimarySpellcastingAction } from '../monster/spell-casting-source'
import type { DerivedNameInput } from './derive-name-input'
import { resolveAuthoredName } from './resolve-authored-name'
import { resolveDerivedDisplayName } from './resolve-derived-display-name'
import type { ResolvedDisplayName } from '../../primitives/facing/resolved-display-name'

export type ActionDisplayNameSubject = {
  kind: string
  name?: string
  familyId?: string
  recognizedPresetId?: string
  equipmentEntryId?: string
  profile?: string
}

export type ResolveActionDisplayNameInput = {
  action: ActionDisplayNameSubject
  equipment?: readonly EquipmentInstance[]
  equipmentCatalog?: Map<string, Equipment> | { get(id: string): Equipment | undefined }
  magicPropertyProvider?: MagicPropertyDefinitionProvider
  equipmentCatalogStatus?: 'pending' | 'ready' | 'error'
}

function explicitName(name: string | undefined): string | undefined {
  const trimmed = name?.trim()
  return trimmed ? trimmed : undefined
}

function derivedInputFromAction(action: ActionDisplayNameSubject): DerivedNameInput | undefined {
  const definitionId = action.kind
  if (action.familyId || action.recognizedPresetId) {
    const labels = resolveRegisteredPresetLabel(
      definitionId,
      action.familyId,
      action.recognizedPresetId,
    )
    if (!labels) {
      const fallback =
        getPresetFamily(definitionId, action.familyId ?? '')?.label ??
        getFlatRecognizedPreset(definitionId, action.recognizedPresetId ?? '')?.label ??
        getMonsterActionKindLabel(action.kind as never)
      return {
        kind: 'base',
        base: { kind: 'unresolved-preset', fallbackLabel: fallback },
      }
    }
    if (labels.presetLabel) {
      return { kind: 'base', base: { kind: 'recognized-preset', label: labels.presetLabel } }
    }
    if (labels.familyLabel) {
      return { kind: 'base', base: { kind: 'family', label: labels.familyLabel } }
    }
    return {
      kind: 'base',
      base: { kind: 'unresolved-preset', fallbackLabel: labels.fallbackLabel },
    }
  }
  if (action.kind === 'multiattack') {
    return {
      kind: 'base',
      base: { kind: 'definition', label: getMonsterActionKindLabel('multiattack') },
    }
  }
  if (action.kind === 'weapon') return undefined
  if (action.kind === 'spell' && isPrimarySpellcastingAction(action)) {
    return { kind: 'base', base: { kind: 'definition', label: 'Spellcasting' } }
  }
  return undefined
}

function weaponReferenceBase(
  input: ResolveActionDisplayNameInput,
): DerivedNameInput['kind'] extends 'override'
  ? never
  : Extract<DerivedNameInput, { kind: 'base' }> | undefined {
  const action = input.action
  const entry = (input.equipment ?? []).find((row) => row.entryId === action.equipmentEntryId)
  if (!action.equipmentEntryId || !entry) {
    return { kind: 'base', base: { kind: 'reference', status: 'missing' } }
  }
  if (input.equipmentCatalogStatus === 'pending') {
    return { kind: 'base', base: { kind: 'reference', status: 'pending' } }
  }
  const item = input.equipmentCatalog?.get(entry.equipmentId)
  if (!item || !isWeaponEquipment(item)) {
    return { kind: 'base', base: { kind: 'reference', status: 'missing' } }
  }
  const displayName = resolveEquipmentInstanceSummary(
    entry,
    item,
    input.magicPropertyProvider ?? (() => undefined),
  ).displayName
  if (!displayName || displayName === entry.equipmentId) {
    return { kind: 'base', base: { kind: 'reference', status: 'missing' } }
  }
  return {
    kind: 'base',
    base: { kind: 'reference', status: 'resolved', name: displayName },
  }
}

export function resolveActionNameAuthority(
  action: ActionDisplayNameSubject,
): MonsterActionNameAuthority {
  return monsterActionAuthoring(action).name
}

export function resolveActionDisplayName(
  input: ResolveActionDisplayNameInput,
): ResolvedDisplayName {
  const action = input.action
  if (!action || typeof action.kind !== 'string') {
    return resolveAuthoredName(undefined)
  }
  const authoring = monsterActionAuthoring(action)
  const stored = explicitName(action.name)
  if (authoring.name === 'authored') {
    return resolveAuthoredName(stored)
  }
  const base =
    authoring.source === 'equipment' ? weaponReferenceBase(input) : derivedInputFromAction(action)
  if (!base) {
    return resolveAuthoredName(stored)
  }
  if (stored) {
    return resolveDerivedDisplayName({ kind: 'override', name: stored, base: base.base })
  }
  return resolveDerivedDisplayName(base)
}
