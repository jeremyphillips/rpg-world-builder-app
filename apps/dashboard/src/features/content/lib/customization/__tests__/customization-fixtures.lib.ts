import type { FormItem } from '@rpg/ui/form'
import type { OverlayChangeEntry } from '@rpg/contracts'

export const tablessValueFields: FormItem[] = [
  { type: 'text', name: 'name', label: 'Name' },
  {
    type: 'select',
    name: 'spellcastingAbility',
    label: 'Spellcasting ability',
    options: [
      { value: 'wis', label: 'Wisdom' },
      { value: 'int', label: 'Intelligence' },
    ],
  },
  {
    type: 'chips',
    name: 'classes',
    label: 'Classes',
    options: [],
    resolveOptionLabel: (value) => {
      const labels: Record<string, string> = {
        druid: 'Druid',
        ranger: 'Ranger',
        cleric: 'Cleric',
      }
      return labels[value] ?? `Unknown (${value})`
    },
  },
  {
    type: 'chips',
    name: 'languages',
    label: 'Languages',
    options: [],
    resolveOptionLabel: (value) => value,
  },
  { type: 'richText', name: 'description', label: 'Description' },
  {
    kind: 'array',
    name: 'features',
    heading: { label: 'Features' },
    fields: [
      { type: 'text', name: 'name', label: 'Name' },
      { type: 'number', name: 'level', label: 'Level' },
      {
        type: 'select',
        name: 'type',
        label: 'Type',
        options: [
          { value: 'special', label: 'Special' },
          { value: 'attack', label: 'Attack' },
        ],
      },
      { type: 'text', name: 'attackBonus', label: 'Attack bonus' },
    ],
    variant: { discriminatorKey: 'type' },
  },
]

export const nameChangeEntry: OverlayChangeEntry = {
  key: 'name',
  unit: 'value',
  kind: 'changed',
  path: 'name',
  seedValue: 'Ranger',
  campaignValue: 'Warden',
}

export const emptyValueEntry: OverlayChangeEntry = {
  key: 'spellcastingAbility',
  unit: 'value',
  kind: 'changed',
  path: 'spellcastingAbility',
  seedValue: null,
  campaignValue: 'wis',
}

export const referenceListEntry: OverlayChangeEntry = {
  key: 'classes',
  unit: 'value',
  kind: 'changed',
  path: 'classes',
  seedValue: ['druid', 'ranger'],
  campaignValue: ['druid', 'ranger', 'cleric'],
}

export const longListEntry: OverlayChangeEntry = {
  key: 'languages',
  unit: 'value',
  kind: 'changed',
  path: 'languages',
  seedValue: ['Common', 'Elvish', 'Dwarvish', 'Giant', 'Gnomish', 'Goblin'],
  campaignValue: ['Common', 'Elvish', 'Dwarvish', 'Giant', 'Gnomish', 'Orc', 'Sylvan'],
}

export const richTextEntry: OverlayChangeEntry = {
  key: 'description',
  unit: 'value',
  kind: 'changed',
  path: 'description',
  seedValue: '<p>Line one</p><p>Line two</p><p>Line three</p><p>Line four</p><p>Line five</p>',
  campaignValue: '<p>Campaign body</p>',
}

export const unnamedRowEntry: OverlayChangeEntry = {
  key: 'features#added-row',
  unit: 'row',
  kind: 'added',
  path: 'features',
  rowId: 'new-feature',
  idKey: 'id',
}

export const unionRowEntry: OverlayChangeEntry = {
  key: 'features#multiattack',
  unit: 'row',
  kind: 'changed',
  path: 'features',
  rowId: 'multiattack',
  idKey: 'id',
  fieldChanges: [
    { path: 'type', kind: 'changed', seedValue: 'special', campaignValue: 'attack' },
    { path: 'attackBonus', kind: 'changed', seedValue: null, campaignValue: '+6' },
  ],
}
