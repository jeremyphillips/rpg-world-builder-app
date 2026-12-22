import { describe, expect, it } from 'vitest'

import { isContainer, type FormItem } from '@rpg/ui/form'

import { makeContentFormCtx } from '@/features/content/lib/fixtures/content-form-ctx'
import { buildMonsterTabs } from '../monster-form-fields'

function isIdentityGroup(item: FormItem): item is Extract<FormItem, { kind: 'group' }> {
  return isContainer(item) && item.kind === 'group' && item.heading?.label === 'Identity'
}

function fieldName(field: FormItem): string | undefined {
  if (isContainer(field)) return undefined
  return 'name' in field && typeof field.name === 'string' ? field.name : undefined
}

function identityFieldNames(ctx = makeContentFormCtx()): string[] {
  const tabs = buildMonsterTabs(ctx)
  const identity = tabs.find((tab) => tab.id === 'identity')
  expect(identity).toBeDefined()
  const group = identity!.fields.find(isIdentityGroup)
  expect(group).toBeDefined()
  return group!.fields
    .map(fieldName)
    .filter((name): name is string => typeof name === 'string')
    .filter((name) => ['creatureType', 'sizes', 'alignment'].includes(name))
}

describe('buildMonsterTabs identity field order', () => {
  it('places creature type before sizes and alignment recommendations follow type', () => {
    const names = identityFieldNames()
    expect(names.indexOf('creatureType')).toBeLessThan(names.indexOf('sizes'))
    expect(names.indexOf('sizes')).toBeLessThan(names.indexOf('alignment'))

    const tabs = buildMonsterTabs(makeContentFormCtx())
    const identity = tabs.find((tab) => tab.id === 'identity')!
    const group = identity.fields.find(isIdentityGroup)
    expect(group).toBeDefined()

    const sizes = group!.fields.find((field) => fieldName(field) === 'sizes')
    const alignment = group!.fields.find((field) => fieldName(field) === 'alignment')
    expect(sizes && 'choiceRecommendationResolve' in sizes).toBe(true)
    expect(alignment && 'choiceRecommendationResolve' in alignment).toBe(true)
  })
})
