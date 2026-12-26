import { getMonsterBySlug } from '@rpg/catalog/monsters'
import { describe, expect, it } from 'vitest'

import { createSaveTraitRow } from '../../../../lib/creature-traits/creature-trait-add-menu'
import { buildMonsterSaveSelectionModeValueSyncs } from '../../actions/save/monster-save-selection-mode-form-sync'
import { canonicalizeMonsterFormSizes, monsterToFormValues } from '../../form/monster-form-values'
import { hydrateMonsterTraitFormRow } from '../monster-trait-form-hydration'

describe('hydrateMonsterTraitFormRows', () => {
  it('hydrates kobold template defaults into form values', () => {
    const seed = getMonsterBySlug('srd-cc-5.2.1', 'kobold-warrior')
    const values = monsterToFormValues(seed)
    const packTactics = values.traits?.find((trait) => trait.id === 'pack-tactics')
    const lightSensitivity = values.traits?.find((trait) => trait.id === 'light-sensitivity')
    expect(packTactics).toMatchObject({
      templateId: 'pack-tactics',
      config: { allyDistanceFeet: 5 },
    })
    expect(lightSensitivity).toMatchObject({
      templateId: 'light-sensitivity',
      config: { exposureKind: 'sunlight', rollTargets: ['attack', 'ability-check'] },
    })
  })

  it('merges preset defaults onto sparse configurable trait rows', () => {
    expect(hydrateMonsterTraitFormRow({ id: 'tunnel', definitionId: 'tunneler' })).toMatchObject({
      definitionId: 'tunneler',
      tunnelDiameterFeet: 10,
    })
    expect(hydrateMonsterTraitFormRow({ id: 'leap', definitionId: 'running-leap' })).toMatchObject({
      runningStartFeet: 10,
      longJumpFeet: 25,
    })
    expect(
      hydrateMonsterTraitFormRow({ id: 'form', definitionId: 'elemental-form' }),
    ).toMatchObject({
      passageWidth: { value: 1, unit: 'in' },
      occupiedSpace: 'any',
    })
    expect(
      hydrateMonsterTraitFormRow({ id: 'barbs', definitionId: 'grapple-damage' }),
    ).toMatchObject({
      relationships: ['grappling', 'grappled-by'],
    })
    expect(
      hydrateMonsterTraitFormRow({ id: 'morph', definitionId: 'flexible-form' }),
    ).toMatchObject({
      passageWidth: { value: 1, unit: 'in' },
    })
  })

  it('does not deep-merge template defaults into a present config on reload', () => {
    expect(
      hydrateMonsterTraitFormRow({
        kind: 'template',
        templateId: 'light-sensitivity',
        id: 'ls',
        config: { rollTargets: ['attack'] },
      }),
    ).toEqual({
      kind: 'template',
      templateId: 'light-sensitivity',
      id: 'ls',
      config: { rollTargets: ['attack'] },
    })
    expect(
      hydrateMonsterTraitFormRow({
        kind: 'template',
        templateId: 'pack-tactics',
        id: 'pt',
        config: {},
      }),
    ).toMatchObject({ config: {} })
  })

  it('does not refill cleared preset distance when another field was authored', () => {
    const row = { id: 'leap', definitionId: 'running-leap', runningStartFeet: 15 }
    expect(hydrateMonsterTraitFormRow(row)).toEqual(row)
    expect(hydrateMonsterTraitFormRow(row)).not.toHaveProperty('longJumpFeet')
  })

  it('does not rehydrate death-burst resolution after publish without resolution', () => {
    expect(hydrateMonsterTraitFormRow({ id: 'burst', definitionId: 'death-burst' })).toMatchObject({
      id: 'burst',
      definitionId: 'death-burst',
    })
    expect(
      hydrateMonsterTraitFormRow({ id: 'burst', definitionId: 'death-burst' }),
    ).not.toHaveProperty('resolution')
  })

  it('canonicalizes monster sizes in ascending rank for form persistence', () => {
    expect(canonicalizeMonsterFormSizes(['small', 'medium'])).toEqual(['small', 'medium'])
  })

  it('hydrates save traits to match traits value-sync settle shape', () => {
    const row = {
      ...createSaveTraitRow('qa-save'),
      name: 'QA P0 Harness Trait',
      resolution: {
        ...(createSaveTraitRow('qa-save').resolution as object),
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'con' },
            proficient: true,
          },
        },
      },
    }
    const hydrated = hydrateMonsterTraitFormRow(row)
    const valueSync = buildMonsterSaveSelectionModeValueSyncs().find(
      (sync) => sync.dependsOn[0] === 'traits',
    )!
    const settle = valueSync.apply({ traits: [hydrated] }, ['traits'])
    expect(settle).toBeUndefined()
  })

  it('hydrates water-breathing preset duration defaults when enabled in storage', () => {
    const values = monsterToFormValues({
      ...getMonsterBySlug('srd-cc-5.2.1', 'kobold-warrior'),
      traits: [
        {
          id: 'water',
          definitionId: 'water-breathing',
          outsideWaterBreathAmount: 1,
          outsideWaterBreathUnit: 'hour',
        },
      ],
    })
    expect(values.traits?.[0]).toMatchObject({
      definitionId: 'water-breathing',
      outsideWaterBreathAmount: 1,
      outsideWaterBreathUnit: 'hour',
    })
  })
})
