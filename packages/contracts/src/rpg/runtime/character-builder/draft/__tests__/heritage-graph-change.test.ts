import { describe, expect, it } from 'vitest'
import {
  builderTestContext,
  championSubclass,
  dwarfSpecies,
  fighterClass,
} from '../../__tests__/fixtures/test-fixtures'
import { resolveBuilderHeritageLabels } from '../../messages/character-builder-dependent-choice-messages'
import { resolveAvailableChoices } from '../../resolvers/registry/resolve-choices'
import {
  heritageChoiceKey,
  resolveSelectedHeritageOptionId,
} from '../../resolvers/species/resolve-species-heritage-choice-sets'
import { validateSpecies } from '../../validate/validate-step-fields'
import { applyBuilderGraphChange, confirmBuilderGraphProposal } from '../apply-builder-graph-change'
import { createEmptyCharacterBuilderDraft } from '../draft'
import { presentBuilderGraphChangeProposal } from '../present-builder-graph-change-proposal'

const elf = {
  ...dwarfSpecies,
  id: 'elf',
  name: 'Elf',
  heritage: {
    id: 'lineage',
    name: 'Elven Lineage',
    choose: 1,
    options: [
      {
        kind: 'custom' as const,
        id: 'high',
        name: 'High Elf',
        grantGroups: [
          {
            grants: [
              {
                id: 'tongue',
                kind: 'languageChoice' as const,
                choose: 1,
                from: ['elvish', 'dwarvish'],
              },
            ],
          },
        ],
      },
      { kind: 'custom' as const, id: 'wood', name: 'Wood Elf' },
      {
        kind: 'custom' as const,
        id: 'restricted',
        name: 'Secret Elf',
        campaignAccess: { available: false },
      },
    ],
  },
}
const context = {
  ...builderTestContext,
  catalog: { ...builderTestContext.catalog, species: [elf, dwarfSpecies] },
}
const base = { ...createEmptyCharacterBuilderDraft(), species: { speciesId: elf.id } }
const key = heritageChoiceKey(elf.id)
const selected = {
  ...base,
  species: { ...base.species, heritageId: 'high' },
  choiceSelections: { [key]: ['high'] },
}
const change = (heritageId?: string) => ({
  type: 'setHeritage' as const,
  choiceSetId: key,
  heritageId,
})

describe('optional heritage graph edits', () => {
  it.each([
    ['Elven Lineage', 'lineage'],
    ['Draconic Ancestry', 'ancestry'],
    ['Fiendish Legacy', 'legacy'],
    ['Raised by Wolves', 'Raised by Wolves'],
    ['  ', 'heritage'],
  ])('resolves %s for actions', (group, action) => {
    expect(resolveBuilderHeritageLabels(group).action).toBe(action)
  })
  it('selects, replaces and clears both projections without losing unrelated skills', () => {
    const skills = { 'class:srd-cc-5.2.1:fighter:class-skills': ['srd-cc-5.2.1:athletics'] }
    const draft = {
      ...base,
      class: { classId: fighterClass.id, level: 1 },
      choiceSelections: skills,
    }
    const pick = applyBuilderGraphChange(draft, context, change('high'))
    if (pick.status !== 'committed') throw Error(pick.status)
    expect(pick.draft.species.heritageId).toBe('high')
    expect(pick.draft.choiceSelections).toEqual({ ...skills, [key]: ['high'] })
    const same = applyBuilderGraphChange(pick.draft, context, change('high'))
    expect(same.status === 'committed' && same.draft).toBe(pick.draft)
    const replace = applyBuilderGraphChange(pick.draft, context, change('wood'))
    if (replace.status !== 'committed') throw Error(replace.status)
    expect(replace.draft.choiceSelections[key]).toEqual(['wood'])
    const clear = applyBuilderGraphChange(replace.draft, context, change())
    if (clear.status !== 'committed') throw Error(clear.status)
    expect(clear.draft.species).toEqual(base.species)
    expect(clear.draft.choiceSelections).toEqual(skills)
    const again = applyBuilderGraphChange(clear.draft, context, change())
    expect(again.status === 'committed' && again.draft).toBe(clear.draft)
  })
  it('rejects mismatched projections and hidden or unsupported targets before grants', () => {
    const invalid = [
      { ...selected, choiceSelections: {} },
      { ...selected, species: base.species },
      { ...selected, choiceSelections: { [key]: ['wood'] } },
      { ...selected, choiceSelections: { [key]: ['high', 'wood'] } },
      {
        ...selected,
        choiceSelections: { [key]: ['high'], [heritageChoiceKey('other')]: ['wood'] },
      },
      {
        ...selected,
        species: { ...base.species, heritageId: 'restricted' },
        choiceSelections: { [key]: ['restricted'] },
      },
    ]
    for (const draft of invalid) {
      expect(validateSpecies(draft, context)).toContainEqual(
        expect.objectContaining({ code: 'heritage_unavailable' }),
      )
      expect(resolveSelectedHeritageOptionId(draft, elf, context)).toBeUndefined()
      expect(
        resolveAvailableChoices(draft, context).some(
          (set) => set.provenance?.ownerKind === 'heritage',
        ),
      ).toBe(false)
    }
    for (const edit of [
      change(''),
      change('restricted'),
      change('foreign'),
      { ...change('high'), choiceSetId: heritageChoiceKey('other') },
    ]) {
      expect(applyBuilderGraphChange(base, context, edit)).toEqual({
        status: 'reconciliation_failed',
        draft: base,
      })
    }
    const multi = {
      ...context,
      catalog: {
        ...context.catalog,
        species: [{ ...elf, heritage: { ...elf.heritage, choose: 2 } }],
      },
    }
    expect(validateSpecies(base, multi)).toEqual([])
    expect(applyBuilderGraphChange(base, multi, change('high')).status).toBe(
      'reconciliation_failed',
    )
    const cleared = applyBuilderGraphChange(selected, multi, change())
    expect(cleared.status === 'committed' && cleared.draft.choiceSelections).toEqual({})
  })
  it('only warns for additional player choices and keeps pre-change names', () => {
    const language = resolveAvailableChoices(selected, context).find(
      (set) => set.provenance?.ownerKind === 'heritage',
    )!
    const draft = {
      ...selected,
      choiceSelections: { ...selected.choiceSelections, [language.id]: ['elvish'] },
    }
    for (const target of [undefined, 'wood']) {
      const edit = applyBuilderGraphChange(draft, context, change(target))
      if (edit.status !== 'proposal') throw Error(edit.status)
      const copy = presentBuilderGraphChangeProposal(edit.proposal)
      expect(copy.headline).toBe(target ? 'Change lineage to Wood Elf?' : 'Remove High Elf?')
      expect(copy.cancelLabel).toBe(target ? 'Keep High Elf' : 'Cancel')
      expect(copy.confirmLabel).toBe(target ? 'Change lineage' : 'Remove lineage')
      expect(copy.lossGroups.map((group) => group.categoryLabel)).toEqual(['Languages'])
      expect(copy.lossGroups[0]?.lines[0]).toContain('Elvish')
      expect(confirmBuilderGraphProposal(edit.proposal, { ...draft }, context).status).toBe(
        'discarded',
      )
      expect(confirmBuilderGraphProposal(edit.proposal, draft, context).status).toBe('committed')
    }
    const parent = applyBuilderGraphChange(selected, context, {
      type: 'setSpecies',
      speciesId: dwarfSpecies.id,
    })
    if (parent.status !== 'proposal') throw Error(parent.status)
    expect(presentBuilderGraphChangeProposal(parent.proposal).lossGroups).toEqual([
      { categoryLabel: 'Elven Lineage', lines: ['High Elf'] },
    ])
  })
  it('does not disclose a restricted option and can clear it after the set disappears', () => {
    const hidden = {
      ...elf,
      heritage: {
        ...elf.heritage,
        options: elf.heritage.options.filter((o) => o.id === 'restricted'),
      },
    }
    const restricted = {
      ...context,
      catalog: { ...context.catalog, species: [hidden, dwarfSpecies] },
    }
    const draft = {
      ...base,
      species: { speciesId: elf.id, heritageId: 'restricted' },
      choiceSelections: { [key]: ['restricted'] },
    }
    const cleared = applyBuilderGraphChange(draft, restricted, change())
    expect(cleared.status === 'committed' && cleared.draft.choiceSelections).toEqual({})
    const replaced = applyBuilderGraphChange(draft, restricted, {
      type: 'setSpecies',
      speciesId: dwarfSpecies.id,
    })
    if (replaced.status !== 'proposal') throw Error(replaced.status)
    const copy = presentBuilderGraphChangeProposal(replaced.proposal)
    expect(JSON.stringify(copy)).not.toContain('Secret Elf')
    expect(copy.lossGroups[0]?.lines).toEqual(['Unavailable content'])
  })

  it('rejects disabled subclass selection and counts explicit equipment reset before pruning', () => {
    const draft = { ...base, class: { classId: fighterClass.id, level: 3 } }
    expect(
      applyBuilderGraphChange(
        draft,
        {
          ...context,
          characterCreationRules: {
            ...context.characterCreationRules,
            subclasses: { enabled: false },
          },
        },
        { type: 'setSubclass', subclassId: championSubclass.id },
      ).status,
    ).toBe('reconciliation_failed')
    const reset = applyBuilderGraphChange(
      {
        ...draft,
        equipment: {
          mode: 'package',
          purchases: [],
          editedSincePackageSelection: false,
          classPackage: { state: 'declined' },
        },
      },
      context,
      { type: 'setClass', classId: undefined },
    )
    if (reset.status !== 'proposal') throw Error(reset.status)
    expect(presentBuilderGraphChangeProposal(reset.proposal).lossGroups[0]?.categoryLabel).toBe(
      'Equipment',
    )
  })
})
