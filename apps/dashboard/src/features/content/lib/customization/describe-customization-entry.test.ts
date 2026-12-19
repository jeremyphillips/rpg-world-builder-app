import { PREVIEW_RAIL_EMPTY_TEXT } from '@rpg/ui'
import { describe, expect, it } from 'vitest'

import { CUSTOMIZATION_FALLBACK_FIELD_LABEL } from './customization-field-index.lib'
import { describeCustomizationEntryWithFields } from './describe-customization-entry'
import {
  emptyValueEntry,
  longListEntry,
  nameChangeEntry,
  referenceListEntry,
  richTextEntry,
  tablessValueFields,
  unionRowEntry,
  unnamedRowEntry,
} from './__tests__/customization-fixtures.lib'

describe('describeCustomizationEntry', () => {
  it('labels value changes and renders empty values with preview rail copy', () => {
    const described = describeCustomizationEntryWithFields({
      fields: tablessValueFields,
      entry: emptyValueEntry,
    })

    expect(described.title).toBe('Spellcasting ability')
    expect(described.comparison?.seedText).toBe(PREVIEW_RAIL_EMPTY_TEXT)
    expect(described.comparison?.campaignText).toBe('Wisdom')
  })

  it('formats reference lists with resolved labels and without truncation', () => {
    const described = describeCustomizationEntryWithFields({
      fields: tablessValueFields,
      entry: referenceListEntry,
    })

    expect(described.comparison?.seedText).toBe('Druid, Ranger')
    expect(described.comparison?.campaignText).toBe('Druid, Ranger, Cleric')
    expect(described.comparison?.campaignText).not.toMatch(/\+/)
  })

  it('renders the full comma-separated language list', () => {
    const described = describeCustomizationEntryWithFields({
      fields: tablessValueFields,
      entry: longListEntry,
    })

    expect(described.comparison?.seedText).toContain('Gnomish, Goblin')
    expect(described.comparison?.campaignText).toContain('Orc, Sylvan')
  })

  it('clamps rich text excerpts to four lines', () => {
    const described = describeCustomizationEntryWithFields({
      fields: tablessValueFields,
      entry: richTextEntry,
    })

    expect(described.comparison?.seedText.split('\n')).toHaveLength(4)
    expect(described.comparison?.seedText.endsWith('…')).toBe(true)
    expect(described.comparison?.campaignText).toBe('Campaign body')
  })

  it('names unnamed rows with singularized collection labels', () => {
    const described = describeCustomizationEntryWithFields({
      fields: tablessValueFields,
      entry: unnamedRowEntry,
    })

    expect(described.title).toBe('Untitled Feature')
    expect(described.kind).toBe('added')
  })

  it('orders union replacement field comparisons with the discriminator first', () => {
    const described = describeCustomizationEntryWithFields({
      fields: tablessValueFields,
      entry: unionRowEntry,
    })

    expect(described.fieldComparisons?.map((row) => row.fieldLabel)).toEqual([
      'Type',
      'Attack bonus',
    ])
    expect(described.fieldComparisons?.[0]?.comparison.seedText).toBe('Special')
    expect(described.fieldComparisons?.[0]?.comparison.campaignText).toBe('Attack')
    expect(described.fieldComparisons?.[1]?.comparison.seedText).toBe(PREVIEW_RAIL_EMPTY_TEXT)
    expect(described.fieldComparisons?.[1]?.comparison.campaignText).toBe('+6')
  })

  it('never surfaces raw entry paths in titles', () => {
    const described = describeCustomizationEntryWithFields({
      fields: tablessValueFields,
      entry: nameChangeEntry,
    })

    expect(described.title).toBe('Name')
    expect(described.title).not.toBe(nameChangeEntry.path)
  })

  it('uses safe titles for value changes when the path is not indexed', () => {
    const unknownPath = 'spellcasting.slots.level1'
    const described = describeCustomizationEntryWithFields({
      fields: [],
      entry: {
        key: unknownPath,
        unit: 'value',
        kind: 'changed',
        path: unknownPath,
        seedValue: 'a',
        campaignValue: 'b',
      },
    })

    expect(described.title).toBe(CUSTOMIZATION_FALLBACK_FIELD_LABEL)
    expect(described.title).not.toContain('.')
    expect(described.title).not.toBe(unknownPath)
  })

  it('never surfaces raw relative paths in row field labels', () => {
    const relativePath = 'customMechanic'
    const described = describeCustomizationEntryWithFields({
      fields: [
        {
          kind: 'array',
          name: 'features',
          heading: { label: 'Features' },
          fields: [{ type: 'text', name: 'name', label: 'Name' }],
        },
      ],
      entry: {
        key: 'features#row',
        unit: 'row',
        kind: 'changed',
        path: 'features',
        rowId: 'row',
        idKey: 'id',
        fieldChanges: [
          {
            path: relativePath,
            kind: 'changed',
            seedValue: 'seed',
            campaignValue: 'campaign',
          },
        ],
      },
    })

    const labels = described.fieldComparisons?.map((row) => row.fieldLabel) ?? []
    expect(labels).toEqual([CUSTOMIZATION_FALLBACK_FIELD_LABEL])
    expect(labels.join(' ')).not.toContain(relativePath)
  })
})
