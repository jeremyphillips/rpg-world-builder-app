import {
  resolveActionDisplayName,
  type ResolveActionDisplayNameInput,
} from '../../content/naming/resolve-action-display-name'
import {
  monsterActionAuthoring,
  type MonsterActionNameAuthority,
} from '../../content/monster/monster-action-authoring'
import type { CreatureEquipmentCatalog } from '../creature/equipment'
import type { EquipmentInstance } from '../../content/equipment/instance/instance'
import type { MagicPropertyDefinitionProvider } from '../../content/equipment/instance/magic-property'

export const MONSTER_ACTION_UNRESOLVED_REFERENCE = 'Unresolved reference'

export type MonsterActionIdentitySourceState = 'resolved' | 'pending' | 'missing' | 'none'

export type ResolvedMonsterActionIdentity = {
  authority: MonsterActionNameAuthority
  sourceState: MonsterActionIdentitySourceState
  defaultName?: string
  /** Explicit stored name on a derived action. Absent for authored primary names. */
  customName?: string
  displayName: string
}

export type MonsterActionIdentitySubject = {
  kind: string
  name?: string
  familyId?: string
  recognizedPresetId?: string
  equipmentEntryId?: string
}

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

function identity(args: {
  authority: MonsterActionNameAuthority
  sourceState: MonsterActionIdentitySourceState
  defaultName?: string
  customName?: string
}): ResolvedMonsterActionIdentity {
  const displayName =
    args.customName ??
    (args.sourceState === 'resolved' ? args.defaultName : undefined) ??
    (args.sourceState === 'missing' ? MONSTER_ACTION_UNRESOLVED_REFERENCE : '')
  return {
    authority: args.authority,
    sourceState: args.sourceState,
    ...(args.defaultName ? { defaultName: args.defaultName } : {}),
    ...(args.customName ? { customName: args.customName } : {}),
    displayName,
  }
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

function sourceStateFromDisplay(
  action: MonsterActionIdentitySubject,
  input: ResolveMonsterActionIdentityInput,
  resolvedName: string,
  source: ReturnType<typeof resolveActionDisplayName>['source'],
): MonsterActionIdentitySourceState {
  if (source === 'reference' && resolvedName === MONSTER_ACTION_UNRESOLVED_REFERENCE) {
    return 'missing'
  }
  if (source === 'incomplete' && action.kind === 'weapon') {
    const entry = (input.equipment ?? []).find((row) => row.entryId === action.equipmentEntryId)
    if (action.equipmentEntryId && entry && input.equipmentCatalogStatus === 'pending') {
      return 'pending'
    }
  }
  if (source === 'unresolved-preset') return resolvedName ? 'resolved' : 'missing'
  if (resolvedName.length > 0) return 'resolved'
  return 'missing'
}

/** Effective action name. Derived defaults stay unresolved until this call; they are not stored. */
export function resolveMonsterActionIdentity(
  input: ResolveMonsterActionIdentityInput,
): ResolvedMonsterActionIdentity {
  const action = input.action
  if (!action || typeof action.kind !== 'string') {
    return { authority: 'authored', sourceState: 'none', displayName: '' }
  }
  const authoring = monsterActionAuthoring(action)
  const stored = explicitName(action.name)
  const resolved = resolveActionDisplayName(toIdentityInput(input))
  const authority = authoring.name
  if (authority === 'authored') {
    return { authority, sourceState: 'none', displayName: stored ?? '' }
  }
  const sourceState = sourceStateFromDisplay(action, input, resolved.name, resolved.source)
  const defaultName = stored ? undefined : resolved.name || undefined
  return identity({
    authority,
    sourceState,
    defaultName,
    customName: stored,
  })
}
