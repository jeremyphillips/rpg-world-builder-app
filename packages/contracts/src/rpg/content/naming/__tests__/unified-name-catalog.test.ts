import { describe, expect, it } from 'vitest'
import { resolvedDisplayNameName } from '../../../primitives/identity/resolved-display-name'

import '../../mechanical-definition-registrations'
import { monsterActionSchema } from '../../monster/action/schemas/actions-schema'
import { resolveActionDisplayName } from '../resolve-action-display-name'
import {
  resolveCreatureTraitAssignmentDisplayName,
  resolveTraitDisplayName,
} from '../resolve-trait-display-name'
import { naturalAttackFamily } from '../../monster/action/presets/action-preset-family-registrations'
import {
  createRegisteredBreathSaveAction,
  getRegisteredBreathPreset,
  registeredBreathPresetIds,
} from '../../../runtime/monster/__tests__/fixtures/save-breath-verification-fixtures'
import { isAcquisitionSelection } from '../../preset-family/acquisition-selection'

const HELL_HOUND_BITE = {
  id: 'bite',
  kind: 'natural-weapon' as const,
  familyId: 'natural-attack',
  recognizedPresetId: 'bite',
  form: 'bite' as const,
  mode: 'melee' as const,
  reach: 5,
  damage: { dice: { count: 1, faces: 8 } },
  damageType: 'piercing',
}

const HELL_HOUND_FIRE_BREATH = {
  id: 'fire-breath',
  kind: 'save' as const,
  familyId: 'breath-weapon',
  recognizedPresetId: 'fire-breath',
  resolution: {
    selectionMode: 'self' as const,
    areaOfEffect: { shape: 'cone' as const, length: { value: 15, unit: 'ft' as const } },
    method: {
      kind: 'saving-throw' as const,
      ability: 'dex' as const,
      dcSource: { kind: 'ability' as const, ability: 'con' as const, proficient: true },
    },
    effects: [
      {
        id: 'damage',
        kind: 'damage' as const,
        roll: { dice: { count: 5, faces: 6 } },
        damageType: 'fire' as const,
      },
    ],
    outcomes: [
      {
        result: 'failed-save' as const,
        effects: [
          { kind: 'effect-reference' as const, effectId: 'damage', amount: 'full' as const },
        ],
      },
      {
        result: 'successful-save' as const,
        effects: [
          { kind: 'effect-reference' as const, effectId: 'damage', amount: 'half' as const },
        ],
      },
    ],
  },
  limitedUse: { kind: 'recharge' as const, minRoll: 5 },
}

const KOBOLD_SUNLIGHT = {
  kind: 'template' as const,
  id: 'light-sensitivity',
  templateId: 'light-sensitivity',
  familyId: 'light-sensitivity',
  recognizedPresetId: 'sunlight-sensitivity',
  config: { exposureKind: 'sunlight' as const, rollTargets: ['attack', 'ability-check'] as const },
}

describe('unified name catalog preservation', () => {
  it('resolves hell hound fire breath and bite display names', () => {
    expect(
      resolvedDisplayNameName(resolveActionDisplayName({ action: HELL_HOUND_FIRE_BREATH })),
    ).toBe('Fire Breath')
    expect(resolvedDisplayNameName(resolveActionDisplayName({ action: HELL_HOUND_BITE }))).toBe(
      'Bite',
    )
  })

  it('resolves kobold sunlight sensitivity from stored identity fields', () => {
    expect(resolvedDisplayNameName(resolveTraitDisplayName(KOBOLD_SUNLIGHT))).toBe(
      'Sunlight Sensitivity',
    )
  })

  it('resolves constrict and damage aura from stored identity fields', () => {
    expect(
      resolvedDisplayNameName(
        resolveActionDisplayName({
          action: { kind: 'save', recognizedPresetId: 'constrict' },
        }),
      ),
    ).toBe('Constrict')

    expect(
      resolvedDisplayNameName(
        resolveCreatureTraitAssignmentDisplayName({ definitionId: 'damage-aura' }),
      ),
    ).toBe('Damage Aura')
    expect(
      resolvedDisplayNameName(
        resolveCreatureTraitAssignmentDisplayName({
          definitionId: 'damage-aura',
          familyId: 'damage-aura',
          recognizedPresetId: 'fire-aura',
        }),
      ),
    ).toBe('Fire Aura')
  })

  it('keeps a detached bite draft derived as Natural Attack after parse round-trip', () => {
    const detached = { ...HELL_HOUND_BITE }
    delete (detached as { recognizedPresetId?: string }).recognizedPresetId
    const parsed = monsterActionSchema.parse(detached)
    expect(resolvedDisplayNameName(resolveActionDisplayName({ action: parsed }))).toBe(
      'Natural Attack',
    )
  })

  it('builds generic natural attack drafts from the family constructor', () => {
    const selection = naturalAttackFamily.generic()
    expect(isAcquisitionSelection(selection)).toBe(true)
    const draft = selection.createDraft('generic-bite')
    expect(draft).toMatchObject({ familyId: 'natural-attack', kind: 'natural-weapon' })
    expect(draft).not.toHaveProperty('recognizedPresetId')
  })

  it.each(registeredBreathPresetIds())(
    'resolves registered breath preset %s display name from recognizedPresetId',
    (presetId) => {
      const registration = getRegisteredBreathPreset(presetId)
      const action = createRegisteredBreathSaveAction(presetId)
      expect(resolvedDisplayNameName(resolveActionDisplayName({ action }))).toBe(registration.label)
    },
  )

  it('honors frost breath name override while keeping cold-breath preset identity', () => {
    const action = createRegisteredBreathSaveAction('cold-breath', { name: 'Frost Breath' })
    expect(resolvedDisplayNameName(resolveActionDisplayName({ action }))).toBe('Frost Breath')
    expect(action).toMatchObject({
      recognizedPresetId: 'cold-breath',
      familyId: 'breath-weapon',
    })
  })
})
