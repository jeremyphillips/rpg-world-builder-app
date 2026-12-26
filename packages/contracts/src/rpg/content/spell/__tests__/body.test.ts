import { describe, expect, it } from 'vitest'

import {
  createSpellDraftInputSchema,
  createSpellInputSchema,
  spellBodySchema,
  spellFormLevelSchema,
  spellPatchSchema,
  spellSchema,
  updateSpellInputSchema,
} from '../body'
import { CHILL_TOUCH_RESOLUTION, ELDRITCH_BLAST_RESOLUTION } from '../resolution/fixtures'
import { testStoredOverlayPatchGeneration } from '../../lib/system-overlay/__tests__/overlay-patch-test-fixtures'

const timestamps = {
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as const

const fireBoltBody = {
  name: 'Fire Bolt',
  description:
    "<p>You hurl a mote of fire at a creature or an object within range. Make a ranged spell attack against the target. On a hit, the target takes 1d10 Fire damage. A flammable object hit by this spell starts burning if it isn't being worn or carried.</p>",
  cantripScaling:
    '<p>The damage increases by 1d10 when you reach levels 5 (2d10), 11 (3d10), and 17 (4d10).</p>',
  school: 'evocation',
  level: 0,
  classIds: ['sorcerer', 'wizard'],
  tags: {
    damageTypes: ['fire'],
    roles: ['damage'],
  },
  castingTime: { normal: { value: 1, unit: 'action' }, canBeCastAsRitual: false },
  range: { kind: 'distance', value: { value: 120, unit: 'ft' } },
  duration: { kind: 'instantaneous' },
  components: { verbal: true, somatic: true },
  deliveryMethod: 'ranged-spell-attack',
} as const

const fireballBody = {
  name: 'Fireball',
  description:
    "<p>A bright streak flashes from you to a point you choose within range and then blossoms with a low roar into a fiery explosion. Each creature in a 20-foot-radius Sphere centered on that point makes a Dexterity saving throw, taking 8d6 Fire damage on a failed save or half as much damage on a successful one.</p><p>Flammable objects in the area that aren't being worn or carried start burning.</p>",
  higherLevelSlotEffect: '<p>The damage increases by 1d6 for each spell slot level above 3.</p>',
  school: 'evocation',
  level: 3,
  classIds: ['sorcerer', 'wizard'],
  tags: {
    damageTypes: ['fire'],
    roles: ['damage'],
  },
  castingTime: { normal: { value: 1, unit: 'action' }, canBeCastAsRitual: false },
  range: { kind: 'distance', value: { value: 150, unit: 'ft' } },
  areaOfEffect: { shape: 'sphere', radius: { value: 20, unit: 'ft' } },
  duration: { kind: 'instantaneous' },
  components: {
    verbal: true,
    somatic: true,
    material: { description: 'a ball of bat guano and sulfur' },
  },
} as const

const fireball = {
  id: 'srd-cc-5.2.1:fireball',
  slug: 'fireball',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  ...timestamps,
  ...fireballBody,
} as const

const fireBolt = {
  id: 'srd-cc-5.2.1:fire-bolt',
  slug: 'fire-bolt',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  ...timestamps,
  ...fireBoltBody,
} as const

describe('spellSchema', () => {
  it('parses a well-formed system spell', () => {
    expect(spellSchema.parse(fireBolt)).toEqual(fireBolt)
  })

  it('parses a homebrew spell with a campaignId', () => {
    const homebrew = { ...fireBolt, catalogLayer: 'homebrew', campaignId: 'camp_1' }
    expect(spellSchema.parse(homebrew)).toEqual(homebrew)
  })

  it('allows optional scaling prose fields', () => {
    const withScaling = {
      ...fireBolt,
      higherLevelSlotEffect:
        '<p>The healing increases by 2d8 for each spell slot level above 1.</p>',
    }
    expect(spellSchema.parse(withScaling)).toEqual(withScaling)
  })

  it('allows omitting optional tags and deliveryMethod', () => {
    const minimal = {
      id: 'srd-cc-5.2.1:detect-magic',
      slug: 'detect-magic',
      rulesetId: 'srd-cc-5.2.1',
      catalogLayer: 'system',
      status: 'published',
      campaignId: null,
      ...timestamps,
      name: 'Detect Magic',
      description: '<p>You sense magic within 30 feet.</p>',
      school: 'divination',
      level: 1,
      classIds: ['bard', 'cleric'],
      castingTime: { normal: { value: 1, unit: 'action' }, canBeCastAsRitual: true },
      range: { kind: 'self' },
      duration: { kind: 'timed', value: 10, unit: 'minute', concentration: true, upTo: true },
      components: { verbal: true, somatic: true },
    }
    expect(spellSchema.parse(minimal)).toEqual(minimal)
  })

  it('requires at least one classId', () => {
    expect(spellSchema.safeParse({ ...fireBolt, classIds: [] }).success).toBe(false)
  })

  it('requires at least one component', () => {
    expect(spellSchema.safeParse({ ...fireBolt, components: {} }).success).toBe(false)
  })

  it('rejects invalid range shapes', () => {
    expect(
      spellSchema.safeParse({
        ...fireBolt,
        range: { kind: 'distance' },
      }).success,
    ).toBe(false)
  })

  it('rejects invalid duration shapes', () => {
    expect(
      spellSchema.safeParse({
        ...fireBolt,
        duration: { kind: 'timed', value: 1 },
      }).success,
    ).toBe(false)
  })

  it('accepts reaction casting time with a trigger', () => {
    const hellishRebuke = {
      ...fireBolt,
      slug: 'hellish-rebuke',
      id: 'srd-cc-5.2.1:hellish-rebuke',
      level: 1,
      castingTime: {
        normal: {
          value: 1,
          unit: 'reaction',
          trigger: {
            text: 'in response to taking damage from a creature that you can see within 60 feet',
          },
        },
        canBeCastAsRitual: false,
      },
    }
    expect(spellSchema.parse(hellishRebuke)).toEqual(hellishRebuke)
  })

  it('requires a trigger when the casting time is a reaction', () => {
    const result = spellSchema.safeParse({
      ...fireBolt,
      castingTime: {
        normal: { value: 1, unit: 'reaction' },
        canBeCastAsRitual: false,
      },
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(
        result.error.issues.some((issue) => issue.path.join('.') === 'castingTime.normal.trigger'),
      ).toBe(true)
    }
  })

  it('rejects a trigger on a non-reaction casting time', () => {
    expect(
      spellSchema.safeParse({
        ...fireBolt,
        castingTime: {
          normal: { value: 1, unit: 'action', trigger: { text: 'when struck' } },
          canBeCastAsRitual: false,
        },
      }).success,
    ).toBe(false)
  })

  it('rejects a draft reaction casting time without a trigger', () => {
    expect(
      createSpellDraftInputSchema.safeParse({
        slug: 'react',
        name: 'React',
        castingTime: { normal: { value: 1, unit: 'reaction' }, canBeCastAsRitual: false },
      }).success,
    ).toBe(false)
  })

  it('parses a spell with range and areaOfEffect kept separate', () => {
    expect(spellSchema.parse(fireball)).toEqual(fireball)
  })

  it('allows omitting optional areaOfEffect', () => {
    expect(spellSchema.parse(fireBolt)).toEqual(fireBolt)
    expect(spellSchema.parse(fireBolt).areaOfEffect).toBeUndefined()
  })

  it('rejects invalid areaOfEffect shapes', () => {
    expect(
      spellSchema.safeParse({
        ...fireball,
        areaOfEffect: { shape: 'sphere' },
      }).success,
    ).toBe(false)

    expect(
      spellSchema.safeParse({
        ...fireball,
        areaOfEffect: {
          shape: 'cone',
          length: { value: 15, unit: 'ft' },
          radius: { value: 15, unit: 'ft' },
        },
      }).success,
    ).toBe(false)

    expect(
      spellSchema.safeParse({
        ...fireball,
        areaOfEffect: {
          shape: 'line',
          length: { value: 30, unit: 'ft' },
        },
      }).success,
    ).toBe(false)

    expect(
      spellSchema.safeParse({
        ...fireball,
        areaOfEffect: { shape: 'special', description: '   ' },
      }).success,
    ).toBe(false)

    expect(
      spellSchema.safeParse({
        ...fireball,
        areaOfEffect: { shape: 'hexagon', radius: { value: 10, unit: 'ft' } },
      }).success,
    ).toBe(false)
  })
})

describe('spellBodySchema', () => {
  it('parses the editable body without envelope fields', () => {
    expect(spellBodySchema.parse(fireBoltBody)).toEqual(fireBoltBody)
  })

  it('parses areaOfEffect on the body', () => {
    expect(spellBodySchema.parse(fireballBody)).toEqual(fireballBody)
  })
})

describe('createSpellInputSchema', () => {
  it('requires a slug', () => {
    expect(createSpellInputSchema.safeParse(fireBoltBody).success).toBe(false)
    expect(createSpellInputSchema.parse({ slug: 'fire-bolt', ...fireBoltBody })).toEqual({
      slug: 'fire-bolt',
      ...fireBoltBody,
    })
  })
})

describe('createSpellDraftInputSchema', () => {
  it('accepts minimal draft payloads and applies untitled name fallback', () => {
    const parsed = createSpellDraftInputSchema.parse({
      slug: 'draft-spell',
      name: '',
      school: 'evocation',
    })
    expect(parsed.name).toBe('Untitled Spell')
    expect(parsed.school).toBe('evocation')
    expect(parsed.classIds).toEqual([])
  })

  it('allows draft payloads without school', () => {
    const parsed = createSpellDraftInputSchema.parse({
      slug: 'draft-spell',
      name: 'Draft Spell',
    })
    expect(parsed.school).toBeUndefined()
  })

  it('allows empty classIds on draft', () => {
    expect(
      createSpellDraftInputSchema.safeParse({
        slug: 'draft-spell',
        name: 'Draft Spell',
        school: 'evocation',
        classIds: [],
      }).success,
    ).toBe(true)
  })

  it('rejects malformed resolution when present on draft', () => {
    expect(
      createSpellDraftInputSchema.safeParse({
        slug: 'draft-spell',
        name: 'Draft Spell',
        school: 'evocation',
        resolution: { invalid: true },
      }).success,
    ).toBe(false)
  })
})

describe('updateSpellInputSchema', () => {
  it('allows partial updates', () => {
    expect(updateSpellInputSchema.parse({ name: 'Ember Bolt' })).toEqual({ name: 'Ember Bolt' })
  })
})

describe('spellPatchSchema', () => {
  it('accepts an overlay with a partial patch body', () => {
    const patch = {
      id: 'patch_1',
      campaignId: 'camp_1',
      targetId: fireBolt.id,
      patch: { version: 1 as const, revision: 0, set: { name: 'Ember Bolt' } },
      ...testStoredOverlayPatchGeneration,
      ...timestamps,
    }
    expect(spellPatchSchema.parse(patch).patch).toEqual(patch.patch)
  })

  it('requires campaignId and targetId', () => {
    expect(spellPatchSchema.safeParse({ id: 'patch_1', patch: {}, ...timestamps }).success).toBe(
      false,
    )
  })
})

describe('spellContentLevelSchema', () => {
  it('accepts cantrip level 0 and 9th-level slots', () => {
    expect(spellSchema.parse({ ...fireBolt, level: 0 }).level).toBe(0)
    expect(spellSchema.parse({ ...fireBolt, level: 9 }).level).toBe(9)
  })

  it('rejects levels outside 0–9', () => {
    expect(spellSchema.safeParse({ ...fireBolt, level: 10 }).success).toBe(false)
    expect(spellSchema.safeParse({ ...fireBolt, level: -1 }).success).toBe(false)
  })
})

describe('spellFormLevelSchema', () => {
  it('coerces string select values', () => {
    expect(spellFormLevelSchema.parse('0')).toBe(0)
    expect(spellFormLevelSchema.parse('9')).toBe(9)
  })

  it('rejects blank select sentinels instead of coercing to cantrip', () => {
    expect(spellFormLevelSchema.safeParse('').success).toBe(false)
    expect(spellFormLevelSchema.safeParse(undefined).success).toBe(false)
  })
})

describe('spell modeling schema', () => {
  it('accepts optional modeling metadata on the stored spell shape', () => {
    expect(
      spellSchema.parse({
        ...fireBolt,
        modeling: {
          reviewedAt: '2026-07-15T00:00:00.000Z',
          status: 'meaningful-partial',
        },
      }).modeling,
    ).toEqual({
      reviewedAt: '2026-07-15T00:00:00.000Z',
      status: 'meaningful-partial',
    })
  })

  it('accepts optional resolution on create input', () => {
    expect(
      createSpellInputSchema.parse({
        slug: 'fire-bolt',
        ...fireBoltBody,
        resolution: ELDRITCH_BLAST_RESOLUTION,
      }).resolution,
    ).toEqual(ELDRITCH_BLAST_RESOLUTION)
  })

  it('allows modeling in patch bodies', () => {
    const parsed = spellPatchSchema.parse({
      id: 'patch_1',
      campaignId: 'camp_1',
      targetId: 'srd-cc-5.2.1:fire-bolt',
      patch: {
        version: 1,
        revision: 0,
        set: {
          modeling: {
            reviewedAt: '2026-07-15T00:00:00.000Z',
            gaps: [{ code: 'flammability-rules' }],
          },
        },
      },
      ...testStoredOverlayPatchGeneration,
      ...timestamps,
    })
    const modeling = parsed.patch.set?.modeling as { gaps?: Array<{ code: string }> } | undefined
    expect(modeling?.gaps).toEqual([{ code: 'flammability-rules' }])
  })
})

describe('spell resolution PATCH semantics', () => {
  it('accepts optional resolution on the stored spell shape', () => {
    expect(
      spellSchema.parse({ ...fireBolt, resolution: ELDRITCH_BLAST_RESOLUTION }).resolution,
    ).toEqual(ELDRITCH_BLAST_RESOLUTION)
  })

  it('accepts resolution on create input', () => {
    expect(
      createSpellInputSchema.parse({
        slug: 'fire-bolt',
        ...fireBoltBody,
        resolution: ELDRITCH_BLAST_RESOLUTION,
      }).resolution,
    ).toEqual(ELDRITCH_BLAST_RESOLUTION)
  })

  it('allows omitting resolution on update (unchanged semantics)', () => {
    expect(updateSpellInputSchema.parse({ name: 'Renamed' }).resolution).toBeUndefined()
  })

  it('allows null resolution on update (explicit clear)', () => {
    expect(updateSpellInputSchema.parse({ resolution: null }).resolution).toBeNull()
  })

  it('replaces resolution on update when an object is provided', () => {
    expect(updateSpellInputSchema.parse({ resolution: CHILL_TOUCH_RESOLUTION }).resolution).toEqual(
      CHILL_TOUCH_RESOLUTION,
    )
  })

  it('allows resolution in patch bodies for overlay authoring', () => {
    expect(
      spellPatchSchema.parse({
        id: 'patch_2',
        campaignId: 'camp_1',
        targetId: 'srd-cc-5.2.1:chill-touch',
        patch: { version: 1, revision: 0, set: { resolution: CHILL_TOUCH_RESOLUTION } },
        ...testStoredOverlayPatchGeneration,
        ...timestamps,
      }).patch.set?.resolution,
    ).toEqual(CHILL_TOUCH_RESOLUTION)
  })
})
