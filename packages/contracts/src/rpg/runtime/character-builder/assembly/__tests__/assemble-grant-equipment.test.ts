import { describe, expect, it } from 'vitest'

import { equipmentSchema } from '../../../../content/equipment'
import { createEmptyCharacterBuilderDraft } from '../../draft/draft'
import { indexCharacterBuildCatalog, type CharacterBuildCatalog } from '../../context'
import {
  dwarfSpecies,
  proficiencyTestCatalog,
} from '../../__tests__/fixtures/proficiency-test-fixtures'
import { deriveEquipmentDraftEntries } from '../../equipment/inventory/derive-equipment-draft-entries'
import { startingEquipmentChoiceSetId } from '../../equipment/starting/resolve-starting-equipment-choice-sets'
import { resolveChoiceSetsFromActiveCohort } from '../../resolvers/grants/active-grant-choice-sets'
import { collectActiveCharacterGrants } from '../../resolvers/grants/collect-active-character-grants'
import type { ClassStored } from '../../../../content/classes/class'
import type { Species } from '../../../../content/species'

const RULESET = 'srd-cc-5.2.1' as const

const dagger = equipmentSchema.parse({
  id: `${RULESET}:dagger`,
  slug: 'dagger',
  rulesetId: RULESET,
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Dagger',
  description: '',
  cost: { amount: 2, currency: 'gp' },
  weight: { value: 1, unit: 'lb' },
  kind: 'weapon',
  category: 'simple',
  mode: 'melee',
  damage: { dice: { count: 1, faces: 4 } },
  damageType: 'piercing',
  properties: ['finesse', 'light', 'thrown'],
  mastery: 'nick',
  range: { normal: 20, long: 60 },
})

const speciesWithEquipment = {
  ...dwarfSpecies,
  id: 'srd-cc-5.2.1:equip-species',
  slug: 'equip-species',
  name: 'Equip Species',
  traits: [
    {
      kind: 'custom' as const,
      id: 'gear',
      name: 'Gear',
      grantGroups: [
        {
          grants: [
            {
              id: 'fixed-dagger',
              kind: 'equipment' as const,
              grant: { kind: 'grant' as const, equipmentSlug: 'dagger', quantity: 1 },
            },
            {
              id: 'choice-dagger',
              kind: 'equipment' as const,
              grant: {
                kind: 'choice' as const,
                choose: 1,
                pool: { source: 'explicit' as const, equipmentSlugs: ['dagger'] },
              },
            },
          ],
        },
      ],
    },
  ],
} satisfies Species

const classWithStartingGold = {
  ...proficiencyTestCatalog.classes[0]!,
  characterCreation: {
    startingEquipment: {
      choose: 1,
      options: [
        {
          id: 'starting-gold',
          label: 'Starting Gold',
          items: [],
          wealth: { gp: 100 },
        },
      ],
    },
  },
} satisfies ClassStored

describe('assemble grant equipment from active cohort', () => {
  it('composes fixed and choice equipment without using the draft grant channel', () => {
    const catalog = {
      ...proficiencyTestCatalog,
      species: [speciesWithEquipment],
      classes: [classWithStartingGold],
      equipment: [dagger],
    } satisfies CharacterBuildCatalog
    const catalogIndex = indexCharacterBuildCatalog(catalog)
    const cohort = collectActiveCharacterGrants({
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        species: { speciesId: speciesWithEquipment.id },
      },
      catalogIndex,
    })
    const choiceSets = resolveChoiceSetsFromActiveCohort(cohort, catalogIndex)
    const equipmentChoice = choiceSets.find((choice) => choice.choiceType === 'equipment')
    expect(equipmentChoice).toBeDefined()

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: speciesWithEquipment.id },
      class: { classId: classWithStartingGold.id, level: 1 },
      equipment: {
        mode: 'gold' as const,
        purchases: [{ equipmentId: dagger.id, quantity: 1, sourceMode: 'manual' as const }],
        editedSincePackageSelection: false,
      },
      choiceSelections: {
        [startingEquipmentChoiceSetId(classWithStartingGold.id)]: ['starting-gold'],
        [equipmentChoice!.id]: [dagger.id],
      },
    }

    const inventory = deriveEquipmentDraftEntries(draft, catalogIndex, { choiceSets })
    const daggers = inventory.weapons.filter((row) => row.equipmentId === dagger.id)

    expect(daggers.reduce((total, row) => total + row.quantity, 0)).toBe(3)
    expect('grants' in (draft.equipment ?? {})).toBe(false)
    expect(
      daggers.some((row) => row.sources?.some((source) => source.grantRowId === 'fixed-dagger')),
    ).toBe(true)
    expect(
      daggers.some((row) => row.sources?.some((source) => source.grantRowId === 'choice-dagger')),
    ).toBe(true)
  })
})
