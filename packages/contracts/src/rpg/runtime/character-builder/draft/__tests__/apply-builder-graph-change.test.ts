import { describe, expect, it } from 'vitest'

import { builderTestContext } from '../../__tests__/fixtures/test-fixtures'
import { resolveCharacterBuild } from '../../resolution/resolve-character-build'
import {
  applyBuilderGraphChange,
  confirmBuilderGraphProposal,
  type BuilderGraphProposal,
} from '../apply-builder-graph-change'
import { createEmptyCharacterBuilderDraft } from '../draft'

describe('applyBuilderGraphChange', () => {
  it('does not prune when the catalog is unavailable', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
      choiceSelections: {
        'spellcasting:srd-cc-5.2.1:wizard:cantrips': ['srd-cc-5.2.1:fire-bolt'],
      },
    }
    const context = {
      ...builderTestContext,
      catalog: { ...builderTestContext.catalog, classes: undefined },
    } as unknown as typeof builderTestContext

    const result = applyBuilderGraphChange(draft, context, {
      type: 'setClass',
      classId: 'srd-cc-5.2.1:wizard',
    })

    expect(result).toEqual({ status: 'resolution_unavailable', draft })
    expect(result.status === 'resolution_unavailable' && result.draft).toBe(draft)
  })

  it('clears species-scoped choices when species changes via reconciliation', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: {
        speciesId: 'srd-cc-5.2.1:elf',
        heritageId: 'drow',
      },
      choiceSelections: {
        'species:srd-cc-5.2.1:elf:heritage': ['drow'],
        'class:srd-cc-5.2.1:fighter:skills': ['athletics'],
      },
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    }

    const result = applyBuilderGraphChange(draft, builderTestContext, {
      type: 'setSpecies',
      speciesId: 'srd-cc-5.2.1:dwarf',
    })

    expect(result.status).toBe('proposal')
    if (result.status !== 'proposal') return

    expect(result.proposal.nextDraft.species).toEqual({
      speciesId: 'srd-cc-5.2.1:dwarf',
      heritageId: undefined,
    })
    expect(
      result.proposal.nextDraft.choiceSelections['species:srd-cc-5.2.1:elf:heritage'],
    ).toBeUndefined()
    expect(result.proposal.removed.some((entry) => entry.choiceSetId.startsWith('species:'))).toBe(
      false,
    )
    expect(result.proposal.structuralLosses).toContainEqual({
      kind: 'heritage',
      label: 'Unavailable content',
      group: 'Heritage',
    })
    expect(result.proposal.resolution).toEqual(
      resolveCharacterBuild(result.proposal.nextDraft, builderTestContext),
    )
  })

  it('surfaces structural subclass loss when lowering level below unlock', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: 'srd-cc-5.2.1:fighter',
        subclassId: 'srd-cc-5.2.1:champion',
        level: 3,
      },
    }

    const result = applyBuilderGraphChange(draft, builderTestContext, {
      type: 'setLevel',
      level: 2,
    })

    expect(result.status).toBe('proposal')
    if (result.status !== 'proposal') return
    expect(result.proposal.removed).toEqual([])
    expect(result.proposal.structuralLosses).toEqual([
      {
        kind: 'subclass',
        subclassId: 'srd-cc-5.2.1:champion',
        label: 'Champion',
      },
    ])
  })

  it('clears subclass identity when level drops below unlock', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: 'srd-cc-5.2.1:fighter',
        subclassId: 'srd-cc-5.2.1:champion',
        level: 3,
      },
    }

    const result = applyBuilderGraphChange(draft, builderTestContext, {
      type: 'setLevel',
      level: 2,
    })

    const nextDraft =
      result.status === 'committed'
        ? result.draft
        : result.status === 'proposal'
          ? result.proposal.nextDraft
          : draft

    expect(nextDraft.class.level).toBe(2)
    expect(nextDraft.class.subclassId).toBeUndefined()
  })

  it('clears subclass identity when the parent class changes', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: 'srd-cc-5.2.1:fighter',
        subclassId: 'srd-cc-5.2.1:champion',
        level: 3,
      },
    }

    const result = applyBuilderGraphChange(draft, builderTestContext, {
      type: 'setClass',
      classId: 'srd-cc-5.2.1:wizard',
    })

    const nextDraft =
      result.status === 'committed'
        ? result.draft
        : result.status === 'proposal'
          ? result.proposal.nextDraft
          : draft

    expect(nextDraft.class.classId).toBe('srd-cc-5.2.1:wizard')
    expect(nextDraft.class.subclassId).toBeUndefined()
  })

  it('settles class-driven dependent removals to one draft matching fresh resolve', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
      choiceSelections: {
        'spellcasting:srd-cc-5.2.1:wizard:cantrips': ['srd-cc-5.2.1:fire-bolt'],
        'class:srd-cc-5.2.1:fighter:skills': ['athletics', 'acrobatics'],
      },
    }

    const result = applyBuilderGraphChange(draft, builderTestContext, {
      type: 'setClass',
      classId: 'srd-cc-5.2.1:wizard',
    })

    expect(result.status === 'committed' || result.status === 'proposal').toBe(true)
    const nextDraft =
      result.status === 'committed'
        ? result.draft
        : result.status === 'proposal'
          ? result.proposal.nextDraft
          : draft

    expect(nextDraft.choiceSelections['spellcasting:srd-cc-5.2.1:wizard:cantrips']).toBeUndefined()
    expect(resolveCharacterBuild(nextDraft, builderTestContext)).toEqual(
      result.status === 'committed'
        ? result.resolution
        : result.status === 'proposal'
          ? result.proposal.resolution
          : resolveCharacterBuild(nextDraft, builderTestContext),
    )
  })
})

describe('confirmBuilderGraphProposal', () => {
  it('discards when the store draft reference changed after the proposal was built', () => {
    const baseDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    }
    const nextDraft = {
      ...baseDraft,
      class: { classId: 'srd-cc-5.2.1:wizard', level: 1 },
    }
    const resolution = resolveCharacterBuild(nextDraft, builderTestContext)
    const proposal: BuilderGraphProposal = {
      baseDraft,
      context: builderTestContext,
      nextDraft,
      change: { type: 'setClass', classId: 'srd-cc-5.2.1:wizard' },
      removed: [],
      structuralLosses: [],
      presentation: {
        committedClassName: 'Fighter',
        proposedClassName: 'Wizard',
        committedLevel: 1,
        proposedLevel: 1,
      },
      resolution,
    }

    const replacedDraft = { ...baseDraft }

    expect(confirmBuilderGraphProposal(proposal, replacedDraft, builderTestContext)).toEqual({
      status: 'discarded',
    })
    expect(confirmBuilderGraphProposal(proposal, baseDraft, builderTestContext)).toEqual({
      status: 'committed',
      draft: nextDraft,
      resolution,
    })
  })
})
