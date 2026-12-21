import { describe, expect, it, vi } from 'vitest'

import { makeContentFormCtx } from '@/features/content/lib/fixtures/content-form-ctx'
import {
  buildMonsterCreatureTypeCollectionRecommendationLayout,
  resolveMonsterCreatureTypeComboboxAddRecommendation,
  resolveMonsterCreatureTypeChoiceRecommendation,
} from '../monster-creature-type-recommendations.lib'

describe('monster creature type recommendations', () => {
  const ctx = makeContentFormCtx({
    creatureTypeVocabulary: {
      activeIds: new Set(['dragon', 'fiend']),
      labelById: { dragon: 'Dragon', fiend: 'Fiend' },
      languageAffinitiesById: { dragon: ['draconic'], fiend: ['abyssal', 'infernal'] },
      monsterRecommendationsById: {
        dragon: {
          senseIds: ['darkvision', 'blindsight'],
          skillRefs: ['perception', 'stealth'],
        },
        fiend: {},
      },
    },
  })

  it('resolves choice payloads from campaign creature type vocabulary', () => {
    expect(
      resolveMonsterCreatureTypeChoiceRecommendation({
        ctx,
        creatureTypeId: 'dragon',
        field: 'skillRefs',
      }),
    ).toEqual({
      kind: 'choice',
      source: { kind: 'for', label: 'Dragon' },
      values: ['perception', 'stealth'],
    })
  })

  it('uses inline single-add layout for one configured skill', () => {
    const onAdd = vi.fn()
    const choice = {
      kind: 'choice' as const,
      source: { kind: 'for' as const, label: 'Dragon' },
      values: ['perception'],
    }
    const { recommendation } = resolveMonsterCreatureTypeComboboxAddRecommendation({
      options: [{ value: 'perception', label: 'Perception' }],
      selectedIds: [],
      choice,
      configuredIds: ['perception'],
      creatureTypeLabel: 'Dragon',
      onAdd,
    })

    expect(recommendation).toMatchObject({
      content: 'Recommended for Dragon — Perception',
      action: { label: 'Add', ariaLabel: 'Add Perception' },
    })
  })

  it('uses grouped layout when multiple values are configured', () => {
    const layout = buildMonsterCreatureTypeCollectionRecommendationLayout(
      {
        eligible: [
          { id: 'abyssal', label: 'Abyssal' },
          { id: 'infernal', label: 'Infernal' },
        ],
        suppressSummaryAndMarkers: false,
        summaryText: 'Recommended for Fiend — Abyssal or Infernal',
        rowMarkerLabel: 'Recommended',
        comboboxAnnotation: 'Recommended for Fiend',
        layout: null,
      },
      2,
      'Fiend',
      () => undefined,
    )

    expect(layout).toMatchObject({
      sourceLabel: 'Recommended for Fiend',
      items: [
        { id: 'abyssal', label: 'Abyssal' },
        { id: 'infernal', label: 'Infernal' },
      ],
    })
  })
})
