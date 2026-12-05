import type { SaveMethodDcSourceKind } from '../../../../vocab/mechanics/save-method-dc-source'

export const CREATURE_AUTHORING_DC_MODES = Object.freeze([
  'fixed',
  'ability',
] as const) satisfies readonly SaveMethodDcSourceKind[]

export type SaveMechanicalPresentation = 'envelope' | 'locked-sentence'

export type SaveMechanicalTargeting = 'segmented' | 'area-from-self'

export type SaveMechanicalEffectsCapability = 'damage-only' | 'unrestricted'

export type SaveMechanicalDescriptorNamespace = 'monster-action' | 'creature-trait'

export type SaveMechanicalDescriptor = {
  readonly presentation: SaveMechanicalPresentation
  readonly targeting: SaveMechanicalTargeting
  readonly effects: SaveMechanicalEffectsCapability
  readonly bindingPrefix: 'resolution'
  readonly subjectNoun: 'monster' | 'creature'
  readonly dcModes?: readonly SaveMethodDcSourceKind[]
}

export type SaveMechanicalDescriptorKey = {
  readonly namespace: SaveMechanicalDescriptorNamespace
  readonly definitionId: string
  readonly familyId?: string
}

const MONSTER_SAVE = Object.freeze({
  presentation: 'envelope',
  targeting: 'segmented',
  effects: 'damage-only',
  bindingPrefix: 'resolution',
  subjectNoun: 'monster',
  dcModes: CREATURE_AUTHORING_DC_MODES,
} satisfies SaveMechanicalDescriptor)

const CREATURE_SAVE = Object.freeze({
  ...MONSTER_SAVE,
  subjectNoun: 'creature',
} satisfies SaveMechanicalDescriptor)

const LOCKED_CREATURE_SAVE = Object.freeze({
  presentation: 'locked-sentence',
  targeting: 'segmented',
  effects: 'unrestricted',
  bindingPrefix: 'resolution',
  subjectNoun: 'creature',
} satisfies SaveMechanicalDescriptor)

const SAVE_MECHANICAL_DESCRIPTORS: ReadonlyMap<string, SaveMechanicalDescriptor> = new Map<
  string,
  SaveMechanicalDescriptor
>([
  [descriptorRegistryKey({ namespace: 'monster-action', definitionId: 'save' }), MONSTER_SAVE],
  [
    descriptorRegistryKey({
      namespace: 'monster-action',
      definitionId: 'save',
      familyId: 'breath-weapon',
    }),
    Object.freeze({
      ...MONSTER_SAVE,
      targeting: 'area-from-self',
    }),
  ],
  [descriptorRegistryKey({ namespace: 'creature-trait', definitionId: 'save' }), CREATURE_SAVE],
  [
    descriptorRegistryKey({
      namespace: 'creature-trait',
      definitionId: 'death-burst',
      familyId: 'death-burst',
    }),
    Object.freeze({
      ...CREATURE_SAVE,
      targeting: 'area-from-self',
    }),
  ],
  [
    descriptorRegistryKey({ namespace: 'creature-trait', definitionId: 'fear-aura' }),
    LOCKED_CREATURE_SAVE,
  ],
  [
    descriptorRegistryKey({ namespace: 'creature-trait', definitionId: 'stench' }),
    LOCKED_CREATURE_SAVE,
  ],
])

function descriptorRegistryKey(input: SaveMechanicalDescriptorKey): string {
  return JSON.stringify([input.namespace, input.definitionId, input.familyId])
}

export function getSaveMechanicalDescriptor(
  input: SaveMechanicalDescriptorKey,
): SaveMechanicalDescriptor | undefined {
  return SAVE_MECHANICAL_DESCRIPTORS.get(descriptorRegistryKey(input))
}

export function requireSaveMechanicalDescriptor(
  input: SaveMechanicalDescriptorKey,
): SaveMechanicalDescriptor {
  const descriptor = getSaveMechanicalDescriptor(input)
  if (!descriptor) {
    const key = descriptorRegistryKey(input)
    throw new Error(`Missing save mechanical descriptor "${key}".`)
  }
  return descriptor
}
