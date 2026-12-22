import { describe, expect, it } from 'vitest'

import { DEFAULT_CONTENT_CAMPAIGN_ACCESS } from '../../../../../content/lib/campaign-access'
import { createEmptyCharacterBuilderDraft } from '../../../draft/draft'
import {
  builderTestContext,
  championSubclass,
  fighterClass,
} from '../../../__tests__/fixtures/test-fixtures'
import { resolveBuilderSubclassAvailability } from '../resolve-builder-subclass-availability'

describe('resolveBuilderSubclassAvailability', () => {
  it('returns null without a committed class', () => {
    const draft = createEmptyCharacterBuilderDraft()
    expect(resolveBuilderSubclassAvailability(draft, builderTestContext)).toBeNull()
  })

  it('exposes discovery before unlock and selectable at unlock', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 2 },
    }

    const below = resolveBuilderSubclassAvailability(draft, builderTestContext)
    expect(below?.unlockLevel).toBe(3)
    expect(below?.discoveryOptions.map((row) => row.id)).toContain(championSubclass.id)
    expect(below?.selectableOptions).toHaveLength(0)

    const atUnlock = resolveBuilderSubclassAvailability(
      { ...draft, class: { ...draft.class, level: 3 } },
      builderTestContext,
    )
    expect(atUnlock?.selectableOptions.map((row) => row.id)).toEqual([championSubclass.id])
  })

  it('omits selectable rows when subclass choices are disabled', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 3 },
    }
    const context = {
      ...builderTestContext,
      characterCreationRules: {
        ...builderTestContext.characterCreationRules,
        subclasses: { enabled: false },
      },
    }

    const availability = resolveBuilderSubclassAvailability(draft, context)
    expect(availability?.rulesEnabled).toBe(false)
    expect(availability?.selectableOptions).toHaveLength(0)
  })

  it('does not treat wrong-parent catalog rows as selectable', () => {
    const otherParent = {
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
        subclasses: [championSubclass, otherParent],
      },
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 3 },
    }

    const availability = resolveBuilderSubclassAvailability(draft, context)
    expect(availability?.selectableOptions.map((row) => row.id)).toEqual([championSubclass.id])
  })

  it('excludes hidden campaign rows from discovery when not playable', () => {
    const hiddenChampion = {
      ...championSubclass,
      campaignAccess: {
        ...DEFAULT_CONTENT_CAMPAIGN_ACCESS,
        visibilityMode: 'dm_only' as const,
      },
    }
    const context = {
      ...builderTestContext,
      catalog: {
        ...builderTestContext.catalog,
        subclasses: [hiddenChampion],
      },
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 3 },
    }

    const availability = resolveBuilderSubclassAvailability(draft, context)
    expect(availability?.discoveryOptions).toHaveLength(0)
    expect(availability?.selectableOptions).toHaveLength(0)
  })

  it('marks subclass list lookup failure for the committed class parent', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterClass.id, level: 3 },
    }
    const context = {
      ...builderTestContext,
      catalog: {
        ...builderTestContext.catalog,
        subclasses: [],
        subclassListLoadFailedClassIds: [fighterClass.id],
      },
    }

    const availability = resolveBuilderSubclassAvailability(draft, context)
    expect(availability?.subclassListLookupFailed).toBe(true)
    expect(availability?.selectableOptions).toHaveLength(0)
  })
})
