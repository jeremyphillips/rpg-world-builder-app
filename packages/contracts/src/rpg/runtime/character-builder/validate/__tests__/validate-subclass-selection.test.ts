import { describe, expect, it } from 'vitest'

import { DEFAULT_CONTENT_CAMPAIGN_ACCESS } from '../../../../content/lib/campaign-access'
import { createEmptyCharacterBuilderDraft } from '../../draft/draft'
import {
  builderTestContext,
  championSubclass,
  fighterClass,
} from '../../__tests__/fixtures/test-fixtures'
import { clearSubclassIdWhenNotApplicable } from '../../progression/subclass-draft-policy'
import { resolveBuilderSubclassAvailability } from '../../resolvers/subclass/resolve-builder-subclass-availability'
import { validateSubclassSelection } from '../validate-subclass-selection'

describe('validateSubclassSelection', () => {
  it('accepts an empty optional selection', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 3 },
    }

    expect(validateSubclassSelection(draft, builderTestContext)).toEqual([])
  })

  it('accepts a valid selectable subclass at and above unlock', () => {
    const atUnlock = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 3, subclassId: championSubclass.id },
    }
    expect(validateSubclassSelection(atUnlock, builderTestContext)).toEqual([])

    const aboveUnlock = {
      ...atUnlock,
      class: { ...atUnlock.class, level: 5 },
    }
    expect(validateSubclassSelection(aboveUnlock, builderTestContext)).toEqual([])
  })

  it('rejects a subclass before the unlock level', () => {
    const premature = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 2, subclassId: championSubclass.id },
    }
    expect(
      validateSubclassSelection(premature, builderTestContext).map((issue) => issue.code),
    ).toEqual(['subclass_premature'])
  })

  it('rejects subclass identity at level zero', () => {
    const levelZero = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 0, subclassId: championSubclass.id },
    }
    expect(
      validateSubclassSelection(levelZero, builderTestContext).map((issue) => issue.code),
    ).toEqual(['subclass_premature'])
  })

  it('rejects catalog rows whose parent class differs from the draft class', () => {
    const wrongParentRow = {
      ...championSubclass,
      id: 'srd-cc-5.2.1:vanguard',
      slug: 'vanguard',
      name: 'Vanguard',
      classId: 'srd-cc-5.2.1:other-class',
    }
    const context = {
      ...builderTestContext,
      catalog: {
        ...builderTestContext.catalog,
        subclasses: [championSubclass, wrongParentRow],
      },
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: fighterClass.id,
        level: 3,
        subclassId: wrongParentRow.id,
      },
    }
    expect(validateSubclassSelection(draft, context).map((issue) => issue.code)).toEqual([
      'subclass_wrong_parent',
    ])
  })

  it('rejects forged or unknown subclass ids', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: fighterClass.id,
        level: 3,
        subclassId: 'campaign:homebrew:unknown-subclass',
      },
    }
    expect(validateSubclassSelection(draft, builderTestContext).map((issue) => issue.code)).toEqual(
      ['subclass_not_in_catalog'],
    )
  })

  it('applies campaign subclassing rule override to validation and builder eligibility', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 3, subclassId: championSubclass.id },
    }
    const disabled = {
      ...builderTestContext,
      characterCreationRules: {
        ...builderTestContext.characterCreationRules,
        subclasses: { enabled: false },
      },
    }

    expect(validateSubclassSelection(draft, disabled).map((issue) => issue.code)).toEqual([
      'subclass_choices_disabled',
    ])
    expect(resolveBuilderSubclassAvailability(draft, disabled)?.selectableOptions).toHaveLength(0)
    expect(resolveBuilderSubclassAvailability(draft, disabled)?.rulesEnabled).toBe(false)
  })

  it('rejects disabled campaign rules and unavailable rows', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 3, subclassId: championSubclass.id },
    }
    const disabled = {
      ...builderTestContext,
      characterCreationRules: {
        ...builderTestContext.characterCreationRules,
        subclasses: { enabled: false },
      },
    }
    expect(validateSubclassSelection(draft, disabled).map((issue) => issue.code)).toEqual([
      'subclass_choices_disabled',
    ])

    const hidden = {
      ...builderTestContext,
      catalog: {
        ...builderTestContext.catalog,
        subclasses: [
          {
            ...championSubclass,
            campaignAccess: {
              ...DEFAULT_CONTENT_CAMPAIGN_ACCESS,
              visibilityMode: 'dm_only' as const,
            },
          },
        ],
      },
    }
    expect(validateSubclassSelection(draft, hidden).map((issue) => issue.code)).toEqual([
      'subclass_unavailable',
    ])
  })

  it('clears subclass identity when level drops below unlock via graph policy helpers', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 2, subclassId: championSubclass.id },
    }

    const cleared = clearSubclassIdWhenNotApplicable(draft, builderTestContext)
    expect(cleared.class.subclassId).toBeUndefined()
  })
})
