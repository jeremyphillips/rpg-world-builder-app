import {
  contentTraitSchema,
  defineSenseTemplate,
  monsterTraitSchema,
  resolvedDisplayNameName,
  type FacingResolution,
} from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { traitToFormRow } from '../../../species/lib/species-trait-form-values'
import { monsterFormTestValues } from '../../../monsters/lib/form/__tests__/fixtures/monster-form-test-values'
import { normalizeMonsterFormValues } from '../../../monsters/lib/form/normalize-monster-form-values'
import type { MonsterFormValues } from '../../../monsters/lib/form/monster-form-values'

import {
  monsterTraitFacingHost,
  resolveMonsterTraitDraftFacing,
  resolveMonsterTraitPersistedFacing,
  resolveSpeciesTraitDraftFacing,
  resolveTraitPersistedFacing,
} from './resolve-trait-facing'

describe('resolveTraitPersistedFacing', () => {
  it('returns incomplete for empty custom traits on the species host after catalog check', () => {
    const resolution = resolveTraitPersistedFacing(
      {
        kind: 'custom',
        id: 'marker',
        name: 'Marker',
        description: '',
      },
      { host: 'species' },
    )
    expect(resolution.status).toBe('incomplete')
    if (resolution.status !== 'incomplete') return
    expect(resolution.reason).toEqual({ code: 'missing-rules-text' })
    expect(resolution.document?.heading).toBe('Marker')
  })

  it('returns ready custom trait text from stored description', () => {
    const resolution = resolveTraitPersistedFacing(
      {
        kind: 'custom',
        id: 'rage',
        name: 'Rage',
        description: '<p>Enter a frenzy.</p>',
      },
      { host: 'species' },
    )
    expect(resolution.status).toBe('ready')
    if (resolution.status !== 'ready') return
    expect(resolution.document.heading).toBe('Rage')
    expect(resolvedDisplayNameName(resolution.document.identity)).toBe('Rage')
    expect(resolution.document.blocks).toEqual([
      { kind: 'richText', html: '<p>Enter a frenzy.</p>' },
    ])
  })

  it('resolves grant sense traits as a rules block', () => {
    const resolution = resolveTraitPersistedFacing(
      {
        kind: 'grant',
        id: 'darkvision',
        grantGroups: [
          {
            level: 1,
            grants: [{ kind: 'sense', type: 'darkvision', range: 60 }],
          },
        ],
      } as never,
      { host: 'species' },
    )
    expect(resolution.status).toBe('ready')
    if (resolution.status !== 'ready') return
    expect(resolution.document.heading).toMatch(/Darkvision/i)
    expect(resolution.document.blocks).toEqual([
      {
        kind: 'rules',
        document: [[{ kind: 'text', value: 'You have Darkvision with a range of 60 feet.' }]],
      },
    ])
  })

  it('composes sense template rules once and appends details as rich text', () => {
    const trait = contentTraitSchema.parse({
      kind: 'template',
      id: 'darkvision',
      templateId: defineSenseTemplate('darkvision'),
      config: { range: 120 },
      details: '<p>Extra author notes.</p>',
    })
    const resolution = resolveTraitPersistedFacing(trait, { host: 'species' })
    expect(resolution.status).toBe('ready')
    if (resolution.status !== 'ready') return
    expect(resolution.document.blocks).toEqual([
      {
        kind: 'rules',
        document: [[{ kind: 'text', value: 'You have Darkvision with a range of 120 feet.' }]],
      },
      { kind: 'richText', html: '<p>Extra author notes.</p>' },
    ])
  })
})

describe('sense facing parity', () => {
  it('matches draft preview to persisted sense template facing', () => {
    const trait = contentTraitSchema.parse({
      kind: 'template',
      id: 'darkvision',
      templateId: defineSenseTemplate('darkvision'),
      config: { range: 120 },
    })
    const row = { ...traitToFormRow(trait), id: trait.id }
    expect(resolveSpeciesTraitDraftFacing(row)).toEqual(
      resolveTraitPersistedFacing(trait, { host: 'species' }),
    )
  })
})

describe('resolveSpeciesTraitDraftFacing', () => {
  it('previews save traits with symbolic DC formulas', () => {
    const resolution = resolveSpeciesTraitDraftFacing({
      id: 'breath',
      kind: 'save',
      name: 'Breath',
      grantGroups: [],
      overrideDisplay: false,
      available: true,
      resolution: {
        selectionMode: 'targets',
        target: { count: 1, kind: 'creature', proximity: { kind: 'reach' } },
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'con' },
            proficient: true,
          },
        },
        effects: [
          {
            id: 'd1',
            kind: 'damage',
            roll: { dice: { count: 1, faces: 6 } },
            damageType: 'fire',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'd1', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'd1', amount: 'half' }],
          },
        ],
      },
    })
    expect(resolution.status).toBe('ready')
    if (resolution.status !== 'ready') return
    const rules = resolution.document.blocks.find((block) => block.kind === 'rules')
    expect(JSON.stringify(rules)).toContain('8 + CON mod + PB')
  })

  it('returns inapplicable for custom rows', () => {
    expect(
      resolveSpeciesTraitDraftFacing({
        id: 't1',
        kind: 'custom',
        name: 'Lucky',
        description: '',
        grantGroups: [],
        overrideDisplay: false,
        available: true,
      }),
    ).toEqual({ status: 'inapplicable' })
  })
})

describe('legendary resistance heading parity', () => {
  it('matches species and monster composer titles for the same config', () => {
    const row = {
      id: 'lr',
      kind: 'template' as const,
      templateId: 'legendary-resistance',
      config: { uses: { normal: 3 } },
    }
    const species = resolveSpeciesTraitDraftFacing({
      ...row,
      grantGroups: [],
      overrideDisplay: false,
      available: true,
    })
    const monster = resolveMonsterTraitDraftFacing({
      row,
      monster: {
        name: 'Lich',
        lair: { enabled: false },
        forms: { profileFormId: 'true', trueForm: { kind: 'profile' }, definedForms: [] },
        movement: [{ mode: 'walk', feet: 30 }],
      },
    })
    expect(species.status).toBe('ready')
    expect(monster.status).toBe('ready')
    if (species.status !== 'ready' || monster.status !== 'ready') return
    expect(species.document.heading).toBe(monster.document.heading)
    expect(species.document.heading).toBe('Legendary Resistance (3/Day)')
    expect(resolvedDisplayNameName(species.document.identity)).toBe('Legendary Resistance')
  })
})

const monsterFacingHost: Pick<
  MonsterFormValues,
  'name' | 'lair' | 'forms' | 'movement' | 'movementAlternative'
> = {
  name: 'Owl',
  movement: [{ mode: 'walk', feet: 30 }],
}

function asMonsterTraitFormRow(row: unknown): MonsterFormValues['traits'][number] {
  return row as MonsterFormValues['traits'][number]
}

function resolveMonsterTraitNormalizedFacing(
  row: unknown,
  host: typeof monsterFacingHost,
): FacingResolution {
  const candidate = row as { kind?: string }
  if (candidate.kind === 'save') {
    const trait = monsterTraitSchema.parse(row)
    if ((trait as { kind?: string }).kind === 'save') {
      return resolveTraitPersistedFacing(
        trait as Parameters<typeof resolveTraitPersistedFacing>[0],
        monsterTraitFacingHost({ monster: host }),
      )
    }
  }
  const traitRow = asMonsterTraitFormRow(row)
  return resolveMonsterTraitPersistedFacing({ trait: traitRow, monster: host })
}

function expectMonsterTraitDraftPersistedFacingParity(
  row: unknown,
  host: typeof monsterFacingHost = monsterFacingHost,
) {
  const traitRow = asMonsterTraitFormRow(row)
  const values = monsterFormTestValues({
    name: host.name,
    traits: [traitRow],
  })
  const saved = normalizeMonsterFormValues(values, { intent: 'publish', mode: 'create' })
  const draft = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
  expect(draft.traits).toEqual(saved.traits)
  const preview = resolveMonsterTraitDraftFacing({ row: traitRow, monster: host })
  const savedTraits = saved.traits as MonsterFormValues['traits'] | undefined
  const persistedRow = savedTraits?.[0]
  if (!persistedRow) throw new Error('Expected a normalized trait row')
  const persisted = resolveMonsterTraitNormalizedFacing(persistedRow, host)
  expect(preview).toEqual(persisted)
}

const portableSaveTraitRow = {
  id: 'shock',
  kind: 'save',
  name: 'Shock',
  resolution: {
    selectionMode: 'self',
    areaOfEffect: { shape: 'emanation', radius: { value: 10, unit: 'ft' } },
    method: {
      kind: 'saving-throw',
      ability: 'con',
      dcSource: { kind: 'fixed', dc: 12, proficient: true },
    },
    effects: [
      {
        id: 'damage',
        kind: 'damage',
        roll: { dice: { count: 1, faces: 6 } },
        damageType: 'lightning',
      },
      { id: 'unlinked', kind: 'damage' },
    ],
    outcomes: [
      {
        result: 'successful-save',
        effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'half' }],
      },
      {
        result: 'failed-save',
        effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'full' }],
      },
    ],
  },
} as const

const deathBurstTraitRow = {
  id: 'burst',
  definitionId: 'death-burst' as const,
  resolution: {
    selectionMode: 'self' as const,
    areaOfEffect: { shape: 'emanation' as const, radius: { value: 15, unit: 'ft' as const } },
    method: {
      kind: 'saving-throw' as const,
      ability: 'dex' as const,
      dcSource: { kind: 'fixed' as const, dc: 14 },
    },
    effects: [
      {
        id: 'fire',
        kind: 'damage' as const,
        roll: { dice: { count: 4, faces: 6 } },
        damageType: 'fire' as const,
      },
    ],
    outcomes: [
      {
        result: 'failed-save' as const,
        effects: [{ kind: 'effect-reference' as const, effectId: 'fire', amount: 'full' as const }],
      },
      {
        result: 'successful-save' as const,
        effects: [{ kind: 'effect-reference' as const, effectId: 'fire', amount: 'half' as const }],
      },
    ],
  },
} as const

const fearAuraTraitRow = {
  id: 'fear',
  definitionId: 'fear-aura' as const,
  emanationFeet: 10,
  method: {
    kind: 'saving-throw' as const,
    ability: 'wis' as const,
    dcSource: { kind: 'fixed' as const, dc: 13 },
  },
} as const

const stenchTraitRow = {
  id: 'stench',
  definitionId: 'stench' as const,
  radius: 10,
  successImmunity: false,
  method: {
    kind: 'saving-throw' as const,
    ability: 'con' as const,
    dcSource: { kind: 'fixed' as const, dc: 11 },
  },
} as const

describe('trait save support disposition facing parity', () => {
  it.each([
    ['portable save', portableSaveTraitRow],
    ['death burst', deathBurstTraitRow],
    ['fear aura', fearAuraTraitRow],
    ['stench', stenchTraitRow],
  ] as const)('keeps %s draft serialization aligned with persisted facing', (_label, row) => {
    expectMonsterTraitDraftPersistedFacingParity(row as MonsterFormValues['traits'][number])
  })
})

describe('locked-sentence monster trait draft lifecycle', () => {
  it('matches fear aura preview to persisted facing after draft and publish normalization', () => {
    const fearAura = fearAuraTraitRow as MonsterFormValues['traits'][number]
    expectMonsterTraitDraftPersistedFacingParity(fearAura)
    const preview = resolveMonsterTraitDraftFacing({
      row: fearAura,
      monster: monsterFacingHost,
    })
    expect(preview.status).toBe('ready')
    if (preview.status !== 'ready') return
    expect(JSON.stringify(preview.document.blocks)).toMatch(/Frightened/i)
    expect(JSON.stringify(preview.document.blocks)).toContain('DC 13')
  })

  it('matches stench preview to persisted facing after draft and publish normalization', () => {
    const stench = stenchTraitRow as MonsterFormValues['traits'][number]
    expectMonsterTraitDraftPersistedFacingParity(stench)
    const preview = resolveMonsterTraitDraftFacing({
      row: stench,
      monster: { ...monsterFacingHost, name: 'Hezrou' },
    })
    expect(preview.status).toBe('ready')
    if (preview.status !== 'ready') return
    expect(JSON.stringify(preview.document.blocks)).toMatch(/Poisoned/i)
    expect(JSON.stringify(preview.document.blocks)).not.toMatch(/immune to this creature's Stench/i)
  })

  it('keeps stench preview aligned when success immunity is toggled on', () => {
    const row = {
      ...stenchTraitRow,
      successImmunity: true,
    } as MonsterFormValues['traits'][number]
    expectMonsterTraitDraftPersistedFacingParity(row, { ...monsterFacingHost, name: 'Hezrou' })
    const preview = resolveMonsterTraitDraftFacing({
      row,
      monster: { ...monsterFacingHost, name: 'Hezrou' },
    })
    expect(preview.status).toBe('ready')
    if (preview.status !== 'ready') return
    expect(JSON.stringify(preview.document.blocks)).toMatch(/immune to this creature's Stench/i)
  })

  it('drops optional stench method on publish while preview stays aligned', () => {
    const { method: _method, ...withoutMethod } = stenchTraitRow
    const values = monsterFormTestValues({
      name: 'Hezrou',
      traits: [withoutMethod] as MonsterFormValues['traits'],
    })
    const saved = normalizeMonsterFormValues(values, { intent: 'publish', mode: 'create' })
    const draft = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    expect(draft.traits).toEqual(saved.traits)
    const host = { ...monsterFacingHost, name: 'Hezrou' }
    const savedTraits = saved.traits as MonsterFormValues['traits'] | undefined
    const persisted = resolveMonsterTraitNormalizedFacing(savedTraits?.[0], host)
    expect(
      resolveMonsterTraitDraftFacing({
        row: asMonsterTraitFormRow(withoutMethod),
        monster: host,
      }),
    ).toEqual(persisted)
    expect(persisted.status).toBe('ready')
  })
})

describe('resolveMonsterTraitDraftFacing', () => {
  it.each(['self', 'targets'] as const)(
    'matches stored and preview Save rules after unlinking damage in %s mode',
    (selectionMode) => {
      const row = {
        id: 'shock',
        kind: 'save',
        name: 'Shock',
        details: '<p>Only when cornered.</p>',
        resolution: {
          selectionMode,
          target: { kind: 'creature', count: 1, proximity: { kind: 'reach' } },
          areaOfEffect: { shape: 'emanation', radius: { value: 10, unit: 'ft' } },
          method: {
            kind: 'saving-throw',
            ability: 'con',
            dcSource: { kind: 'fixed', dc: 12, proficient: true },
          },
          effects: [
            {
              id: 'damage',
              kind: 'damage',
              roll: { dice: { count: 1, faces: 6 } },
              damageType: 'lightning',
            },
            { id: 'unlinked', kind: 'damage' },
          ],
          outcomes: [
            {
              result: 'successful-save',
              effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'half' }],
            },
            {
              result: 'failed-save',
              effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'full' }],
            },
          ],
        },
      }
      const values = monsterFormTestValues({
        name: monsterFacingHost.name,
        traits: [row] as MonsterFormValues['traits'],
      })
      const saved = normalizeMonsterFormValues(values, { intent: 'publish', mode: 'create' })
      const draft = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
      expect(draft.traits).toEqual(saved.traits)
      const [storedTrait] = saved.traits as unknown[]
      const trait = contentTraitSchema.parse(storedTrait)
      const persisted = resolveTraitPersistedFacing(
        trait,
        monsterTraitFacingHost({ monster: monsterFacingHost }),
      )
      expect(persisted.status).toBe('ready')
      expect(resolveMonsterTraitDraftFacing({ row, monster: monsterFacingHost })).toEqual(persisted)
    },
  )

  it('previews preset sentences in the shell panel', () => {
    const resolution = resolveMonsterTraitDraftFacing({
      row: { id: 'fly', definitionId: 'flyby' },
      monster: monsterFacingHost,
    })
    expect(resolution.status).toBe('ready')
    if (resolution.status !== 'ready') return
    expect(resolution.document.heading).toBe('Flyby')
    expect(resolution.document.blocks.some((block) => block.kind === 'rules')).toBe(true)
  })

  it('returns inapplicable for custom rows including empty description', () => {
    expect(
      resolveMonsterTraitDraftFacing({
        row: { id: 'notes', kind: 'custom', description: '' },
        monster: monsterFacingHost,
      }),
    ).toEqual({ status: 'inapplicable' })
  })

  it('returns invalid for a plain object with no draft member match', () => {
    expect(
      resolveMonsterTraitDraftFacing({
        row: { foo: 'bar' },
        monster: monsterFacingHost,
      }),
    ).toEqual({ status: 'invalid', reason: { code: 'unsupported-kind' } })
  })

  it('returns invalid for missing kind without normalizeContentTrait', () => {
    expect(
      resolveMonsterTraitDraftFacing({
        row: { id: 'orphan', name: 'Mystery', description: '<p>Text</p>' },
        monster: monsterFacingHost,
      }),
    ).toEqual({ status: 'invalid', reason: { code: 'unsupported-kind' } })
  })

  it('resolves template drafts with an incomplete template id', () => {
    const resolution = resolveMonsterTraitDraftFacing({
      row: { id: 'dv', kind: 'template', templateId: defineSenseTemplate('darkvision') },
      monster: monsterFacingHost,
    })
    expect(resolution.status).not.toBe('invalid')
    expect(resolution.status).not.toBe('inapplicable')
  })

  it('previews grapple damage when required fields are filled', () => {
    const row = {
      id: 'barbs',
      definitionId: 'grapple-damage',
      relationships: ['grappling', 'grappled-by'],
      damageRoll: { dice: { count: 2, faces: 6 } },
      damageTypeId: 'piercing',
    }
    const resolution = resolveMonsterTraitDraftFacing({ row, monster: monsterFacingHost })
    expect(resolution.status).toBe('ready')
    if (resolution.status !== 'ready') return
    const prose = resolution.document.blocks.find((block) => block.kind === 'rules')
    expect(prose).toBeDefined()
    expect(JSON.stringify(prose)).toContain('Piercing')
    expect(JSON.stringify(prose)).toContain('grappling')
  })

  it('stays incomplete for grapple damage until roll and damage type are configured', () => {
    const resolution = resolveMonsterTraitDraftFacing({
      row: {
        id: 'barbs',
        definitionId: 'grapple-damage',
        relationships: ['grappling', 'grappled-by'],
      },
      monster: monsterFacingHost,
    })
    expect(resolution).toEqual({ status: 'incomplete', reason: { code: 'incomplete-trait' } })
  })

  it('resolves numeric death burst DC from monster scores and challenge rating', () => {
    const row = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      resolution: {
        selectionMode: 'self' as const,
        areaOfEffect: { shape: 'emanation' as const, radius: { value: 30, unit: 'ft' as const } },
        method: {
          kind: 'saving-throw' as const,
          ability: 'dex' as const,
          dcSource: {
            kind: 'ability' as const,
            reference: { kind: 'ability' as const, ability: 'dex' as const },
            proficient: true,
          },
        },
        effects: [
          {
            id: 'fire',
            kind: 'damage' as const,
            roll: { dice: { count: 9, faces: 6 } },
            damageType: 'fire' as const,
          },
        ],
        outcomes: [
          {
            result: 'failed-save' as const,
            effects: [
              { kind: 'effect-reference' as const, effectId: 'fire', amount: 'full' as const },
            ],
          },
          {
            result: 'successful-save' as const,
            effects: [
              { kind: 'effect-reference' as const, effectId: 'fire', amount: 'half' as const },
            ],
          },
        ],
      },
    }
    const withoutScores = resolveMonsterTraitDraftFacing({
      row,
      monster: { ...monsterFacingHost, challengeRating: '10' },
    })
    const withScores = resolveMonsterTraitDraftFacing({
      row,
      monster: {
        ...monsterFacingHost,
        abilityScores: { con: 10, dex: 20, str: 10, int: 10, wis: 10, cha: 10 },
        challengeRating: '10',
      },
    })
    expect(withoutScores.status).toBe('ready')
    expect(withScores.status).toBe('ready')
    if (withoutScores.status !== 'ready' || withScores.status !== 'ready') return
    const withoutProse = JSON.stringify(withoutScores.document.blocks)
    const withProse = JSON.stringify(withScores.document.blocks)
    expect(withProse).toContain('DC 17')
    expect(withProse).not.toBe(withoutProse)
  })

  it('matches published save traits between persisted and draft facing on the monster host', () => {
    const row = portableSaveTraitRow as unknown as MonsterFormValues['traits'][number]
    const saved = normalizeMonsterFormValues(
      monsterFormTestValues({ name: monsterFacingHost.name, traits: [row] }),
      {
        intent: 'publish',
        mode: 'create',
      },
    )
    const [persistedTrait] = saved.traits as MonsterFormValues['traits']
    expect(persistedTrait).toBeDefined()
    const persisted = resolveMonsterTraitPersistedFacing({
      trait: persistedTrait!,
      monster: monsterFacingHost,
    })
    const draft = resolveMonsterTraitDraftFacing({
      row: persistedTrait,
      monster: monsterFacingHost,
    })
    expect(persisted).toEqual(draft)
    expect(persisted.status).toBe('ready')
  })

  it('rejects grapple rows when damage type is not a scalar string', () => {
    const resolution = resolveMonsterTraitDraftFacing({
      row: {
        id: 'barbs',
        definitionId: 'grapple-damage',
        relationships: ['grappling'],
        damageRoll: { dice: { count: 1, faces: 6 } },
        damageTypeId: ['piercing'],
      },
      monster: monsterFacingHost,
    })
    expect(resolution.status).toBe('invalid')
  })
})
