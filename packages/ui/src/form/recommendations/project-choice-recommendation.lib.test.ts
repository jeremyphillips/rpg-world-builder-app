import { describe, expect, it } from 'vitest'

import {
  applyComboboxRecommendationAnnotation,
  projectChoiceRecommendation,
} from './project-choice-recommendation.lib'

const options = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
]

describe('projectChoiceRecommendation', () => {
  it('projects a chips summary while the selection is empty', () => {
    const projection = projectChoiceRecommendation({
      input: {
        kind: 'choice',
        source: { kind: 'for', label: 'Humanoid' },
        values: ['small', 'medium'],
      },
      controlKind: 'chips',
      options,
      value: [],
    })

    expect(projection.layout).toEqual({
      kind: 'summary',
      text: 'Recommended for Humanoid — Small or Medium',
    })
    expect(projection.eligible.map((entry) => entry.id)).toEqual(['small', 'medium'])
  })

  it('suppresses summary and markers when every selectable option is recommended', () => {
    const projection = projectChoiceRecommendation({
      input: {
        kind: 'choice',
        source: { kind: 'for', label: 'Beast' },
        values: ['small', 'medium'],
      },
      controlKind: 'chips',
      options: options.slice(0, 2),
      value: [],
    })

    expect(projection.layout).toBeNull()
    expect(projection.suppressSummaryAndMarkers).toBe(true)
  })

  it('uses count copy for long select summaries', () => {
    const manyOptions = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
      { value: 'c', label: 'C' },
      { value: 'd', label: 'D' },
      { value: 'e', label: 'E' },
    ]
    const projection = projectChoiceRecommendation({
      input: {
        kind: 'choice',
        source: { kind: 'for', label: 'Dragon' },
        values: ['a', 'b', 'c', 'd'],
      },
      controlKind: 'select',
      options: manyOptions,
      value: undefined,
    })

    expect(projection.layout).toEqual({
      kind: 'summary',
      text: '4 choices recommended for Dragon',
    })
  })
})

describe('applyComboboxRecommendationAnnotation', () => {
  it('keeps genuine descriptions and places the annotation in trailing metadata', () => {
    const annotated = applyComboboxRecommendationAnnotation(
      { value: 'draconic', label: 'Draconic', description: 'Standard language' },
      'Recommended for Dragon',
    )

    expect(annotated.description).toBe('Standard language')
    expect(annotated.trailing).toEqual({ text: 'Recommended for Dragon', variant: 'quiet' })
  })
})
