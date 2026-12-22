import { describe, expect, it } from 'vitest'

import {
  buildCreatureTypeMonsterRecommendationsGroup,
  buildCreatureTypeMonsterRecommendationFields,
} from './creature-type-vocabulary-entry-sheet-fields.lib'
import { buildVocabularyEntrySheetFieldItems } from './vocabulary-entry-sheet-fields.lib'

const MONSTER_RECOMMENDATIONS_LEGEND_HINT =
  'Each field recommends choices for that part of a monster when you create or edit a monster of this type. Nothing is added automatically.'

const baseCreatureTypeCtx = {
  languageOptions: [],
  sizeOptions: [],
  senseOptions: [],
  skillOptions: [],
  senseLoading: false,
  senseError: false,
  skillLoading: false,
  skillError: false,
  sizeLoading: false,
  sizeError: false,
  breathWeaponEligible: true,
  isSystemEntry: true,
  seedDefaultsAvailable: true,
  seedDefaultsLoading: false,
  seedDefaultsError: false,
  commandsRef: { current: undefined },
  commandsGeneration: 0,
  seedSnapshot: {
    languageAffinities: ['draconic'],
    monsterRecommendations: {
      alignments: [],
      sizeIds: ['large'],
      senseIds: ['darkvision', 'blindsight'],
      skillRefs: ['perception', 'stealth'],
      breathWeaponRecommended: true,
    },
  },
} as const

describe('buildVocabularyEntrySheetFieldItems layout', () => {
  it('places identity and availability above monster recommendations on creature-type sheets', () => {
    const fields = buildVocabularyEntrySheetFieldItems({
      setId: 'creature-types',
      campaignId: 'camp_1',
      groupId: 'availability',
      isEdit: true,
      isPending: false,
      usageResolution: false,
      references: [],
      creatureType: {
        ...baseCreatureTypeCtx,
        currentValues: {
          languageAffinities: [],
          monsterRecommendations: {
            alignments: [],
            sizeIds: [],
            senseIds: [],
            skillRefs: [],
            breathWeaponRecommended: false,
          },
        },
      },
    })

    expect(fields).toHaveLength(2)
    expect(fields[0]).toMatchObject({ kind: 'group', fieldChrome: { variant: 'container' } })
    expect(fields[1]).toMatchObject({
      kind: 'slot',
      name: 'creatureTypeMonsterRecommendations',
    })

    const identityGroup = fields[0] as Extract<(typeof fields)[number], { kind: 'group' }>
    expect(identityGroup.fields[0]).toMatchObject({ name: 'label' })
    expect(identityGroup.fields[1]).toMatchObject({ name: 'description' })
    expect(identityGroup.fields[2]?.kind).toBe('group')
    expect(JSON.stringify(fields)).not.toContain('Remove all choices')
    expect(JSON.stringify(fields)).not.toContain('Each monster has one alignment.')
  })

  it('keeps separate name and description containers on non-creature vocabulary sheets', () => {
    const fields = buildVocabularyEntrySheetFieldItems({
      setId: 'damage-types',
      campaignId: 'camp_1',
      groupId: 'availability',
      isEdit: false,
      isPending: false,
      usageResolution: false,
      references: [],
    })

    expect(fields[0]).toMatchObject({ type: 'text', name: 'label' })
    expect(fields[1]).toMatchObject({ type: 'textarea', name: 'description' })
    expect(
      fields.some(
        (field) =>
          'fieldChrome' in field &&
          field.fieldChrome?.variant === 'container' &&
          field.kind === 'group',
      ),
    ).toBe(false)
  })
})

describe('creature-type monster recommendations group copy', () => {
  it('uses the plan legend hint on the recommendations group', () => {
    const group = buildCreatureTypeMonsterRecommendationsGroup({
      ...baseCreatureTypeCtx,
      currentValues: {
        languageAffinities: [],
        monsterRecommendations: {
          alignments: [],
          sizeIds: [],
          senseIds: [],
          skillRefs: [],
          breathWeaponRecommended: false,
        },
      },
    })

    expect(group.heading).toMatchObject({
      label: 'Monster recommendations',
      hint: MONSTER_RECOMMENDATIONS_LEGEND_HINT,
    })
  })

  it('disables restore defaults on recommendation fields while seed defaults are loading', () => {
    const commands = {
      clearField: () => undefined,
      restoreField: () => undefined,
    }

    const fields = buildCreatureTypeMonsterRecommendationFields({
      ...baseCreatureTypeCtx,
      commands,
      seedDefaultsLoading: true,
      currentValues: {
        languageAffinities: ['common'],
        monsterRecommendations: {
          alignments: ['lg'],
          sizeIds: ['small'],
          senseIds: ['darkvision'],
          skillRefs: ['perception'],
          breathWeaponRecommended: false,
        },
      },
    })

    const labelsWithRestore = ['Alignments', 'Sizes', 'Senses', 'Skills', 'Languages'] as const
    for (const label of labelsWithRestore) {
      const field = fields.find((entry) => 'label' in entry && entry.label === label)
      expect(field, `${label} field`).toBeDefined()
      const restore =
        field && 'labelActions' in field
          ? field.labelActions?.find((action) => action.label === 'Restore defaults')
          : undefined
      expect(restore, `${label} restore action while seed defaults load`).toBeDefined()
      expect(restore?.disabled).toBe(true)
    }
  })
})
