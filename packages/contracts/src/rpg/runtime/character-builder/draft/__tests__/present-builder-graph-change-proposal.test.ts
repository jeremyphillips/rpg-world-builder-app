import { describe, expect, it } from 'vitest'

import {
  builderTestContext,
  championSubclass,
  fighterClass,
} from '../../__tests__/fixtures/test-fixtures'
import { resolveCharacterBuild } from '../../resolution/resolve-character-build'
import { applyBuilderGraphChange } from '../apply-builder-graph-change'
import { createEmptyCharacterBuilderDraft } from '../draft'
import { presentBuilderGraphChangeProposal } from '../present-builder-graph-change-proposal'

describe('presentBuilderGraphChangeProposal', () => {
  it('uses class-change headline and human-readable skill loss for fighter to wizard', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 1 },
      choiceSelections: {
        'class:srd-cc-5.2.1:fighter:class-skills': ['athletics'],
      },
    }

    const wizardClass = {
      ...fighterClass,
      id: 'srd-cc-5.2.1:wizard',
      slug: 'wizard',
      name: 'Wizard',
    }
    const context = {
      ...builderTestContext,
      catalog: {
        ...builderTestContext.catalog,
        classes: [...builderTestContext.catalog.classes, wizardClass],
      },
    }

    const result = applyBuilderGraphChange(draft, context, {
      type: 'setClass',
      classId: wizardClass.id,
    })
    expect(result.status).toBe('proposal')
    if (result.status !== 'proposal') return

    const presentation = presentBuilderGraphChangeProposal(result.proposal)
    expect(presentation.headline).toBe('Change class to Wizard?')
    expect(presentation.cancelLabel).toBe('Keep Fighter')
    expect(presentation.confirmLabel).toBe('Change class')
    expect(presentation.lossGroups.some((group) => group.categoryLabel === 'Skills')).toBe(true)
    const skillLines =
      presentation.lossGroups.find((group) => group.categoryLabel === 'Skills')?.lines ?? []
    expect(skillLines.some((line) => line.includes('Athletics'))).toBe(true)
    expect(skillLines.some((line) => line.includes('class:srd'))).toBe(false)
  })

  it('presents champion structural loss alongside skill removals when replacing class', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: fighterClass.id,
        subclassId: championSubclass.id,
        level: 3,
      },
      choiceSelections: {
        'class:srd-cc-5.2.1:fighter:class-skills': ['athletics'],
      },
    }

    const wizardClass = {
      ...fighterClass,
      id: 'srd-cc-5.2.1:wizard',
      slug: 'wizard',
      name: 'Wizard',
    }
    const context = {
      ...builderTestContext,
      catalog: {
        ...builderTestContext.catalog,
        classes: [...builderTestContext.catalog.classes, wizardClass],
      },
    }

    const result = applyBuilderGraphChange(draft, context, {
      type: 'setClass',
      classId: wizardClass.id,
    })
    expect(result.status).toBe('proposal')
    if (result.status !== 'proposal') return

    const presentation = presentBuilderGraphChangeProposal(result.proposal)
    expect(presentation.headline).toBe('Change class to Wizard?')
    expect(presentation.cancelLabel).toBe('Keep Fighter')
    expect(presentation.lossGroups[0]).toEqual({
      categoryLabel: 'Subclass',
      lines: ['Champion'],
    })
    const skillLines =
      presentation.lossGroups.find((group) => group.categoryLabel === 'Skills')?.lines ?? []
    expect(skillLines.some((line) => line.includes('Athletics'))).toBe(true)
    expect(JSON.stringify(presentation)).not.toMatch(/srd-cc/)
  })

  it('clears Champion immediately unless a dependent style was chosen', () => {
    const feature = championSubclass.features[0]
    const grant = feature.grantGroups[0].grants[0]
    const champion = {
      ...championSubclass,
      features: [
        { ...feature, grantGroups: [{ grants: [{ ...grant, recommendedFeatIds: ['defense'] }] }] },
      ],
    }
    const defense = {
      id: 'srd-cc-5.2.1:defense',
      slug: 'defense',
      name: 'Defense',
      category: 'fighting-style',
      repeatable: { allowed: false },
      description: 'Armor training.',
      rulesetId: champion.rulesetId,
      catalogLayer: champion.catalogLayer,
      status: champion.status,
      campaignId: champion.campaignId,
      createdAt: champion.createdAt,
      updatedAt: champion.updatedAt,
    } as const
    const context = {
      ...builderTestContext,
      catalog: { ...builderTestContext.catalog, subclasses: [champion], feats: [defense] },
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, subclassId: championSubclass.id, level: 7 },
    }
    const clear = { type: 'setSubclass', subclassId: undefined } as const
    expect(applyBuilderGraphChange(draft, context, clear)).toMatchObject({
      status: 'committed',
      draft: { class: { subclassId: undefined } },
    })
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.choices.status !== 'ready') throw Error('Expected choices')
    const style = resolution.choices.choiceSets.find(
      (set) => set.provenance?.ownerKind === 'subclass',
    )!
    expect(style.options).toContainEqual({ id: 'srd-cc-5.2.1:defense', label: 'Defense' })
    const result = applyBuilderGraphChange(
      { ...draft, choiceSelections: { [style.id]: ['srd-cc-5.2.1:defense'] } },
      context,
      clear,
    )
    expect(result.status).toBe('proposal')
    if (result.status !== 'proposal') return
    expect(result.proposal.structuralLosses).toEqual([])
    expect(presentBuilderGraphChangeProposal(result.proposal)).toMatchObject({
      headline: 'Remove Champion?',
      description: 'Removing Champion will also remove these selections.',
      confirmLabel: 'Remove subclass',
      cancelLabel: 'Cancel',
      lossGroups: [{ categoryLabel: 'Feats', lines: [expect.stringContaining('Defense')] }],
    })
  })

  it('presents change-subclass action labels when replacing subclass', () => {
    const battleMasterSubclass = {
      ...championSubclass,
      id: 'srd-cc-5.2.1:battle-master',
      slug: 'battle-master',
      name: 'Battle Master',
    }
    const baseDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: fighterClass.id,
        subclassId: championSubclass.id,
        level: 3,
      },
    }
    const nextDraft = {
      ...baseDraft,
      class: {
        ...baseDraft.class,
        subclassId: battleMasterSubclass.id,
      },
    }
    const context = {
      ...builderTestContext,
      catalog: {
        ...builderTestContext.catalog,
        subclasses: [...(builderTestContext.catalog.subclasses ?? []), battleMasterSubclass],
      },
    }

    const presentation = presentBuilderGraphChangeProposal({
      baseDraft,
      nextDraft,
      context,
      change: { type: 'setSubclass', subclassId: battleMasterSubclass.id },
      removed: [],
      structuralLosses: [],
      presentation: {
        committedClassName: 'Fighter',
        proposedClassName: 'Fighter',
        committedLevel: 3,
        proposedLevel: 3,
        committedSubclassName: 'Champion',
        proposedSubclassName: 'Battle Master',
      },
      resolution: resolveCharacterBuild(nextDraft, context),
    })

    expect(presentation.headline).toBe('Change subclass to Battle Master?')
    expect(presentation.confirmLabel).toBe('Change subclass')
    expect(presentation.cancelLabel).toBe('Keep Champion')
    expect(presentation.lossGroups).toEqual([])
  })

  it('uses unavailable content label when catalog lookup fails for structural subclass', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: fighterClass.id,
        subclassId: championSubclass.id,
        level: 3,
      },
    }
    const context = {
      ...builderTestContext,
      catalog: {
        ...builderTestContext.catalog,
        subclasses: [],
      },
    }

    const result = applyBuilderGraphChange(draft, context, {
      type: 'setLevel',
      level: 2,
    })
    expect(result.status).toBe('proposal')
    if (result.status !== 'proposal') return

    const presentation = presentBuilderGraphChangeProposal(result.proposal)
    expect(presentation.lossGroups[0]?.lines).toEqual(['Unavailable content'])
    expect(JSON.stringify(presentation)).not.toContain(championSubclass.id)
  })

  it('includes structural subclass line when choice-set removals are empty', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: fighterClass.id,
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

    const presentation = presentBuilderGraphChangeProposal(result.proposal)
    expect(presentation.headline).toBe('Change level from 3 to 2?')
    expect(presentation.lossGroups[0]).toEqual({
      categoryLabel: 'Subclass',
      lines: ['Champion'],
    })
  })

  it('uses feat names in replace feat headline', () => {
    const baseDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 1 },
      species: { speciesId: 'srd-cc-5.2.1:human' },
    }
    const humanFeatId = 'srd-cc-5.2.1:alert'
    const skilledFeatId = 'srd-cc-5.2.1:skilled'
    const occurrenceKey = 'species:srd-cc-5.2.1:human:trait:versatile:grant:feat-choice:0'
    const draftWithFeat = {
      ...baseDraft,
      choiceSelections: {
        'species:srd-cc-5.2.1:human:trait:versatile:grant:feat-choice': [humanFeatId],
      },
      featConfigurations: {
        [occurrenceKey]: { kind: 'simple' as const },
      },
    }

    const result = applyBuilderGraphChange(draftWithFeat, builderTestContext, {
      type: 'setFeatSelection',
      occurrenceKey,
      featId: skilledFeatId,
    })

    if (result.status === 'committed') {
      const presentation = presentBuilderGraphChangeProposal({
        baseDraft: draftWithFeat,
        nextDraft: result.draft,
        context: builderTestContext,
        change: {
          type: 'setFeatSelection',
          occurrenceKey,
          featId: skilledFeatId,
        },
        removed: [],
        structuralLosses: [],
        presentation: {
          committedFeatName: 'Alert',
          proposedFeatName: 'Skilled',
        },
        resolution: result.resolution,
      })
      expect(presentation.headline).toContain('Alert')
      expect(presentation.headline).toContain('Skilled')
      return
    }

    if (result.status !== 'proposal') return
    const presentation = presentBuilderGraphChangeProposal(result.proposal)
    expect(presentation.headline).not.toContain('Unavailable content')
  })

  it('commits immediately when a graph edit has no consequential loss', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 1 },
    }
    const result = applyBuilderGraphChange(draft, builderTestContext, {
      type: 'setLevel',
      level: 2,
    })
    expect(result.status).toBe('committed')
    expect(
      resolveCharacterBuild(
        result.status === 'committed' ? result.draft : draft,
        builderTestContext,
      ),
    ).toEqual(result.status === 'committed' ? result.resolution : undefined)
  })
})
