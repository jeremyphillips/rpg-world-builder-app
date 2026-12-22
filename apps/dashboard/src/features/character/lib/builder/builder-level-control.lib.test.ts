import { describe, expect, it } from 'vitest'

import {
  confirmBuilderGraphProposal,
  createEmptyCharacterBuilderDraft,
  resolveCharacterLevelConstraints,
  sanitizeClassForLevel,
} from '@rpg/contracts'

import {
  createCampaignNpcBuilderContextFixture,
  createStandaloneBuilderContextFixture,
} from '../fixtures/character-builder-fixtures'
import {
  buildBuilderLevelSelectOptions,
  evaluateBuilderLevelChange,
} from './builder-level-control.lib'

describe('builder-level-control.lib', () => {
  const context = createStandaloneBuilderContextFixture()
  const constraints = resolveCharacterLevelConstraints({
    characterKind: context.characterKind,
    rulesScope: context.rulesScope,
    characterCreationRules: context.characterCreationRules,
  })

  it('builds level options within campaign maximum', () => {
    const options = buildBuilderLevelSelectOptions(constraints)
    expect(options).toHaveLength(20)
    expect(options[0]).toMatchObject({ value: '1', label: '1' })
    expect(options[19]).toMatchObject({ value: '20', label: '20' })
  })

  it('applies level changes without confirmation when selections remain valid', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    }

    const result = evaluateBuilderLevelChange(draft, 2, context)
    expect(result).toMatchObject({
      kind: 'apply',
      nextDraft: {
        class: { classId: 'srd-cc-5.2.1:fighter', level: 2 },
      },
    })
  })

  it('discards stale level confirmation when the draft reference changed', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
      choiceSelections: {
        'spellcasting:srd-cc-5.2.1:wizard:cantrips': ['srd-cc-5.2.1:fire-bolt'],
      },
    }

    const evaluation = evaluateBuilderLevelChange(draft, 2, context)
    expect(evaluation.kind).toBe('confirm')

    if (evaluation.kind !== 'confirm') {
      throw new Error('expected a level-change proposal')
    }

    const replacedDraft = { ...draft }
    expect(confirmBuilderGraphProposal(evaluation.proposal, replacedDraft, context)).toEqual({
      status: 'discarded',
    })
    expect(confirmBuilderGraphProposal(evaluation.proposal, draft, context).status).toBe(
      'committed',
    )
  })

  it('surfaces resolution failures instead of treating them as unchanged', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    }
    const unavailableContext = {
      ...context,
      catalog: { ...context.catalog, classes: undefined },
    } as unknown as typeof context

    expect(evaluateBuilderLevelChange(draft, 2, unavailableContext)).toEqual({
      kind: 'resolution_unavailable',
    })
  })

  it('strips class identity when changing to level 0', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    }

    const npcContext = createCampaignNpcBuilderContextFixture()

    const result = evaluateBuilderLevelChange(draft, 0, npcContext)
    expect(result).toMatchObject({
      kind: 'apply',
      nextDraft: {
        class: { level: 0, classId: undefined },
      },
    })
    expect(sanitizeClassForLevel(result.kind === 'apply' ? result.nextDraft : draft).class).toEqual(
      {
        level: 0,
        classId: undefined,
      },
    )
  })
})
