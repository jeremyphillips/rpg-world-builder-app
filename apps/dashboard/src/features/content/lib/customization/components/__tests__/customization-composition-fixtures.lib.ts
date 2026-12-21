import type { ContentUsageBlocker, OverlayChangeCounts } from '@rpg/contracts'

import type { CustomizationSection, DescribedCustomizationEntry } from '../../customization.types'

export const rangerChangeCounts: OverlayChangeCounts = {
  changedValueCount: 2,
  changedItemCount: 1,
  reorderedListCount: 1,
  addedItemCount: 1,
  removedItemCount: 1,
  totalCount: 6,
}

export const sampleResetBlockers: ContentUsageBlocker[] = [
  {
    kind: 'usage',
    usage: {
      kind: 'character',
      id: 'char-1',
      label: 'Aria Windrunner',
      characterType: 'pc',
      campaignId: 'camp-1',
    },
  },
  {
    kind: 'usage',
    usage: {
      kind: 'character',
      id: 'char-2',
      label: 'Bram Thistle',
      characterType: 'pc',
      campaignId: 'camp-1',
    },
  },
]

const hitDieEntry: DescribedCustomizationEntry = {
  title: 'Hit die',
  kind: 'changed',
  comparison: { seedText: 'd10', campaignText: 'd12' },
}

const primaryAbilitiesEntry: DescribedCustomizationEntry = {
  title: 'Primary abilities',
  kind: 'changed',
  comparison: { seedText: 'DEX, WIS', campaignText: 'DEX, CON' },
}

export const favoredEnemyEntry: DescribedCustomizationEntry = {
  title: 'Favored Enemy',
  caption: 'Level 1 feature',
  kind: 'changed',
  fieldComparisons: [
    {
      fieldLabel: 'Uses',
      nestingLevel: 1,
      comparison: { seedText: '2', campaignText: '3' },
    },
    {
      fieldLabel: 'Description',
      nestingLevel: 1,
      comparison: {
        seedText: 'You have advantage on Wisdom checks…',
        campaignText: 'You have advantage on Wisdom and Intel…',
      },
    },
  ],
}

export const wildernessTrainingEntry: DescribedCustomizationEntry = {
  title: 'Wilderness Training',
  caption: 'Level 2 feature',
  kind: 'added',
}

const tirelessEntry: DescribedCustomizationEntry = {
  title: 'Tireless',
  caption: 'Level 10 feature',
  kind: 'removed',
}

const featuresOrderEntry: DescribedCustomizationEntry = {
  title: 'Features',
  kind: 'changed',
  comparison: {
    seedText: '1. Favored Enemy\n2. Deft Explorer\n3. Fighting Style',
    campaignText: '1. Deft Explorer\n2. Favored Enemy\n3. Fighting Style',
  },
  orderedListComparison: {
    seedLines: ['Favored Enemy', 'Deft Explorer', 'Fighting Style'],
    campaignLines: ['Deft Explorer', 'Favored Enemy', 'Fighting Style'],
  },
}

export const rangerDrawerSections: CustomizationSection[] = [
  {
    sectionId: 'basics',
    title: 'Basics',
    count: 2,
    entries: [hitDieEntry, primaryAbilitiesEntry],
  },
  {
    sectionId: 'features',
    title: 'Features',
    count: 4,
    entries: [favoredEnemyEntry, wildernessTrainingEntry, tirelessEntry, featuresOrderEntry],
  },
]

export const nestedChangedItemEntry: DescribedCustomizationEntry = {
  title: "Hunter's Prey",
  caption: 'Level 3 feature',
  kind: 'changed',
  fieldComparisons: [
    { fieldLabel: 'Tables', nestingLevel: 1, comparison: { seedText: '', campaignText: '' } },
    {
      fieldLabel: 'Untitled table',
      nestingLevel: 2,
      comparison: { seedText: '2 cols', campaignText: '3 cols' },
    },
    { fieldLabel: 'Rows', nestingLevel: 2, comparison: { seedText: '', campaignText: '' } },
  ],
}

export const unionReplacementEntry: DescribedCustomizationEntry = {
  title: 'Multiattack',
  caption: 'Action',
  kind: 'changed',
  fieldComparisons: [
    {
      fieldLabel: 'Type',
      nestingLevel: 1,
      comparison: { seedText: 'Special', campaignText: 'Attack' },
    },
    {
      fieldLabel: 'Attack bonus',
      nestingLevel: 1,
      comparison: { seedText: 'Not set', campaignText: '+6' },
    },
  ],
}

export const emptyValueEntry: DescribedCustomizationEntry = {
  title: 'Spellcasting ability',
  kind: 'changed',
  comparison: { seedText: 'Not set', campaignText: 'Wisdom' },
}

export const referenceListEntry: DescribedCustomizationEntry = {
  title: 'Classes',
  kind: 'changed',
  comparison: {
    seedText: 'Druid, Ranger',
    campaignText: 'Druid, Ranger, Cleric',
  },
}

export const longListEntry: DescribedCustomizationEntry = {
  title: 'Languages',
  kind: 'changed',
  comparison: {
    seedText: 'Common, Elvish, Dwarvish, Giant, Gnomish, Goblin',
    campaignText: 'Common, Elvish, Dwarvish, Giant, Gnomish, Orc, Sylvan',
  },
}

export const richTextEntry: DescribedCustomizationEntry = {
  title: 'Description',
  kind: 'changed',
  comparison: {
    seedText: 'Rangers are warriors of the wilderness who…',
    campaignText: 'Rangers are wardens of the borderlands, sworn to protect…',
  },
}

export const tablessSection: CustomizationSection = {
  sectionId: 'flat',
  count: 1,
  entries: [emptyValueEntry],
}

export const nestedRowPresentation: DescribedCustomizationEntry[] = [
  {
    title: 'Untitled row',
    kind: 'added',
  },
  {
    title: 'Untitled row',
    kind: 'removed',
  },
]
