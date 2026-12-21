import { describe, expect, it } from 'vitest'

import { makeContentFormCtx } from '@/features/content/lib/fixtures/content-form-ctx'
import { buildMonsterTabs } from '../monster-form-fields'

function identityFieldNames(ctx = makeContentFormCtx()): string[] {
  const tabs = buildMonsterTabs(ctx)
  const identity = tabs.find((tab) => tab.id === 'identity')
  expect(identity).toBeDefined()
  const group = identity!.fields.find(
    (item) => item.kind === 'group' && item.heading?.label === 'Identity',
  )
  expect(group && group.kind === 'group').toBe(true)
  if (group?.kind !== 'group') return []
  return group.fields
    .flatMap((field) => {
      if ('name' in field && typeof field.name === 'string') return [field.name]
      return []
    })
    .filter((name) => ['creatureType', 'sizes', 'alignment'].includes(name))
}

describe('buildMonsterTabs identity field order', () => {
  it('places creature type before sizes and alignment recommendations follow type', () => {
    const names = identityFieldNames()
    expect(names.indexOf('creatureType')).toBeLessThan(names.indexOf('sizes'))
    expect(names.indexOf('sizes')).toBeLessThan(names.indexOf('alignment'))

    const tabs = buildMonsterTabs(makeContentFormCtx())
    const identity = tabs.find((tab) => tab.id === 'identity')!
    const group = identity.fields.find(
      (item) => item.kind === 'group' && item.heading?.label === 'Identity',
    )
    expect(group && group.kind === 'group').toBe(true)
    if (group?.kind !== 'group') return

    const sizes = group.fields.find((field) => 'name' in field && field.name === 'sizes')
    const alignment = group.fields.find((field) => 'name' in field && field.name === 'alignment')
    expect(sizes && 'choiceRecommendationResolve' in sizes).toBe(true)
    expect(alignment && 'choiceRecommendationResolve' in alignment).toBe(true)
  })
})
