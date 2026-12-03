import { isWeaponEquipment, type Equipment } from '../equipment'
import type { EquipmentInstance } from '../equipment/instance/instance'
import type { MagicPropertyDefinitionProvider } from '../equipment/instance/magic-property'
import { resolveEquipmentInstanceSummary } from '../equipment/instance/resolve-equipment-instance-summary'
import {
  monsterActionAuthoring,
  type MonsterActionNameAuthority,
} from '../monster/action/authoring/action-authoring'
import { isPrimarySpellcastingAction } from '../monster/spellcasting/spell-casting-source'
import {
  resolvedDisplayName,
  resolvedDisplayNameDefaultName,
  resolvedDisplayNameName,
  type ResolvedDisplayName,
} from '../../primitives/identity/resolved-display-name'
import { MONSTER_ACTION_UNRESOLVED_REFERENCE } from '../../runtime/monster/resolve-monster-action-identity'
import {
  resolveAuthoredDisplayName,
  resolveReferenceDisplayName,
  resolveRegisteredDefinitionDisplayName,
} from './resolve-definition-display-name'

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

function referenceDefaultName(reference: ResolvedDisplayName): string {
  if (reference.source === 'unresolved-reference') {
    return MONSTER_ACTION_UNRESOLVED_REFERENCE
  }
  const defaultName = resolvedDisplayNameDefaultName(reference)
  if (defaultName) return defaultName
  return resolvedDisplayNameName(reference)
}

function weaponReferenceDisplay(input: ResolveActionDisplayNameInput): ResolvedDisplayName {
  const action = input.action
  const entry = (input.equipment ?? []).find((row) => row.entryId === action.equipmentEntryId)
  if (!action.equipmentEntryId || !entry) {
    return resolveReferenceDisplayName({ status: 'missing' })
  }
  if (input.equipmentCatalogStatus === 'pending') {
    return resolveReferenceDisplayName({ status: 'pending' })
  }
  const item = input.equipmentCatalog?.get(entry.equipmentId)
  if (!item || !isWeaponEquipment(item)) {
    return resolveReferenceDisplayName({ status: 'missing' })
  }
  const displayName = resolveEquipmentInstanceSummary(
    entry,
    item,
    input.magicPropertyProvider ?? (() => undefined),
  ).displayName
  if (!displayName || displayName === entry.equipmentId) {
    return resolveReferenceDisplayName({ status: 'missing' })
  }
  return resolveReferenceDisplayName({ status: 'resolved', name: displayName })
}

function derivedMechanicalDisplay(
  action: ActionDisplayNameSubject,
): ResolvedDisplayName | undefined {
  if (action.kind === 'weapon') return undefined
  if (action.kind === 'spell' && isPrimarySpellcastingAction(action)) {
    return resolveRegisteredDefinitionDisplayName(
      { namespace: 'monster-action', definitionId: 'spell' },
      {},
    )
  }
  if (action.familyId || action.recognizedPresetId || action.kind === 'multiattack') {
    return resolveRegisteredDefinitionDisplayName(
      { namespace: 'monster-action', definitionId: action.kind },
      {
        familyId: action.familyId,
        recognizedPresetId: action.recognizedPresetId,
      },
    )
  }
  return undefined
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
    return resolveAuthoredDisplayName(undefined)
  }
  const authoring = monsterActionAuthoring(action)
  const stored = explicitName(action.name)
  if (authoring.name === 'authored') {
    return resolveAuthoredDisplayName(stored)
  }
  if (authoring.source === 'equipment') {
    const reference = weaponReferenceDisplay(input)
    if (stored) {
      const defaultName = referenceDefaultName(reference)
      if (defaultName) {
        return resolvedDisplayName({
          name: stored,
          defaultName,
          source: 'override',
        })
      }
      return resolveAuthoredDisplayName(stored)
    }
    return reference
  }
  const derived = derivedMechanicalDisplay(action)
  if (!derived) {
    return resolveAuthoredDisplayName(stored)
  }
  if (stored) {
    return resolveRegisteredDefinitionDisplayName(
      { namespace: 'monster-action', definitionId: action.kind },
      {
        familyId: action.familyId,
        recognizedPresetId: action.recognizedPresetId,
      },
      stored,
    )
  }
  return derived
}
