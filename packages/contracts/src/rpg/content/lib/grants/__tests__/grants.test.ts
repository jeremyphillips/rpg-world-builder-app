import { describe, expect, it } from 'vitest'
import { resolvedDisplayNameName } from '../../../../primitives/identity/resolved-display-name'

import { createSpellCatalogContext } from '../../../spell/spell-catalog-context'
import { resolveSpellReferenceOutcomes } from '../../../spell/spell-reference'
import {
  contentGrantSchema,
  featChoiceGrantSchema,
  flattenGrantGroups,
  formatDamageTypeGrantCompact,
  formatDamageTypeGrantSentence,
  formatFeatChoiceGrantSentence,
  formatLanguageChoiceGrantSentence,
  formatLanguageGrantCompact,
  formatLanguageGrantSentence,
  formatResistanceGrantCompact,
  formatResistanceGrantSentence,
  formatSenseGrantSentence,
  formatSpellsGrantSentence,
  formatSpellsGrantSentenceFromResolutions,
  getGrantGroupEffectiveUnlock,
  getUnlockedGrantsAtLevel,
  grantGroupsSchema,
  languageChoiceGrantSchema,
  normalizeGrantGroups,
  resolveGrantGroupsFromContent,
} from '../grants'
import {
  contentTraitSchema,
  customContentTraitSchema,
  grantContentTraitSchema,
  isGrantGroupsEligible,
  normalizeContentTrait,
} from '../../../creature/traits/assignment/schema'
import { renderTraitFacingBlocksHtml, resolveTraitFacing } from '../../../../runtime/facing'

describe('featChoiceGrantSchema', () => {
  it('parses a fighting-style feat choice', () => {
    expect(
      featChoiceGrantSchema.parse({
        category: 'fighting-style',
        choose: 1,
        replaceable: true,
      }),
    ).toEqual({
      category: 'fighting-style',
      choose: 1,
      replaceable: true,
    })
  })

  it('defaults choose to 1', () => {
    expect(featChoiceGrantSchema.parse({ category: 'origin' })).toEqual({
      category: 'origin',
      choose: 1,
    })
  })

  it('parses epic boon with allowAnyQualifying', () => {
    expect(
      featChoiceGrantSchema.parse({
        category: 'epic-boon',
        choose: 1,
        allowAnyQualifying: true,
      }),
    ).toEqual({
      category: 'epic-boon',
      choose: 1,
      allowAnyQualifying: true,
    })
  })

  it('rejects allowAnyQualifying on non-epic-boon/non-general categories', () => {
    expect(
      featChoiceGrantSchema.safeParse({
        category: 'fighting-style',
        allowAnyQualifying: true,
      }).success,
    ).toBe(false)
  })

  it('parses general ASI with allowAnyQualifying and recommendedFeatIds', () => {
    expect(
      featChoiceGrantSchema.parse({
        category: 'general',
        choose: 1,
        allowAnyQualifying: true,
        recommendedFeatIds: ['ability-score-improvement'],
      }),
    ).toEqual({
      category: 'general',
      choose: 1,
      allowAnyQualifying: true,
      recommendedFeatIds: ['ability-score-improvement'],
    })
  })
})

describe('languageChoiceGrantSchema', () => {
  it('parses a category-based language choice', () => {
    expect(languageChoiceGrantSchema.parse({ choose: 2, categories: ['standard'] })).toEqual({
      choose: 2,
      categories: ['standard'],
    })
  })

  it('parses a fixed-pool language choice', () => {
    expect(languageChoiceGrantSchema.parse({ choose: 1, from: ['common', 'elvish'] })).toEqual({
      choose: 1,
      from: ['common', 'elvish'],
    })
  })

  it('requires an explicit choice pool', () => {
    expect(languageChoiceGrantSchema.safeParse({ choose: 1 }).success).toBe(false)
  })

  it('defaults choose to 1 when a pool is provided', () => {
    expect(languageChoiceGrantSchema.parse({ categories: ['standard'] })).toEqual({
      choose: 1,
      categories: ['standard'],
    })
  })
})

describe('grant sentence formatters', () => {
  it('formats damage and resistance grants with damage sentence forms', () => {
    expect(formatDamageTypeGrantSentence(['fire', 'cold'])).toBe(
      'Character chooses from fire damage and cold damage.',
    )
    expect(formatResistanceGrantSentence(['poison'])).toBe(
      'Character gains Resistance to poison damage.',
    )
  })

  it('formats compact damage and resistance grant labels', () => {
    expect(formatDamageTypeGrantCompact(['acid'])).toBe('Acid damage type')
    expect(formatDamageTypeGrantCompact(['fire', 'cold'])).toBe('Fire and Cold damage types')
    expect(formatResistanceGrantCompact(['acid'])).toBe('Acid resistance')
    expect(formatResistanceGrantCompact(['fire', 'cold'])).toBe('Fire and Cold resistance')
  })

  it('formats sense and language grants with sentence forms', () => {
    expect(formatSenseGrantSentence({ type: 'darkvision', range: 60 })).toBe(
      'Character gains Darkvision with a range of 60 feet.',
    )
    expect(formatLanguageGrantSentence(['common'])).toBe('Character knows Common.')
  })

  it('formats compact language grant labels', () => {
    expect(formatLanguageGrantCompact(['common'])).toBe('Common language')
    expect(formatLanguageGrantCompact(['common', 'elvish'])).toBe('Common, Elvish languages')
    expect(formatLanguageGrantCompact(['common', 'elvish', 'draconic'])).toBe(
      'Common, Elvish, Draconic languages',
    )
  })

  it('formats language and feat choices with counted forms', () => {
    expect(formatLanguageChoiceGrantSentence({ choose: 2, categories: ['standard'] })).toBe(
      'Character chooses 2 languages from standard languages.',
    )
    expect(formatFeatChoiceGrantSentence({ category: 'general', choose: 2 })).toBe(
      'Character chooses 2 general feats.',
    )
  })

  it('formats spell grants with limited-use cadence prose', () => {
    expect(
      formatSpellsGrantSentence({
        id: 'spells-1',
        kind: 'spells',
        ability: 'cha',
        casting: { mode: 'free_cast' },
        spellIds: ['dancing-lights'],
      }),
    ).toBe('Character can cast dancing-lights at will.')

    expect(
      formatSpellsGrantSentence(
        {
          id: 'spells-2',
          kind: 'spells',
          ability: 'cha',
          casting: {
            mode: 'free_cast',
            limitedUse: {
              kind: 'uses',
              count: { kind: 'fixed', value: 1 },
              recovery: { minimumRest: 'long' },
            } as const,
          },
          spellIds: ['faerie-fire', 'darkness'],
        },
        (id) => ({ 'faerie-fire': 'Faerie Fire', darkness: 'Darkness' })[id],
      ),
    ).toBe('Character can cast Faerie Fire and Darkness once per long rest.')

    expect(
      formatSpellsGrantSentence(
        {
          id: 'spells-3',
          kind: 'spells',
          ability: 'wis',
          availability: 'always_prepared',
          spellIds: ['cure-wounds'],
        },
        () => 'Cure Wounds',
      ),
    ).toBe('Character has Cure Wounds always prepared.')
  })

  it('formats spell grants from resolution outcomes', () => {
    const grant = {
      id: 'spells-res',
      kind: 'spells' as const,
      ability: 'cha' as const,
      casting: { mode: 'free_cast' as const },
      spellIds: ['known', 'missing'],
    }
    const catalog = createSpellCatalogContext({
      status: 'ready',
      spellsById: new Map([['known', { id: 'known', name: 'Known Spell', level: 0 } as never]]),
    })
    const resolutions = resolveSpellReferenceOutcomes(grant.spellIds, catalog)
    expect(formatSpellsGrantSentenceFromResolutions(grant, resolutions)).toBe(
      'Character can cast Known Spell and Spell reference unavailable at will.',
    )
  })
})

describe('customContentTraitSchema', () => {
  it('parses a custom trait with optional grants', () => {
    const trait = {
      kind: 'custom' as const,
      id: 'fey-ancestry',
      name: 'Fey Ancestry',
      description: '<p>Advantage on Charm saves.</p>',
    }
    expect(customContentTraitSchema.parse(trait)).toEqual(trait)
  })
})

describe('grantContentTraitSchema', () => {
  it('parses a grant-only darkvision trait using grantGroups', () => {
    const trait = {
      kind: 'grant' as const,
      id: 'darkvision',
      grantGroups: [
        { grants: [{ id: 'sense-4', kind: 'sense' as const, type: 'darkvision', range: 60 }] },
      ],
    }
    expect(grantContentTraitSchema.parse(trait)).toEqual(trait)
  })

  it('parses a grant trait with a nameOverride', () => {
    const trait = {
      kind: 'grant' as const,
      id: 'darkvision-superior',
      grantGroups: [
        { grants: [{ id: 'sense-5', kind: 'sense' as const, type: 'darkvision', range: 120 }] },
      ],
      nameOverride: 'Superior Darkvision',
    }
    expect(grantContentTraitSchema.parse(trait)).toEqual(trait)
  })

  it('rejects ineligible grantGroups (multiple grants in group)', () => {
    expect(
      grantContentTraitSchema.safeParse({
        kind: 'grant',
        id: 'drow',
        grantGroups: [
          {
            grants: [
              { id: 'sense-6', kind: 'sense', type: 'darkvision', range: 120 },
              {
                id: 'spells-7',
                kind: 'spells',
                ability: 'cha',
                casting: { mode: 'free_cast' },
                spellIds: ['dancing-lights'],
              },
            ],
          },
        ],
      }).success,
    ).toBe(false)
  })

  it('rejects ineligible grantGroups (spells-only grant)', () => {
    expect(
      grantContentTraitSchema.safeParse({
        kind: 'grant',
        id: 'drow-magic',
        grantGroups: [
          {
            grants: [
              {
                id: 'spells-8',
                kind: 'spells',
                ability: 'cha',
                casting: { mode: 'free_cast' },
                spellIds: ['dancing-lights'],
              },
            ],
          },
        ],
      }).success,
    ).toBe(false)
  })
})

describe('contentTraitSchema', () => {
  it('parses grant and custom variants', () => {
    expect(
      contentTraitSchema.parse({
        kind: 'grant',
        id: 'darkvision',
        grantGroups: [
          { grants: [{ id: 'sense-9', kind: 'sense', type: 'darkvision', range: 60 }] },
        ],
      }),
    ).toMatchObject({ kind: 'grant', id: 'darkvision' })

    expect(
      contentTraitSchema.parse({
        kind: 'custom',
        id: 'rage',
        name: 'Rage',
        description: '<p>Enter a rage.</p>',
      }),
    ).toMatchObject({ kind: 'custom', name: 'Rage' })
  })

  it('normalizes legacy traits without kind to custom', () => {
    const trait = {
      id: 'darkvision',
      name: 'Darkvision',
      description: '<p>You have Darkvision with a range of 60 feet.</p>',
      grantGroups: [
        { grants: [{ id: 'sense-10', kind: 'sense' as const, type: 'darkvision', range: 60 }] },
      ],
    }
    expect(contentTraitSchema.parse(trait)).toEqual({
      ...trait,
      kind: 'custom',
    })
  })
})

describe('normalizeContentTrait', () => {
  it('leaves explicit kind unchanged', () => {
    expect(
      normalizeContentTrait({
        kind: 'grant',
        id: 'darkvision',
        grantGroups: [
          { grants: [{ id: 'sense-11', kind: 'sense', type: 'darkvision', range: 60 }] },
        ],
      }),
    ).toMatchObject({ kind: 'grant' })
  })
})

describe('trait facing (species host)', () => {
  const speciesHost = { host: 'species' as const }

  it('derives darkvision display from grant traits (grantGroups model)', () => {
    const trait = contentTraitSchema.parse({
      kind: 'grant',
      id: 'darkvision',
      grantGroups: [{ grants: [{ id: 'sense-12', kind: 'sense', type: 'darkvision', range: 60 }] }],
    })
    const facing = resolveTraitFacing(trait, speciesHost)
    expect(facing.status).toBe('ready')
    if (facing.status !== 'ready') return
    expect(resolvedDisplayNameName(facing.document.identity)).toBe('Darkvision')
    expect(renderTraitFacingBlocksHtml(facing.document.blocks)).toBe(
      '<p>You have Darkvision with a range of 60 feet.</p>',
    )
  })

  it('uses overrides on grant traits when present', () => {
    const trait = grantContentTraitSchema.parse({
      kind: 'grant',
      id: 'darkvision',
      grantGroups: [
        { grants: [{ id: 'sense-13', kind: 'sense', type: 'darkvision', range: 120 }] },
      ],
      nameOverride: 'Superior Darkvision',
      details: '<p>Custom homebrew wording.</p>',
    })
    const facing = resolveTraitFacing(trait, speciesHost)
    expect(facing.status).toBe('ready')
    if (facing.status !== 'ready') return
    expect(resolvedDisplayNameName(facing.document.identity)).toBe('Superior Darkvision')
    expect(renderTraitFacingBlocksHtml(facing.document.blocks)).toBe(
      '<p>You have Darkvision with a range of 120 feet.</p><p>Custom homebrew wording.</p>',
    )
  })
})

// ---------------------------------------------------------------------------
// Atomic contentGrantSchema
// ---------------------------------------------------------------------------

describe('contentGrantSchema — sense', () => {
  it('parses a sense grant', () => {
    expect(
      contentGrantSchema.parse({ id: 'sense-14', kind: 'sense', type: 'darkvision', range: 60 }),
    ).toEqual({
      id: 'sense-14',
      kind: 'sense',
      type: 'darkvision',
      range: 60,
    })
  })
})

describe('contentGrantSchema — resistances', () => {
  it('parses a resistances grant', () => {
    expect(
      contentGrantSchema.parse({
        id: 'resistances-16',
        kind: 'resistances',
        damageTypes: ['fire'],
      }),
    ).toEqual({
      id: 'resistances-16',
      kind: 'resistances',
      damageTypes: ['fire'],
    })
  })
  it('rejects empty damageTypes', () => {
    expect(
      contentGrantSchema.safeParse({ id: 'resistances-18', kind: 'resistances', damageTypes: [] })
        .success,
    ).toBe(false)
  })
})

describe('contentGrantSchema — damageType', () => {
  it('parses a damageType grant', () => {
    expect(
      contentGrantSchema.parse({
        id: 'damage-type-19',
        kind: 'damageType',
        damageTypes: ['fire', 'acid'],
      }),
    ).toEqual({ id: 'damage-type-19', kind: 'damageType', damageTypes: ['fire', 'acid'] })
  })
})

describe('contentGrantSchema — movement', () => {
  it('parses a walk speed increase', () => {
    expect(
      contentGrantSchema.parse({
        id: 'movement-21',
        kind: 'movement',
        mode: 'walk',
        operation: 'increase',
        feet: 5,
      }),
    ).toEqual({
      id: 'movement-21',
      kind: 'movement',
      mode: 'walk',
      operation: 'increase',
      feet: 5,
    })
  })
})

describe('contentGrantSchema — weaponProficiency', () => {
  it('parses a weapon proficiency grant', () => {
    expect(
      contentGrantSchema.parse({
        id: 'weapon-proficiency-23',
        kind: 'weaponProficiency',
        grant: { kind: 'fixed', weaponCategories: ['simple'] },
      }),
    ).toEqual({
      id: 'weapon-proficiency-23',
      kind: 'weaponProficiency',
      grant: { kind: 'fixed', weaponCategories: ['simple'] },
    })
  })
})

describe('contentGrantSchema — skillProficiency', () => {
  it('parses a skill proficiency grant', () => {
    expect(
      contentGrantSchema.parse({
        id: 'skill-proficiency-25',
        kind: 'skillProficiency',
        grant: { kind: 'fixed', skillIds: ['athletics', 'stealth'] },
      }),
    ).toEqual({
      id: 'skill-proficiency-25',
      kind: 'skillProficiency',
      grant: { kind: 'fixed', skillIds: ['athletics', 'stealth'] },
    })
  })
})

describe('contentGrantSchema — languages', () => {
  it('parses a languages grant', () => {
    expect(
      contentGrantSchema.parse({
        id: 'languages-27',
        kind: 'languages',
        languageIds: ['common', 'elvish'],
      }),
    ).toEqual({ id: 'languages-27', kind: 'languages', languageIds: ['common', 'elvish'] })
  })
  it('rejects empty languageIds', () => {
    expect(
      contentGrantSchema.safeParse({ id: 'languages-29', kind: 'languages', languageIds: [] })
        .success,
    ).toBe(false)
  })
})

describe('contentGrantSchema — languageChoice', () => {
  it('parses with categories', () => {
    expect(
      contentGrantSchema.parse({
        id: 'language-choice-30',
        kind: 'languageChoice',
        categories: ['standard'],
      }),
    ).toEqual({
      id: 'language-choice-30',
      kind: 'languageChoice',
      choose: 1,
      categories: ['standard'],
    })
  })
  it('rejects without from or categories', () => {
    expect(
      contentGrantSchema.safeParse({ id: 'language-choice-32', kind: 'languageChoice', choose: 1 })
        .success,
    ).toBe(false)
  })
})

describe('contentGrantSchema — featChoice', () => {
  it('parses a feat choice grant', () => {
    expect(
      contentGrantSchema.parse({
        id: 'feat-choice-33',
        kind: 'featChoice',
        category: 'general',
        allowAnyQualifying: true,
      }),
    ).toEqual({
      id: 'feat-choice-33',
      kind: 'featChoice',
      category: 'general',
      choose: 1,
      allowAnyQualifying: true,
    })
  })
  it('rejects allowAnyQualifying on non-eligible categories', () => {
    expect(
      contentGrantSchema.safeParse({
        id: 'feat-choice-35',
        kind: 'featChoice',
        category: 'fighting-style',
        allowAnyQualifying: true,
      }).success,
    ).toBe(false)
  })
})

describe('contentGrantSchema — equipment', () => {
  it('parses a granted equipment item', () => {
    expect(
      contentGrantSchema.parse({
        id: 'equipment-36',
        kind: 'equipment',
        grant: { kind: 'grant', equipmentSlug: 'dagger', quantity: 1 },
      }),
    ).toMatchObject({
      id: 'equipment-36',
      kind: 'equipment',
      grant: { kind: 'grant', equipmentSlug: 'dagger' },
    })
  })
})

describe('contentGrantSchema — spells', () => {
  it('parses an always_prepared spells grant', () => {
    expect(
      contentGrantSchema.parse({
        id: 'spells-38',
        kind: 'spells',
        ability: 'wis',
        availability: 'always_prepared',
        spellIds: ['bless', 'cure-wounds'],
      }),
    ).toEqual({
      id: 'spells-38',
      kind: 'spells',
      ability: 'wis',
      availability: 'always_prepared',
      spellIds: ['bless', 'cure-wounds'],
    })
  })

  it('parses a free_cast spells grant with no limited use', () => {
    expect(
      contentGrantSchema.parse({
        id: 'spells-40',
        kind: 'spells',
        ability: 'cha',
        casting: { mode: 'free_cast' },
        spellIds: ['dancing-lights'],
      }),
    ).toEqual({
      id: 'spells-40',
      kind: 'spells',
      ability: 'cha',
      casting: { mode: 'free_cast' },
      spellIds: ['dancing-lights'],
    })
  })

  it('rejects availability with top-level frequency alias', () => {
    expect(
      contentGrantSchema.safeParse({
        id: 'spells-42',
        kind: 'spells',
        ability: 'wis',
        availability: 'always_prepared',
        frequency: 'at_will',
        spellIds: ['bless'],
      }).success,
    ).toBe(false)
  })

  it('rejects grants without availability or casting', () => {
    expect(
      contentGrantSchema.safeParse({
        id: 'spells-43',
        kind: 'spells',
        ability: 'wis',
        spellIds: ['bless'],
      }).success,
    ).toBe(false)
  })

  it('rejects allowsSlotCasting without availability', () => {
    expect(
      contentGrantSchema.safeParse({
        id: 'spells-44',
        kind: 'spells',
        ability: 'wis',
        spellIds: ['bless'],
        casting: {
          mode: 'free_cast',

          allowsSlotCasting: true,
        },
      }).success,
    ).toBe(false)
  })

  it('rejects empty spellIds', () => {
    expect(
      contentGrantSchema.safeParse({
        id: 'spells-45',
        kind: 'spells',
        ability: 'wis',
        availability: 'always_prepared',
        spellIds: [],
      }).success,
    ).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// grantGroupsSchema — canonical shape enforcement
// ---------------------------------------------------------------------------

describe('grantGroupsSchema', () => {
  const senseGrant = { id: 'sense-46', kind: 'sense' as const, type: 'darkvision', range: 60 }
  const spellGrant = {
    id: 'spells-47',
    kind: 'spells' as const,
    ability: 'cha' as const,
    casting: { mode: 'free_cast' as const },
    spellIds: ['dancing-lights'],
  }

  it('accepts an empty array', () => {
    expect(grantGroupsSchema.parse([])).toEqual([])
  })

  it('accepts a single default group', () => {
    expect(grantGroupsSchema.parse([{ grants: [senseGrant] }])).toEqual([{ grants: [senseGrant] }])
  })

  it('accepts default group followed by ascending level groups', () => {
    const laterSpellGrant = { ...spellGrant, id: 'spells-later' }
    const groups = [
      { grants: [senseGrant] },
      { unlock: { level: 3 }, grants: [spellGrant] },
      { unlock: { level: 5 }, grants: [laterSpellGrant] },
    ]
    expect(grantGroupsSchema.parse(groups)).toEqual(groups)
  })

  it('rejects duplicate grant row ids within an owner', () => {
    expect(grantGroupsSchema.safeParse([{ grants: [senseGrant, { ...senseGrant }] }]).success).toBe(
      false,
    )
  })

  it('rejects two default groups', () => {
    expect(
      grantGroupsSchema.safeParse([{ grants: [senseGrant] }, { grants: [spellGrant] }]).success,
    ).toBe(false)
  })

  it('rejects default group not in first position', () => {
    expect(
      grantGroupsSchema.safeParse([
        { unlock: { level: 3 }, grants: [spellGrant] },
        { grants: [senseGrant] },
      ]).success,
    ).toBe(false)
  })

  it('rejects duplicate unlock levels', () => {
    expect(
      grantGroupsSchema.safeParse([
        { unlock: { level: 3 }, grants: [senseGrant] },
        { unlock: { level: 3 }, grants: [spellGrant] },
      ]).success,
    ).toBe(false)
  })

  it('rejects unsorted unlock levels', () => {
    expect(
      grantGroupsSchema.safeParse([
        { unlock: { level: 5 }, grants: [spellGrant] },
        { unlock: { level: 3 }, grants: [senseGrant] },
      ]).success,
    ).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// normalizeGrantGroups
// ---------------------------------------------------------------------------

describe('normalizeGrantGroups', () => {
  const grantA: Parameters<typeof normalizeGrantGroups>[0][number]['grants'][number] = {
    id: 'sense-48',
    kind: 'sense',
    type: 'darkvision',
    range: 60,
  }
  const grantB: Parameters<typeof normalizeGrantGroups>[0][number]['grants'][number] = {
    id: 'resistances-49',
    kind: 'resistances',
    damageTypes: ['fire'],
  }

  it('returns an empty array unchanged', () => {
    expect(normalizeGrantGroups([])).toEqual([])
  })

  it('strips groups with empty grants arrays', () => {
    expect(normalizeGrantGroups([{ grants: [] }])).toEqual([])
  })

  it('drops unlock when it equals the parent unlock level', () => {
    const result = normalizeGrantGroups([{ unlock: { level: 3 }, grants: [grantA] }], { level: 3 })
    expect(result).toEqual([{ grants: [grantA] }])
  })

  it('keeps unlock when it differs from parent unlock level', () => {
    const result = normalizeGrantGroups([{ unlock: { level: 5 }, grants: [grantA] }], { level: 3 })
    expect(result).toEqual([{ unlock: { level: 5 }, grants: [grantA] }])
  })

  it('merges groups with duplicate unlock levels', () => {
    const result = normalizeGrantGroups([
      { unlock: { level: 3 }, grants: [grantA] },
      { unlock: { level: 3 }, grants: [grantB] },
    ])
    expect(result).toEqual([{ unlock: { level: 3 }, grants: [grantA, grantB] }])
  })

  it('sorts: default group first, then ascending level', () => {
    const result = normalizeGrantGroups([
      { unlock: { level: 5 }, grants: [grantB] },
      { grants: [grantA] },
      { unlock: { level: 3 }, grants: [grantB] },
    ])
    expect(result).toEqual([
      { grants: [grantA] },
      { unlock: { level: 3 }, grants: [grantB] },
      { unlock: { level: 5 }, grants: [grantB] },
    ])
  })
})

// ---------------------------------------------------------------------------
// flattenGrantGroups
// ---------------------------------------------------------------------------

describe('flattenGrantGroups', () => {
  it('flattens groups into { grant, unlock? } pairs', () => {
    const senseGrant = { id: 'sense-50', kind: 'sense' as const, type: 'darkvision', range: 60 }
    const spellGrant = {
      id: 'spells-51',
      kind: 'spells' as const,
      ability: 'cha' as const,
      casting: { mode: 'free_cast' as const },
      spellIds: ['dancing-lights'],
    }

    const result = flattenGrantGroups([
      { grants: [senseGrant] },
      { unlock: { level: 3 }, grants: [spellGrant] },
    ])

    expect(result).toEqual([
      { grant: senseGrant, unlock: undefined },
      { grant: spellGrant, unlock: { level: 3 } },
    ])
  })
})

// ---------------------------------------------------------------------------
// getGrantGroupEffectiveUnlock
// ---------------------------------------------------------------------------

describe('getGrantGroupEffectiveUnlock', () => {
  const senseGrant = { id: 'sense-52', kind: 'sense' as const, type: 'darkvision', range: 60 }

  it('returns the group unlock when present', () => {
    expect(getGrantGroupEffectiveUnlock({ unlock: { level: 5 }, grants: [senseGrant] })).toEqual({
      level: 5,
    })
  })

  it('falls back to parentUnlock for a default group', () => {
    expect(getGrantGroupEffectiveUnlock({ grants: [senseGrant] }, { level: 3 })).toEqual({
      level: 3,
    })
  })

  it('returns undefined for a default group with no parentUnlock', () => {
    expect(getGrantGroupEffectiveUnlock({ grants: [senseGrant] })).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// getUnlockedGrantsAtLevel
// ---------------------------------------------------------------------------

describe('getUnlockedGrantsAtLevel', () => {
  const senseGrant = { id: 'sense-53', kind: 'sense' as const, type: 'darkvision', range: 60 }
  const spellGrant3 = {
    id: 'spells-54',
    kind: 'spells' as const,
    ability: 'cha' as const,
    casting: {
      mode: 'free_cast' as const,
      limitedUse: {
        kind: 'uses',
        count: { kind: 'fixed', value: 1 },
        recovery: { minimumRest: 'long' },
      } as const,
    },
    spellIds: ['faerie-fire'],
  }
  const spellGrant5 = {
    id: 'spells-55',
    kind: 'spells' as const,
    ability: 'cha' as const,
    casting: {
      mode: 'free_cast' as const,
      limitedUse: {
        kind: 'uses',
        count: { kind: 'fixed', value: 1 },
        recovery: { minimumRest: 'long' },
      } as const,
    },
    spellIds: ['darkness'],
  }

  const groups = [
    { grants: [senseGrant] },
    { unlock: { level: 3 }, grants: [spellGrant3] },
    { unlock: { level: 5 }, grants: [spellGrant5] },
  ]

  it('returns default group grants when level >= parentLevel', () => {
    expect(getUnlockedGrantsAtLevel(groups, 1)).toEqual([senseGrant])
  })

  it('returns all grants up to and including the requested level', () => {
    expect(getUnlockedGrantsAtLevel(groups, 3)).toEqual([senseGrant, spellGrant3])
  })

  it('returns all grants when level >= highest unlock', () => {
    expect(getUnlockedGrantsAtLevel(groups, 5)).toEqual([senseGrant, spellGrant3, spellGrant5])
  })

  it('excludes grants from future unlock levels', () => {
    expect(getUnlockedGrantsAtLevel(groups, 4)).toEqual([senseGrant, spellGrant3])
  })

  it('uses parentLevel for default group comparison', () => {
    const result = getUnlockedGrantsAtLevel([{ grants: [senseGrant] }], 3, 5)
    expect(result).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// isGrantGroupsEligible
// ---------------------------------------------------------------------------

describe('isGrantGroupsEligible', () => {
  const senseGrant = { id: 'sense-56', kind: 'sense' as const, type: 'darkvision', range: 60 }
  const spellGrant = {
    id: 'spells-57',
    kind: 'spells' as const,
    ability: 'cha' as const,
    casting: { mode: 'free_cast' as const },
    spellIds: ['dancing-lights'],
  }

  it('accepts a single default group with one sense grant', () => {
    expect(isGrantGroupsEligible([{ grants: [senseGrant] }])).toBe(true)
  })

  it('accepts a single default group with one resistances grant', () => {
    expect(
      isGrantGroupsEligible([
        { grants: [{ id: 'resistances-58', kind: 'resistances', damageTypes: ['fire'] }] },
      ]),
    ).toBe(true)
  })

  it('accepts a single default group with one movement grant', () => {
    expect(
      isGrantGroupsEligible([
        {
          grants: [
            { id: 'movement-59', kind: 'movement', mode: 'walk', operation: 'increase', feet: 5 },
          ],
        },
      ]),
    ).toBe(true)
  })

  it('accepts a single default group with one languages grant', () => {
    expect(
      isGrantGroupsEligible([
        { grants: [{ id: 'languages-60', kind: 'languages', languageIds: ['elvish'] }] },
      ]),
    ).toBe(true)
  })

  it('rejects when there are multiple groups', () => {
    expect(
      isGrantGroupsEligible([
        { grants: [senseGrant] },
        { unlock: { level: 3 }, grants: [spellGrant] },
      ]),
    ).toBe(false)
  })

  it('rejects a group with an unlock (not default)', () => {
    expect(isGrantGroupsEligible([{ unlock: { level: 3 }, grants: [senseGrant] }])).toBe(false)
  })

  it('rejects a group with multiple grants', () => {
    expect(
      isGrantGroupsEligible([
        {
          grants: [
            senseGrant,
            { id: 'resistances-61', kind: 'resistances', damageTypes: ['fire'] },
          ],
        },
      ]),
    ).toBe(false)
  })

  it('rejects spells-only grant (not eligible kind)', () => {
    expect(isGrantGroupsEligible([{ grants: [spellGrant] }])).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// resolveGrantGroupsFromContent
// ---------------------------------------------------------------------------

describe('resolveGrantGroupsFromContent', () => {
  it('returns normalized grantGroups on custom content', () => {
    const groups = resolveGrantGroupsFromContent({
      kind: 'custom',
      grantGroups: [{ grants: [{ id: 'sense-62', kind: 'sense', type: 'darkvision', range: 60 }] }],
    })

    expect(groups).toEqual([
      { grants: [{ id: 'sense-62', kind: 'sense', type: 'darkvision', range: 60 }] },
    ])
  })

  it('returns an empty array when grantGroups is absent', () => {
    expect(resolveGrantGroupsFromContent({ kind: 'custom' })).toEqual([])
  })

  it('normalizes grant-kind traits from grantGroups', () => {
    const groups = resolveGrantGroupsFromContent({
      kind: 'grant',
      grantGroups: [{ grants: [{ id: 'sense-64', kind: 'sense', type: 'darkvision', range: 60 }] }],
    })

    expect(groups).toEqual([
      { grants: [{ id: 'sense-64', kind: 'sense', type: 'darkvision', range: 60 }] },
    ])
  })

  it('resolves class-feature-shaped content with parent unlock', () => {
    const groups = resolveGrantGroupsFromContent(
      {
        kind: 'custom',
        grantGroups: [
          {
            unlock: { level: 3 },
            grants: [
              {
                id: 'spells-66',
                kind: 'spells',
                ability: 'wis',
                availability: 'always_prepared',
                spellIds: ['speak-with-animals'],
              },
            ],
          },
        ],
      },
      { level: 1 },
    )

    expect(groups).toEqual([
      {
        unlock: { level: 3 },
        grants: [
          {
            id: 'spells-66',
            kind: 'spells',
            ability: 'wis',
            availability: 'always_prepared',
            spellIds: ['speak-with-animals'],
          },
        ],
      },
    ])
  })
})
