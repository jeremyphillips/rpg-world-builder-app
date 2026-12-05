import { describe, expect, it } from 'vitest'

import {
  createEmptyCharacterBuilderDraft,
  resolveCharacterBuild,
  resolveEffectiveBuilderSteps,
} from '@rpg/contracts'

import { populatedBuilderCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'

import { createCampaignPcBuilderContextFixture } from '../../lib/fixtures/character-builder-fixtures'
import { requestBuilderStepAdvance } from '../request-builder-step-advance.lib'

describe('requestBuilderStepAdvance', () => {
  it('applies allowlisted continue patches and advances the step', () => {
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const fighterId = populatedBuilderCatalog.classes[0]!.id
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: 'identity' as const,
      identity: { name: 'Rowan' },
      class: { classId: fighterId, level: 1 },
    }
    const resolution = resolveCharacterBuild(draft, context)
    const effectiveSteps = resolveEffectiveBuilderSteps(context, draft)

    const result = requestBuilderStepAdvance({
      draft,
      context,
      resolution,
      currentStepId: 'identity',
      effectiveSteps,
      patch: { identity: { name: 'Rowan Vale' } },
    })

    expect(result.status).toBe('advanced')
    if (result.status !== 'advanced') return

    expect(result.draft.identity.name).toBe('Rowan Vale')
    expect(result.draft.currentStepId).not.toBe('identity')
    expect(result.draft.touchedStepIds).toContain('identity')
  })

  it('ignores graph-owned keys smuggled through continue patches', () => {
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const fighterId = populatedBuilderCatalog.classes[0]!.id
    const wizardId = 'srd-cc-5.2.1:wizard'
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: 'identity' as const,
      identity: { name: 'Rowan' },
      class: { classId: fighterId, level: 1 },
      choiceSelections: { 'class-skills': ['athletics'] },
    }
    const resolution = resolveCharacterBuild(draft, context)
    const effectiveSteps = resolveEffectiveBuilderSteps(context, draft)

    const result = requestBuilderStepAdvance({
      draft,
      context,
      resolution,
      currentStepId: 'identity',
      effectiveSteps,
      patch: {
        identity: { name: 'Rowan' },
        class: { classId: wizardId, level: 9 },
        choiceSelections: { 'class-skills': ['arcana'] },
        equipment: {
          mode: 'gold',
          purchases: [],
          editedSincePackageSelection: true,
        },
        species: { speciesId: 'srd-cc-5.2.1:elf' },
      },
    })

    expect(result.status).toBe('advanced')
    if (result.status !== 'advanced') return

    expect(result.draft.class).toEqual(draft.class)
    expect(result.draft.choiceSelections).toEqual(draft.choiceSelections)
    expect(result.draft.equipment).toEqual(draft.equipment)
    expect(result.draft.species).toEqual(draft.species)
  })
})
