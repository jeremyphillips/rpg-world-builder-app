import { describe, expect, it } from 'vitest'

import {
  createEmptyCharacterBuilderDraft,
  resolveCharacterBuild,
  resolutionChoiceSets,
  type CharacterBuilderDraft,
} from '@rpg/contracts'

import { populatedBuilderCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'

import {
  createCampaignPcBuilderContextFixture,
  createCampaignPcBuilderContextWithUnindexedCatalogFixture,
} from '../../lib/fixtures/character-builder-fixtures'
import {
  applyBuilderSessionChoiceSelection,
  confirmBuilderSessionGraphProposal,
  applyBuilderSessionEquipmentPatch,
  applyBuilderSessionFieldPatch,
  applyBuilderSessionGraphChange,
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

describe('applyBuilderSessionFieldPatch', () => {
  it('ignores graph-owned keys on step continue patches', () => {
    const fighterId = populatedBuilderCatalog.classes[0]!.id
    const wizardId = 'srd-cc-5.2.1:wizard'
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterId, level: 1 },
      choiceSelections: { skills: ['athletics'] },
    }

    const next = applyBuilderSessionFieldPatch(
      draft,
      {
        identity: { name: 'Test' },
        class: { classId: wizardId, level: 5 },
        choiceSelections: { skills: ['arcana'] },
      },
      false,
    )

    expect(next.identity.name).toBe('Test')
    expect(next.class).toEqual(draft.class)
    expect(next.choiceSelections).toEqual(draft.choiceSelections)
  })
})

describe('applyBuilderSessionGraphChange', () => {
  it('returns resolution_unavailable without committing when catalog resolution fails', () => {
    const context = createCampaignPcBuilderContextWithUnindexedCatalogFixture('classes')
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: populatedBuilderCatalog.classes[0]!.id, level: 1 },
    }

    expect(
      applyBuilderSessionGraphChange(draft, context, {
        type: 'setClass',
        classId: 'srd-cc-5.2.1:wizard',
      }),
    ).toEqual({ kind: 'resolution_unavailable' })
  })
})

describe('applyBuilderSessionEquipmentPatch', () => {
  it('merges equipment patches and marks the current step touched', () => {
    const draft: CharacterBuilderDraft = {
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

it('advances to the next surviving step only after confirming loss of the active class step', () => {
  const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    currentStepId: 'class' as const,
    class: {
      classId: populatedBuilderCatalog.classes[0]!.id,
      level: 3,
      subclassId: 'srd-cc-5.2.1:champion',
    },
  }
  const edit = applyBuilderSessionGraphChange(draft, context, { type: 'setLevel', level: 0 })
  if (edit.kind !== 'proposal') throw Error(edit.kind)
  expect(confirmBuilderSessionGraphProposal(edit.proposal, { ...draft }, context)).toEqual({
    kind: 'stale',
  })
  expect(confirmBuilderSessionGraphProposal(edit.proposal, draft, context)).toMatchObject({
    kind: 'committed',
    draft: { currentStepId: 'abilities' },
  })
})
