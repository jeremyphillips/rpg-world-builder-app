import {
  resolveActionDisplayName,
  type ResolveActionDisplayNameInput,
} from './resolve-action-display-name'
import {
  resolvedDisplayNameDefaultName,
  resolvedDisplayNameName,
  UNRESOLVED_REFERENCE_LABEL,
  type ResolvedDisplayName,
} from '../../../primitives/identity/resolved-display-name'
import {
  monsterActionAuthoring,
  type MonsterActionNameAuthority,
} from '../../../content/monster/action/authoring/action-authoring'
import { resolveAuthoredDisplayName } from '../../../content/naming/resolve-definition-display-name'
import type { CreatureEquipmentCatalog } from '../../creature/equipment/equipment'
import type { EquipmentInstance } from '../../../content/equipment/instance/instance'
import type { MagicPropertyDefinitionProvider } from '../../../content/equipment/instance/magic-property'

export { UNRESOLVED_REFERENCE_LABEL as MONSTER_ACTION_UNRESOLVED_REFERENCE } from '../../../primitives/identity/resolved-display-name'

export type MonsterActionIdentitySourceState = 'resolved' | 'pending' | 'missing' | 'none'

export type ResolvedMonsterActionIdentity = {
  identity: ResolvedDisplayName
  authority: MonsterActionNameAuthority
  sourceState: MonsterActionIdentitySourceState
  defaultName?: string
  /** Explicit stored name on a derived action. Absent for authored primary names. */
  customName?: string
  displayName: string
}

export type MonsterActionIdentitySubject = ResolveActionDisplayNameInput['action']

export type MonsterActionEquipmentCatalogStatus = 'pending' | 'ready' | 'error'

export type ResolveMonsterActionIdentityInput = {
  action: MonsterActionIdentitySubject
  equipment?: readonly EquipmentInstance[]
  equipmentCatalog?: CreatureEquipmentCatalog
  magicPropertyProvider?: MagicPropertyDefinitionProvider
  equipmentCatalogStatus?: MonsterActionEquipmentCatalogStatus
}

function explicitName(name: string | undefined): string | undefined {
  const trimmed = name?.trim()
  return trimmed ? trimmed : undefined
}

function sourceStateFromResolved(
  resolved: ReturnType<typeof resolveActionDisplayName>,
  action: MonsterActionIdentitySubject,
  input: ResolveMonsterActionIdentityInput,
): MonsterActionIdentitySourceState {
  if (resolved.source === 'pending-reference') return 'pending'
  if (resolved.source === 'unresolved-reference') return 'missing'
  if (
    resolved.source === 'unresolved-preset' ||
    resolved.source === 'unresolved-family' ||
    resolved.source === 'unresolved-definition'
  ) {
    return resolved.name.length > 0 ? 'resolved' : 'missing'
  }
  if (resolved.source === 'incomplete' && action.kind === 'weapon') {
    const entry = (input.equipment ?? []).find((row) => row.entryId === action.equipmentEntryId)
    if (action.equipmentEntryId && entry && input.equipmentCatalogStatus === 'pending') {
      return 'pending'
    }
  }
  if (resolvedDisplayNameName(resolved).length > 0) return 'resolved'
  return 'missing'
}

function toIdentityInput(input: ResolveMonsterActionIdentityInput): ResolveActionDisplayNameInput {
  return {
    action: input.action,
    equipment: input.equipment,
    equipmentCatalog: input.equipmentCatalog,
    magicPropertyProvider: input.magicPropertyProvider,
    equipmentCatalogStatus: input.equipmentCatalogStatus,
  }
}

/** Effective action name. Derived defaults stay unresolved until this call; they are not stored. */
export function resolveMonsterActionIdentity(
  input: ResolveMonsterActionIdentityInput,
): ResolvedMonsterActionIdentity {
  const action = input.action
  if (!action || typeof action.kind !== 'string') {
    return {
      identity: resolveAuthoredDisplayName(undefined),
      authority: 'authored',
      sourceState: 'none',
      displayName: '',
    }
  }
  const authoring = monsterActionAuthoring(action)
  const stored = explicitName(action.name)
  const resolved = resolveActionDisplayName(toIdentityInput(input))
  const authority = authoring.name
  if (authority === 'authored') {
    return { identity: resolved, authority, sourceState: 'none', displayName: stored ?? '' }
  }
  const sourceState = sourceStateFromResolved(resolved, action, input)
  const resolvedName = resolvedDisplayNameName(resolved)
  const resolvedDefault = resolvedDisplayNameDefaultName(resolved)
  const defaultName = stored
    ? resolvedDefault || undefined
    : resolvedName || resolvedDefault || undefined
  const displayName =
    stored ??
    (resolvedName || (resolved.source === 'unresolved-reference' ? UNRESOLVED_REFERENCE_LABEL : ''))
  return {
    identity: resolved,
    authority,
    sourceState,
    ...(defaultName ? { defaultName } : {}),
    ...(stored ? { customName: stored } : {}),
    displayName,
  }
}
