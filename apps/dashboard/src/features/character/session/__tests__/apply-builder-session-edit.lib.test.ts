import { describe, expect, it } from 'vitest'

import {
  createEmptyCharacterBuilderDraft,
  resolveCharacterBuild,
  resolutionChoiceSets,
} from '@rpg/contracts'

import { populatedBuilderCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'

import { createCampaignPcBuilderContextFixture } from '../../lib/fixtures/character-builder-fixtures'
import {
  applyBuilderSessionChoiceSelection,
  applyBuilderSessionEquipmentPatch,
} from '../apply-builder-session-edit.lib'

describe('applyBuilderSessionChoiceSelection', () => {
  it('returns null for ineligible selections without mutating touch state', () => {
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: populatedBuilderCatalog.classes[0]!.id, level: 1 },
    }
    const resolution = resolveCharacterBuild(draft, context)
    const choiceSets = resolutionChoiceSets(resolution) ?? []
    const target = choiceSets.find((choiceSet) => choiceSet.max > 0)
    expect(target).toBeDefined()

    const result = applyBuilderSessionChoiceSelection(draft, resolution, target!.id, [
      'not-a-real-option-id',
    ])

    expect(result).toBeNull()
  })
})

describe('applyBuilderSessionEquipmentPatch', () => {
  it('merges equipment patches and marks the current step touched', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: 'equipment',
      class: { classId: populatedBuilderCatalog.classes[0]!.id, level: 1 },
    }

    const next = applyBuilderSessionEquipmentPatch(draft, {
      equipment: { mode: 'gold', purchases: [], editedSincePackageSelection: false },
    })

    expect(next.equipment?.mode).toBe('gold')
    expect(next.touchedStepIds).toContain('equipment')
  })
})
