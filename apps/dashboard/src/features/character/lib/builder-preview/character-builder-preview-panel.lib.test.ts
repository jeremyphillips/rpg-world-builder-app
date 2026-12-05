import { describe, expect, it } from 'vitest'

import { createEmptyCharacterBuilderDraft, resolveAvailableChoices } from '@rpg/contracts'

import {
  createSpellsStepContextFixture,
  spellsStepWizardCantrips,
  spellsStepWizardClass,
} from '../spells/spells-step.fixtures'
import {
  collectPreviewSpellLabels,
  formatDerivedArmorClass,
  formatPreviewSpellsSubsection,
  resolveEquipmentPreviewEmptyHint,
} from './character-builder-preview-panel.lib'

const context = createSpellsStepContextFixture()

describe('character-builder-preview-panel.lib', () => {
  it('collects selected cantrip and spell labels in choice-set order', () => {
    const baseDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: spellsStepWizardClass.id, level: 1 as const },
    }
    const resolvedChoiceSets = resolveAvailableChoices(baseDraft, context)
    const cantripChoiceSet = resolvedChoiceSets.find(
      (choiceSet) => choiceSet.choiceType === 'cantrip',
    )
    expect(cantripChoiceSet).toBeDefined()
    const draft = {
      ...baseDraft,
      choiceSelections: {
        [cantripChoiceSet!.id]: [spellsStepWizardCantrips[0]!.id, spellsStepWizardCantrips[1]!.id],
      },
    }

    expect(collectPreviewSpellLabels(draft, resolvedChoiceSets)).toEqual([
      'Arcane Bolt',
      'Mage Hand',
    ])
  })

  it('shows an empty hint only when spellcasting is active and nothing is selected', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: spellsStepWizardClass.id, level: 1 as const },
    }
    const resolvedChoiceSets = resolveAvailableChoices(draft, context)

    expect(formatPreviewSpellsSubsection(draft, resolvedChoiceSets, true, true)).toEqual({
      resolvedText: null,
      emptyHint: 'Choose starting spells.',
    })
  })

  it('shows not-applicable copy for non-caster classes', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
    }
    const resolvedChoiceSets = resolveAvailableChoices(draft, context)

    expect(formatPreviewSpellsSubsection(draft, resolvedChoiceSets, true, false)).toEqual({
      resolvedText: null,
      emptyHint: 'Not applicable for this class.',
    })
  })

  it('prints the shared missing armor reference sentence', () => {
    expect(formatDerivedArmorClass({ status: 'unavailable', reason: 'missing-reference' })).toBe(
      'Missing armor reference',
    )
    expect(formatDerivedArmorClass({ status: 'unavailable', reason: 'missing-input' })).toBe('—')
    expect(formatDerivedArmorClass({ status: 'resolved', value: 16 })).toBe('16')
  })

  it('uses the pending hint while starting equipment is unresolved', () => {
    expect(resolveEquipmentPreviewEmptyHint(true, true)).toBe('Starting equipment not resolved')
    expect(resolveEquipmentPreviewEmptyHint(true, false)).toBe('Nothing selected yet.')
  })
})
