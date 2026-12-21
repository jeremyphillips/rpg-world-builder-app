import type { OverlayChangeSet } from '@rpg/contracts'
import type { FormItem, TabbedFormTab } from '@rpg/ui/form'
import { describe, expect, it, vi } from 'vitest'

import type { AnyContentFormDef } from '../forms/registry/content-form-registry'
import { CUSTOMIZATION_UNOWNED_SECTION_ID } from './customization.types'
import {
  resolveCustomizationOwningSectionId,
  resolveCustomizationSections,
} from './resolve-customization-sections'

const basicsTab: TabbedFormTab = {
  id: 'basics',
  label: 'Basics',
  fields: [{ type: 'text', name: 'hitDie', label: 'Hit die' }],
}

const featuresTab: TabbedFormTab = {
  id: 'features',
  label: 'Features',
  fields: [
    {
      kind: 'array',
      name: 'features',
      heading: { label: 'Features' },
      fields: [{ type: 'text', name: 'name', label: 'Name' }],
    },
  ],
}

function miniDef(
  overrides: Partial<AnyContentFormDef> = {},
): Pick<
  AnyContentFormDef,
  'buildFields' | 'buildTabs' | 'nameField' | 'customization' | 'routeKey'
> {
  const nameField: FormItem = { type: 'text', name: 'name', label: 'Name' }
  return {
    routeKey: 'classes',
    buildFields: () => [],
    buildTabs: () => [basicsTab, featuresTab],
    nameField: () => nameField,
    customization: {
      pathOwners: { name: 'basics', media: 'basics' },
    },
    ...overrides,
  }
}

const changeSet: OverlayChangeSet = {
  entries: [
    {
      key: 'hitDie',
      unit: 'value',
      kind: 'changed',
      path: 'hitDie',
      seedValue: 'd10',
      campaignValue: 'd12',
    },
    {
      key: 'features#row-1',
      unit: 'row',
      kind: 'changed',
      path: 'features',
      rowId: 'row-1',
      idKey: 'id',
      fieldChanges: [{ path: 'name', kind: 'changed', seedValue: 'A', campaignValue: 'B' }],
    },
    {
      key: 'orphan',
      unit: 'value',
      kind: 'changed',
      path: 'orphanField',
      seedValue: 'a',
      campaignValue: 'b',
    },
  ],
  diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
}

describe('resolveCustomizationOwningSectionId', () => {
  it('uses the longest matching tab prefix', () => {
    const nestedTabs: TabbedFormTab[] = [
      {
        id: 'actions',
        label: 'Actions',
        fields: [
          {
            kind: 'array',
            name: 'actions',
            heading: { label: 'Actions' },
            fields: [
              {
                kind: 'array',
                name: 'spells',
                heading: { label: 'Spells' },
                fields: [{ type: 'text', name: 'name', label: 'Name' }],
              },
            ],
          },
        ],
      },
    ]

    expect(
      resolveCustomizationOwningSectionId('actions.spellcasting.spells', nestedTabs, undefined),
    ).toBe('actions')
  })

  it('honors explicit pathOwners for hoisted header fields', () => {
    expect(
      resolveCustomizationOwningSectionId('name', [basicsTab, featuresTab], { name: 'basics' }),
    ).toBe('basics')
  })
})

describe('resolveCustomizationSections', () => {
  it('groups owned entries by tab and routes unowned paths to a trailing unheaded bucket', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const sections = resolveCustomizationSections(miniDef(), {}, changeSet)

    expect(sections.map((section) => section.sectionId)).toEqual([
      'basics',
      'features',
      CUSTOMIZATION_UNOWNED_SECTION_ID,
    ])
    expect(sections[0]?.count).toBe(1)
    expect(sections[1]?.count).toBe(1)
    expect(sections[2]?.title).toBeUndefined()
    expect(sections[2]?.count).toBe(1)
    expect(errorSpy).toHaveBeenCalled()
    errorSpy.mockRestore()
  })

  it('does not attribute unowned entries to any tab label', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const onlyUnowned: OverlayChangeSet = {
      entries: [changeSet.entries[2]!],
      diagnostics: changeSet.diagnostics,
    }
    const sections = resolveCustomizationSections(miniDef(), {}, onlyUnowned)
    expect(sections).toHaveLength(1)
    expect(sections[0]?.sectionId).toBe(CUSTOMIZATION_UNOWNED_SECTION_ID)
    expect(sections[0]?.title).toBeUndefined()
  })

  it('returns a single flat section for tabless defs', () => {
    const tabless = miniDef({ buildTabs: undefined, buildFields: () => basicsTab.fields })
    const sections = resolveCustomizationSections(
      tabless,
      {},
      {
        entries: [changeSet.entries[0]!],
        diagnostics: changeSet.diagnostics,
      },
    )
    expect(sections).toHaveLength(1)
    expect(sections[0]?.sectionId).toBe('entries')
    expect(sections[0]?.title).toBeUndefined()
  })
})
