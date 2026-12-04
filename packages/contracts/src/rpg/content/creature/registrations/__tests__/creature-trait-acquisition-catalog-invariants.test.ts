import { describe, expect, it } from 'vitest'

import '../../../mechanical-definition-registrations'
import { CREATURE_TRAIT_TEMPLATE_IDS } from '../../traits/templates'
import { CREATURE_TRAIT_VOCABULARY_IDS } from '../../../../vocab/creature/trait-vocabulary'
import { SENSES_ACQUISITION_NAVIGATION_GROUP } from '../../traits/senses-navigation-group'
import { assertCreatureTraitAcquisitionCatalogInvariants } from '../creature-trait-acquisition-catalog-invariants'
import {
  listRegisteredDefinitions,
  listPresetFamilies,
} from '../../../preset-family/mechanical-definition-registry'

const TEMPLATE_OVERLAP_VOCABULARY_IDS = [
  'magic-resistance',
  'pack-tactics',
  'light-sensitivity',
  'legendary-resistance',
] as const

describe('creature trait acquisition catalog invariants', () => {
  it('passes after production mechanical registrations load', () => {
    expect(() => assertCreatureTraitAcquisitionCatalogInvariants()).not.toThrow()
  })

  it('maps every vocabulary id to exactly one acquisition target', () => {
    for (const vocabularyId of CREATURE_TRAIT_VOCABULARY_IDS) {
      const definitions = listRegisteredDefinitions({ namespace: 'creature-trait' }).filter(
        (row) => row.definitionId === vocabularyId,
      )
      expect(definitions).toHaveLength(1)
    }
  })

  it('keeps template vocabulary ids on trait-template definitions only', () => {
    for (const templateId of TEMPLATE_OVERLAP_VOCABULARY_IDS) {
      const definition = listRegisteredDefinitions({ namespace: 'creature-trait' }).find(
        (row) => row.definitionId === templateId,
      )
      expect(definition?.acquisitionTarget).toEqual({
        definition: 'trait-template',
        templateId,
      })
      expect(
        listRegisteredDefinitions({ namespace: 'creature-trait' }).some(
          (row) =>
            row.acquisitionTarget.definition === 'monster-trait' &&
            row.acquisitionTarget.definitionId === templateId,
        ),
      ).toBe(false)
    }
  })

  it('keeps save off the vocabulary and on content-trait:save', () => {
    expect(CREATURE_TRAIT_VOCABULARY_IDS).not.toContain('save')
    const save = listRegisteredDefinitions({ namespace: 'creature-trait' }).find(
      (row) => row.definitionId === 'save',
    )
    expect(save?.acquisitionTarget).toEqual({ definition: 'content-trait', kind: 'save' })
  })

  it('excludes sense templates from vocabulary ids', () => {
    for (const senseTemplateId of SENSES_ACQUISITION_NAVIGATION_GROUP.members) {
      expect(CREATURE_TRAIT_VOCABULARY_IDS).not.toContain(senseTemplateId)
      expect(CREATURE_TRAIT_TEMPLATE_IDS).toContain(senseTemplateId)
    }
  })

  it('uses at most one preset family per definition with matching family id', () => {
    for (const definition of listRegisteredDefinitions({ namespace: 'creature-trait' })) {
      const families = listPresetFamilies('creature-trait', definition.definitionId)
      expect(families.length).toBeLessThanOrEqual(1)
      if (families.length === 1) {
        expect(families[0]?.id).toBe(definition.definitionId)
      }
    }
  })

  it('keeps navigation group ids disjoint from preset family ids', () => {
    const familyIds = new Set<string>()
    for (const definition of listRegisteredDefinitions({ namespace: 'creature-trait' })) {
      for (const family of definition.families.values()) {
        familyIds.add(family.id)
      }
    }
    expect(familyIds.has(SENSES_ACQUISITION_NAVIGATION_GROUP.id)).toBe(false)
  })
})
