import type { FormItem } from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import { resolutionTargetAuthoringFields } from './resolution-target-authoring-fields'

function findInlineSentence(items: FormItem[]): FormItem | undefined {
  for (const item of items) {
    if ('type' in item && item.type === 'inlineSentence') return item
  }
  return undefined
}

describe('resolution target inline labels', () => {
  it('uses sentence vocabulary for shared inline-sentence options and sr-only leaf label', () => {
    const fields = resolutionTargetAuthoringFields({ prefix: 'resolution.target' })
    const sentence = findInlineSentence(fields)
    expect(sentence).toMatchObject({ labelVisibility: 'srOnly' })

    const segments = (
      sentence as {
        segments: Array<{
          name?: string
          kind?: string
          value?: string
          placeholder?: string
          start?: { name?: string; placeholder?: string }
          options?: Array<{ label: string; value?: string }>
          tone?: string
        }>
      }
    ).segments
    const countKind = segments.find((s) => s.name === 'resolution.target.countKind')
    expect(countKind?.options).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ value: 'exact', label: 'exactly' }),
        expect.objectContaining({ value: 'up-to', label: 'up to' }),
      ]),
    )
    expect(countKind?.placeholder).toBe('exactly')

    const count = segments.find((s) => s.name === 'resolution.target.count')
    expect(count?.options?.[0]).toEqual(expect.objectContaining({ value: '1', label: 'one' }))
    expect(count?.placeholder).toBe('one')

    const kind = segments.find((s) => s.name === 'resolution.target.kind')
    expect(kind?.options).toEqual(
      expect.arrayContaining([expect.objectContaining({ value: 'creature', label: 'creature' })]),
    )
    expect(kind?.placeholder).toBe('creature')

    const distance = segments.find(
      (s) =>
        s.kind === 'joinedPair' && s.start?.name === 'resolution.target.proximity.distance.value',
    )
    expect(distance?.start?.placeholder).toBe('5')

    const within = segments.find((s) => s.kind === 'text' && s.value === 'within')
    expect(within).toMatchObject({ tone: 'prose' })
  })
})
