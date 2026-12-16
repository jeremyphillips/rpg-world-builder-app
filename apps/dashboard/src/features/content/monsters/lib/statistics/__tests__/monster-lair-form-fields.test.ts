import { describe, expect, it } from 'vitest'
import type { FormItem } from '@rpg/ui/form'

import { getMonsterBySlug } from '@rpg/catalog/monsters'

import {
  formatExperiencePoints,
  monsterLairCustomXpMinimumHint,
  resolveMonsterBaseExperiencePoints,
  suggestInLairExperience,
} from '@rpg/contracts'

import { monsterToFormValues } from '../../form/monster-form-values'
import { normalizeMonsterFormValues } from '../../form/normalize-monster-form-values'
import { resolveMonsterCreateDefaultValues } from '../../form/monster-form-values'
import { monsterLairFormFields } from '../monster-lair-form-fields'
import {
  lairExperienceModeVisibility,
  MONSTER_LAIR_EXPERIENCE_MODE_FIELD,
  monsterLairEnabledVisibility,
  resolveMonsterLairCustomXpHint,
  resolveMonsterLairExperienceModeOptions,
  resolveMonsterLairSuggestedXpDerivedMeta,
  resolveMonsterLairSuggestedXpHint,
  seedMonsterLairExperience,
} from '../monster-lair-form-fields.lib'
import {
  MONSTER_LAIR_EXPERIENCE_SUGGESTED_CAPTION,
  MONSTER_LAIR_EXPERIENCE_UNAVAILABLE_STORED,
} from '../monster-statistics-form-labels'

type NamedGroupItem = Extract<FormItem, { kind: 'group' }>

function findLairExperienceGroup(items: FormItem[]): NamedGroupItem | undefined {
  const lairSection = items[0]
  if (!lairSection || !('kind' in lairSection) || lairSection.kind !== 'group') return undefined
  return lairSection.fields.find(
    (field): field is NamedGroupItem =>
      'kind' in field && field.kind === 'group' && field.name === 'lair.experience',
  )
}

describe('lairExperienceModeVisibility', () => {
  it('reads the flat dependsOn watch map for experience mode', () => {
    expect(
      lairExperienceModeVisibility('suggested').visibleWhen({
        [MONSTER_LAIR_EXPERIENCE_MODE_FIELD]: 'suggested',
      }),
    ).toBe(true)
    expect(
      lairExperienceModeVisibility('suggested').visibleWhen({
        [MONSTER_LAIR_EXPERIENCE_MODE_FIELD]: 'custom',
      }),
    ).toBe(false)
  })
})

describe('monsterLairEnabledVisibility', () => {
  it('reads the flat dependsOn watch map for lair.enabled', () => {
    expect(monsterLairEnabledVisibility.visibleWhen({ 'lair.enabled': true })).toBe(true)
    expect(monsterLairEnabledVisibility.visibleWhen({ 'lair.enabled': false })).toBe(false)
    expect(monsterLairEnabledVisibility.visibleWhen({ lair: { enabled: true } })).toBe(false)
  })
})

describe('resolveMonsterLairCustomXpHint', () => {
  it('includes minimum normal XP and suggested in-lair XP', () => {
    const baseXp = resolveMonsterBaseExperiencePoints({ challengeRating: '10' })
    const hint = resolveMonsterLairCustomXpHint({
      challengeRating: '10',
      [MONSTER_LAIR_EXPERIENCE_MODE_FIELD]: 'custom',
    })
    expect(hint).toContain(monsterLairCustomXpMinimumHint(baseXp))
    expect(hint).toContain('Suggested: XP')
  })

  it('uses experiencePointsOverride for the minimum hint at CR 0', () => {
    const hint = resolveMonsterLairCustomXpHint({
      challengeRating: '0',
      experiencePointsOverride: 0,
      [MONSTER_LAIR_EXPERIENCE_MODE_FIELD]: 'custom',
    })
    expect(hint).toContain(monsterLairCustomXpMinimumHint(0))
  })
})

describe('resolveMonsterLairSuggestedXpDerivedMeta / hint', () => {
  it('projects available suggested XP and caption for suggested mode', () => {
    const suggestion = suggestInLairExperience('21')
    expect(suggestion.status).toBe('available')
    if (suggestion.status !== 'available') return

    const values = {
      challengeRating: '21',
      [MONSTER_LAIR_EXPERIENCE_MODE_FIELD]: 'suggested',
    }
    expect(resolveMonsterLairSuggestedXpDerivedMeta(values)).toEqual({
      rows: [{ value: formatExperiencePoints(suggestion.experiencePoints) }],
    })
    expect(resolveMonsterLairSuggestedXpHint(values)).toBe(
      MONSTER_LAIR_EXPERIENCE_SUGGESTED_CAPTION,
    )
  })

  it('keeps empty derived meta and omits caption outside suggested mode', () => {
    const values = {
      challengeRating: '21',
      [MONSTER_LAIR_EXPERIENCE_MODE_FIELD]: 'custom',
    }
    expect(resolveMonsterLairSuggestedXpDerivedMeta(values)).toEqual({ rows: [] })
    expect(resolveMonsterLairSuggestedXpHint(values)).toBeUndefined()
  })

  it('keeps unavailable copy in derived meta without a caption', () => {
    const values = {
      challengeRating: '30',
      [MONSTER_LAIR_EXPERIENCE_MODE_FIELD]: 'suggested',
    }
    expect(resolveMonsterLairSuggestedXpDerivedMeta(values)).toEqual({
      rows: [{ value: MONSTER_LAIR_EXPERIENCE_UNAVAILABLE_STORED }],
    })
    expect(resolveMonsterLairSuggestedXpHint(values)).toBeUndefined()
  })
})

describe('monsterLairFormFields', () => {
  const experienceGroup = findLairExperienceGroup(monsterLairFormFields())

  it('declares optional in-lair XP with seedWhen', () => {
    expect(experienceGroup).toBeDefined()
    if (!experienceGroup) return
    expect(experienceGroup.optionalDisclosure?.watchPaths).toBeUndefined()
    expect(experienceGroup.optionalDisclosure?.clearPaths).toBeUndefined()
    expect(experienceGroup.optionalDisclosure?.seedWhen?.({ challengeRating: '21' })).toEqual({
      mode: 'suggested',
    })
    expect(experienceGroup.optionalDisclosure?.seedWhen?.({ challengeRating: '30' })).toEqual({
      mode: 'custom',
    })
  })

  it('attaches suggested XP as derivedMeta + below-control hint on the mode select', () => {
    expect(experienceGroup).toBeDefined()
    if (!experienceGroup) return
    expect(
      experienceGroup.fields.some((field) => 'kind' in field && field.kind === 'display'),
    ).toBe(false)
    const modeField = experienceGroup.fields.find(
      (field) =>
        !('kind' in field) && 'name' in field && field.name === MONSTER_LAIR_EXPERIENCE_MODE_FIELD,
    )
    expect(modeField).toMatchObject({
      type: 'select',
      derivedMeta: {
        dependsOn: ['challengeRating', MONSTER_LAIR_EXPERIENCE_MODE_FIELD],
      },
      hint: {
        position: 'below-control',
      },
    })
  })

  it('omits Suggested mode when CR has no successor', () => {
    expect(
      resolveMonsterLairExperienceModeOptions({ challengeRating: '30' }).map(
        (option) => (option as { value: string }).value,
      ),
    ).toEqual(['custom'])
  })

  it('defaults to suggested when CR supports a successor', () => {
    expect(seedMonsterLairExperience({ challengeRating: '10' })).toEqual({ mode: 'suggested' })
  })
})

describe('monster lair form values', () => {
  it('hydrates lair from the entity', () => {
    const lich = getMonsterBySlug('srd-cc-5.2.1', 'lich')
    const values = monsterToFormValues(lich)
    expect(values.lair).toEqual({
      enabled: true,
      experience: { mode: 'suggested' },
    })
  })

  it('serializes an enabled lair with suggested experience', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.challengeRating = '21'
    values.lair = { enabled: true, experience: { mode: 'suggested' } }
    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    expect(normalized.lair).toEqual({ enabled: true, experience: { mode: 'suggested' } })
  })

  it('clears lair on update when disabled after a baseline lair', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.challengeRating = '21'
    const updated = normalizeMonsterFormValues(values, {
      intent: 'publish',
      mode: 'update',
      baseline: { lair: { enabled: true } },
    })
    expect(updated.lair).toBeNull()
  })
})
