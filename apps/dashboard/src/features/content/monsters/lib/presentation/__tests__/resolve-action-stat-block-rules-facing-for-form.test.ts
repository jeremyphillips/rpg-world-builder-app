import {
  AREA_GEOMETRY_SHAPES,
  DEFAULT_SYSTEM_RULESET_ID,
  MONSTER_SECTION_KINDS,
  type MonsterActionSection,
  monsterSchema,
  monsterActionKindSchema,
  joinStatBlockProseDocument,
  type Monster,
  monsterActionSectionRows,
  savingThrowResolutionDraftSchema,
  systemDefaultArmorClassRules,
  buildSpellDisplayContext,
  resolveActionStatBlockRulesFacing,
} from '@rpg/contracts'
import { loadSeedEquipment } from '@rpg/catalog/equipment'
import { loadSeedMonsters } from '@rpg/catalog/monsters'
import { loadSeedSpells } from '@rpg/catalog/spells'
import { describe, expect, it } from 'vitest'

import { makeEquipment } from '@/test/fixtures/factories'
import { pickEquipment, pickMonster, pickSpell } from '@/test/fixtures/pick'

import { excludeSkeletonShortswordDraft } from '../../../../lib/customization/__tests__/b8-monster-availability-fixtures.lib'
import { catalogOverlaySeed } from '../../../../lib/customization/__tests__/pilot-form-ctx.lib'

import { resolveFacingWithFacts } from '../../../../facing/resolve-facing'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { buildMonsterDetailViewModel } from '../../read-model/monster-display'
import type { MonsterFormValues } from '../../form/monster-form-values'
import { normalizeMonsterFormValues } from '../../form/normalize-monster-form-values'

import { resolveActionStatBlockRulesFacingForForm } from '../resolve-action-stat-block-rules-facing-for-form'

function baseCtx(overrides: Partial<ContentFormCtx> = {}): ContentFormCtx {
  return {
    campaignId: 'camp',
    equipmentCatalogStatus: 'ready',
    spellCatalogStatus: 'ready',
    equipmentCatalogById: new Map(),
    spellCatalogById: new Map(),
    armorClassRules: systemDefaultArmorClassRules(),
    rulesetId: 'srd-cc-5.2.1',
    ...overrides,
  } as ContentFormCtx
}

function baseValues(overrides: Partial<MonsterFormValues> = {}): MonsterFormValues {
  return {
    ...pickMonster('hell-hound'),
    name: 'Test creature',
    challengeRating: '1',
    abilityScores: { str: 10, dex: 14, con: 10, int: 10, wis: 10, cha: 10 },
    actions: [],
    bonusActions: [],
    reactions: [],
    ...overrides,
  } as MonsterFormValues
}

function expectPublishedParity(
  monster: Monster,
  section: keyof Pick<Monster, 'actions' | 'bonusActions' | 'reactions' | 'legendaryActions'>,
  actionId: string,
  ctx: ContentFormCtx,
) {
  const preview = resolveActionStatBlockRulesFacingForForm({
    values: monster as unknown as MonsterFormValues,
    ctx,
    actionId,
    section,
  })
  if (preview.status !== 'ready') throw new Error(JSON.stringify(preview))

  const published = buildMonsterDetailViewModel({
    monster,
    creatureTypeLabel: 'Fiend',
    equipmentById: new Map(ctx.equipmentCatalogById),
    catalogState: ctx.equipmentCatalogStatus ?? 'pending',
    spellsById: ctx.spellCatalogById,
    spellCatalogStatus: ctx.spellCatalogStatus === 'ready' ? 'ready' : 'unavailable',
  })[section].find((row) => row.id === actionId)

  if (!published) throw new Error('Missing published action')
  expect(published).toMatchObject({
    identityName: preview.facing.identityName,
    descriptionHtml: preview.facing.descriptionHtml,
    rulesProse: preview.facing.rulesProse,
  })
  return published
}

describe('action-facing support by accepted kind', () => {
  const base = pickMonster('hell-hound')
  const supplemental = monsterSchema.parse({
    ...base,
    forms: {
      profileFormId: 'profile',
      trueForm: { kind: 'profile' },
      definedForms: [{ id: 'hound', name: 'Hound' }],
    },
    bonusActions: [
      { id: 'leap', kind: 'leap', name: 'Leap', distanceFeet: 30, movementFeet: 10 },
      { id: 'teleport', kind: 'teleport', name: 'Teleport', distanceFeet: 40 },
      { id: 'hide', kind: 'take-actions', name: 'Hide', standardActions: ['hide'] },
      { id: 'shape', kind: 'shape-shift', name: 'Shape Shift', equipment: 'unchanged' },
    ],
    legendaryActions: {
      uses: { normal: 3 },
      actions: [{ id: 'follow-up', kind: 'action-reference', actionIds: ['bite'] }],
    },
  })
  const monsters = [...loadSeedMonsters(DEFAULT_SYSTEM_RULESET_ID), supplemental]
  const ctx = baseCtx({
    equipmentCatalogById: new Map(
      loadSeedEquipment(DEFAULT_SYSTEM_RULESET_ID).map((equipment) => [equipment.id, equipment]),
    ),
    spellCatalogById: new Map(
      loadSeedSpells(DEFAULT_SYSTEM_RULESET_ID).map((spell) => [spell.id, spell]),
    ),
  })
  const sections = Object.keys(MONSTER_SECTION_KINDS) as MonsterActionSection[]
  const fixtures = new Map(
    monsters.flatMap((monster) =>
      sections.flatMap((section) =>
        monsterActionSectionRows<Parameters<typeof resolveActionStatBlockRulesFacing>[0]>(
          monster,
          section,
        )
          .filter((action) => action.available !== false)
          .map((action) => [action.kind, { monster, section, actionId: action.id }] as const),
      ),
    ),
  )

  it.each([...new Set(Object.values(MONSTER_SECTION_KINDS).flat())])(
    'matches draft and published facing for %s',
    (kind) => {
      const fixture = fixtures.get(monsterActionKindSchema.parse(kind))
      if (!fixture) throw new Error(`No accepted facing fixture for ${kind}`)
      const facing = expectPublishedParity(fixture.monster, fixture.section, fixture.actionId, ctx)
      expect(
        facing.rulesProse?.length || facing.descriptionHtml?.length || facing.attackLine?.length,
      ).toBeGreaterThan(0)
    },
  )
})

describe('resolveActionStatBlockRulesFacingForForm', () => {
  it('keeps authored Special Ability prose visible without campaign rules or catalogs', () => {
    const description = '<p>The creature roars.</p>'
    const outcome = resolveActionStatBlockRulesFacingForForm({
      values: baseValues({
        actions: [{ id: 'roar', kind: 'custom', name: 'Roar', description }],
      }),
      ctx: baseCtx({
        armorClassRules: undefined,
        rulesetId: undefined,
        equipmentCatalogStatus: 'error',
        spellCatalogStatus: 'error',
      }),
      actionId: 'roar',
      section: 'actions',
    })
    expect(outcome).toMatchObject({ status: 'ready', facing: { descriptionHtml: description } })
  })

  it('keeps generated bonus-action prose available during catalog failures', () => {
    const outcome = resolveActionStatBlockRulesFacingForForm({
      values: baseValues({
        bonusActions: [{ id: 'step', kind: 'teleport', name: 'Teleport', distanceFeet: 40 }],
      }),
      ctx: baseCtx({ equipmentCatalogStatus: 'error', spellCatalogStatus: 'error' }),
      actionId: 'step',
      section: 'bonusActions',
    })
    expect(outcome).toMatchObject({
      status: 'ready',
      facing: { descriptionHtml: expect.stringContaining('40 feet') },
    })
  })

  it('resolves spell previews from the spell catalog while campaign rules and equipment are unavailable', () => {
    const spell = pickSpell('fireball')
    const values = baseValues({
      actions: [
        {
          id: 'cast',
          kind: 'spell',
          name: 'Spellcasting',
          castingAbility: { kind: 'ability', ability: 'int' },
          spells: [{ spellId: spell.id }],
        },
      ],
    })
    const request = { values, actionId: 'cast', section: 'actions' } as const

    const ready = resolveActionStatBlockRulesFacingForForm({
      ...request,
      ctx: baseCtx({
        armorClassRules: undefined,
        rulesetId: undefined,
        equipmentCatalogStatus: 'error',
        spellCatalogById: new Map([[spell.id, spell]]),
      }),
    })
    expect(ready.status).toBe('ready')
    if (ready.status === 'ready') {
      const rules = joinStatBlockProseDocument(ready.facing.rulesProse ?? [])
      expect(rules).toMatch(/fireball/i)
      expect(rules).toContain('DC 10')
    }

    expect(
      resolveActionStatBlockRulesFacingForForm({
        ...request,
        ctx: baseCtx({ equipmentCatalogStatus: 'error', spellCatalogStatus: 'pending' }),
      }),
    ).toEqual({ status: 'unavailable', reason: { code: 'catalog-pending', catalog: 'spells' } })

    expect(
      resolveActionStatBlockRulesFacingForForm({
        ...request,
        ctx: baseCtx({ spellCatalogStatus: 'error' }),
      }),
    ).toEqual({ status: 'unavailable', reason: { code: 'catalog-error', catalog: 'spells' } })

    expect(
      resolveActionStatBlockRulesFacingForForm({
        ...request,
        ctx: baseCtx(),
      }),
    ).toEqual({ status: 'unavailable', reason: { code: 'missing-spell-reference' } })
  })

  it('preserves bonus-action spell usage and authored notes while equipment is unavailable', () => {
    const spell = pickSpell('fireball')
    const description = '<p>Supplemental text.</p>'
    const action = {
      id: 'cast',
      kind: 'spell',
      name: 'Spellcasting',
      castingAbility: { kind: 'ability', ability: 'int' },
      spells: [{ spellId: spell.id }],
      onceUntilNextTurn: true,
      description,
    } as const
    const monster = {
      ...pickMonster('hell-hound'),
      bonusActions: [{ ...action, spells: [...action.spells] }],
    }
    const published = expectPublishedParity(
      monster,
      'bonusActions',
      action.id,
      baseCtx({
        equipmentCatalogStatus: 'error',
        spellCatalogById: new Map([[spell.id, spell]]),
      }),
    )
    const rules = joinStatBlockProseDocument(published.rulesProse ?? [])
    expect(rules).toMatch(/fireball.*until the start of its next turn/is)
    expect(rules.match(/until the start of its next turn/g)).toHaveLength(1)
    expect(published.descriptionHtml).toBe(description)
  })

  it.each(['ready', 'pending', 'error'] as const)(
    'reports an empty spell selection as incomplete when the spell catalog is %s',
    (spellCatalogStatus) => {
      const outcome = resolveActionStatBlockRulesFacingForForm({
        values: baseValues({
          actions: [
            {
              id: 'cast',
              kind: 'spell',
              name: 'Spellcasting',
              castingAbility: { kind: 'ability', ability: 'int' },
              spells: [],
            },
          ],
        }),
        ctx: baseCtx({ spellCatalogStatus }),
        actionId: 'cast',
        section: 'actions',
      })
      expect(outcome).toEqual({
        status: 'incomplete',
        reason: { code: 'missing-spell-configuration' },
      })
    },
  )

  it('requires a direct shared casting source for a legendary spell invocation', () => {
    const spell = pickSpell('fireball')
    const description = '<p>Authored invocation notes.</p>'
    const source = {
      id: 'casting',
      name: 'Spellcasting',
      kind: 'spell' as const,
      castingAbility: { kind: 'ability' as const, ability: 'int' as const },
      spells: [{ spellId: spell.id, castAtLevel: 4 }],
    }
    const values = baseValues({
      actions: [source],
      legendaryActions: {
        uses: { normal: 3 },
        actions: [
          {
            id: 'invoke',
            kind: 'spell',
            name: 'Invoke',
            castingAbility: { kind: 'shared', entryId: source.id },
            spellInvocation: 'use-entry',
            description,
            spells: [{ spellId: spell.id }],
          },
        ],
      },
    })
    const request = {
      actionId: 'invoke',
      section: 'legendaryActions',
      ctx: baseCtx({ spellCatalogById: new Map([[spell.id, spell]]) }),
    } as const

    const ready = resolveActionStatBlockRulesFacingForForm({ ...request, values })
    expect(ready.status).toBe('ready')
    if (ready.status === 'ready') {
      const rules = joinStatBlockProseDocument(ready.facing.rulesProse ?? [])
      expect(rules).toContain(source.name)
      expect(rules).toMatch(/fireball/i)
    }

    expect(
      resolveActionStatBlockRulesFacingForForm({
        ...request,
        values: { ...values, actions: [] },
      }),
    ).toMatchObject({
      status: 'unavailable',
      reason: { code: 'missing-action-reference' },
      document: { blocks: [{ kind: 'richText', html: description }] },
    })
    const published = buildMonsterDetailViewModel({
      monster: { ...values, actions: [] } as unknown as Monster,
      creatureTypeLabel: 'Fiend',
      equipmentById: new Map(),
      catalogState: 'ready',
      spellsById: new Map([[spell.id, spell]]),
      spellCatalogStatus: 'ready',
    }).legendaryActions.find((row) => row.id === request.actionId)
    expect(published).toMatchObject({ descriptionHtml: description, rulesProse: undefined })
  })

  it.each(['natural-weapon', 'attack'] as const)(
    'preserves %s rules in draft and published detail during catalog failures',
    (kind) => {
      const attack = {
        id: 'claw',
        name: 'Claw',
        mode: 'melee',
        reach: 5,
        damageType: 'piercing',
        damage: { dice: { count: 1, faces: 6 } },
      } as const
      const action =
        kind === 'attack'
          ? {
              ...attack,
              kind,
              modes: ['melee' as const],
              bonusSource: {
                reference: { kind: 'ability', ability: 'str' },
                proficient: true,
              } as const,
            }
          : { ...attack, kind, properties: [] }
      const section = action.kind === 'attack' ? 'bonusActions' : 'actions'
      const monster = {
        ...pickMonster('hell-hound'),
        actions: action.kind === 'natural-weapon' ? [action] : [],
        bonusActions: action.kind === 'attack' ? [action] : [],
      }
      const request = {
        values: monster as unknown as MonsterFormValues,
        actionId: attack.id,
        section,
      } as const
      const ready = resolveActionStatBlockRulesFacingForForm({ ...request, ctx: baseCtx() })

      expect(ready).toMatchObject({
        status: 'ready',
        facing: { rulesProse: expect.any(Array) },
        attackProfile: expect.any(Object),
        attackLine: expect.any(Object),
      })
      expect(
        resolveFacingWithFacts({
          domain: 'monsterAction',
          source: 'draft',
          ...request,
          ctx: baseCtx(),
        }),
      ).toMatchObject({ resolution: { status: 'ready' }, attackProfile: expect.any(Object) })
      for (const equipmentCatalogStatus of ['pending', 'error'] as const) {
        const ctx = baseCtx({ equipmentCatalogStatus, spellCatalogStatus: 'error' })
        expect(resolveActionStatBlockRulesFacingForForm({ ...request, ctx })).toEqual(ready)
        expectPublishedParity(monster, section, attack.id, ctx)
      }
    },
  )

  it('resolves a natural-attack multiattack during unrelated catalog failures', () => {
    const monster = pickMonster('hell-hound')
    const values = baseValues({
      actions: monster.actions as unknown as MonsterFormValues['actions'],
    })
    const ctx = baseCtx({ equipmentCatalogStatus: 'error', spellCatalogStatus: 'error' })
    const request = { actionId: 'multiattack', section: 'actions', ctx } as const

    const published = expectPublishedParity(
      values as unknown as Monster,
      request.section,
      request.actionId,
      ctx,
    )
    expect(published.descriptionHtml).toContain('Bite')

    expect(
      resolveActionStatBlockRulesFacingForForm({
        ...request,
        values: { ...values, actions: values.actions?.filter((row) => row.kind === 'multiattack') },
      }),
    ).toEqual({ status: 'unavailable', reason: { code: 'missing-action-reference' } })
  })

  it('checks equipment only when a multiattack references a weapon', () => {
    const monster = pickMonster('kobold-warrior')
    const action = monster.actions.find((row) => row.kind === 'weapon')
    if (!action) throw new Error('Missing weapon fixture')

    const body: Monster = {
      ...monster,
      actions: [
        action,
        {
          id: 'combo',
          kind: 'multiattack',
          name: 'Multiattack',
          steps: [{ actionIds: [action.id], count: 2 }],
        },
      ],
    }
    const dagger = pickEquipment('dagger')
    const published = expectPublishedParity(
      body,
      'actions',
      'combo',
      baseCtx({
        equipmentCatalogById: new Map([[dagger.id, dagger]]),
        spellCatalogStatus: 'error',
      }),
    )
    expect(published.descriptionHtml).toMatch(/dagger/i)
    expect(
      resolveActionStatBlockRulesFacingForForm({
        values: body as unknown as MonsterFormValues,
        ctx: baseCtx({ equipmentCatalogStatus: 'pending', spellCatalogStatus: 'error' }),
        actionId: 'combo',
        section: 'actions',
      }),
    ).toEqual({ status: 'unavailable', reason: { code: 'catalog-pending', catalog: 'equipment' } })
    const missing = buildMonsterDetailViewModel({
      monster: body,
      creatureTypeLabel: 'Dragon',
      equipmentById: new Map(),
      catalogState: 'ready',
    }).actions.find((row) => row.id === 'combo')
    expect(missing).toMatchObject({ descriptionHtml: undefined })
  })

  it('uses the spell catalog for an explicit multiattack spell choice', () => {
    const spell = pickSpell('fireball')
    const values = baseValues({
      actions: [
        {
          id: 'cast',
          kind: 'spell',
          name: 'Spellcasting',
          castingAbility: { kind: 'ability', ability: 'int' },
          spells: [{ spellId: spell.id }],
        },
        {
          id: 'combo',
          kind: 'multiattack',
          name: 'Multiattack',
          steps: [{ kind: 'use', mode: 'single', actionId: 'cast', spellId: spell.id }],
        },
      ],
    })
    const request = { values, actionId: 'combo', section: 'actions' } as const

    expect(
      resolveActionStatBlockRulesFacingForForm({
        ...request,
        ctx: baseCtx({ equipmentCatalogStatus: 'error', spellCatalogStatus: 'pending' }),
      }),
    ).toEqual({ status: 'unavailable', reason: { code: 'catalog-pending', catalog: 'spells' } })

    expect(
      resolveActionStatBlockRulesFacingForForm({
        ...request,
        ctx: baseCtx({
          equipmentCatalogStatus: 'error',
          spellCatalogById: new Map([[spell.id, spell]]),
        }),
      }),
    ).toMatchObject({
      status: 'ready',
      facing: { descriptionHtml: expect.stringContaining('Fireball') },
    })
    expectPublishedParity(
      values as unknown as Monster,
      request.section,
      request.actionId,
      baseCtx({ equipmentCatalogStatus: 'error', spellCatalogById: new Map([[spell.id, spell]]) }),
    )
  })

  it('keeps primary multiattack prose when a pinned spell reference is missing', () => {
    const spell = pickSpell('fireball')
    const values = baseValues({
      actions: [
        {
          id: 'bite',
          kind: 'natural-weapon',
          name: 'Bite',
          mode: 'melee',
          damageType: 'piercing',
          damage: { dice: { count: 1, faces: 8 } },
        },
        {
          id: 'cast',
          kind: 'spell',
          name: 'Spellcasting',
          castingAbility: { kind: 'ability', ability: 'int' },
          spells: [{ spellId: spell.id }],
        },
        {
          id: 'combo',
          kind: 'multiattack',
          name: 'Multiattack',
          steps: [{ count: 1, actionIds: ['bite'] }],
          replacement: {
            count: 1,
            choices: [{ actionId: 'cast', spellId: 'missing-spell-id' }],
          },
        },
      ],
    })
    const outcome = resolveActionStatBlockRulesFacingForForm({
      values,
      actionId: 'combo',
      section: 'actions',
      ctx: baseCtx({ spellCatalogById: new Map([[spell.id, spell]]) }),
    })
    expect(outcome).toMatchObject({
      status: 'unavailable',
      reason: { code: 'missing-spell-reference' },
    })
    if (outcome.status === 'unavailable' && outcome.document) {
      const html = outcome.document.blocks
        .filter((block) => block.kind === 'richText')
        .map((block) => block.html)
        .join('')
      expect(html).toMatch(/makes one bite attack/i)
    }
  })

  it('keeps primary multiattack prose when a later action reference is missing', () => {
    const values = baseValues({
      actions: [
        {
          id: 'bite',
          kind: 'natural-weapon',
          name: 'Bite',
          mode: 'melee',
          damageType: 'piercing',
          damage: { dice: { count: 1, faces: 8 } },
        },
        {
          id: 'combo',
          kind: 'multiattack',
          name: 'Multiattack',
          steps: [
            { count: 1, actionIds: ['bite'] },
            { count: 1, actionIds: ['missing'] },
          ],
        },
      ],
    })
    const outcome = resolveActionStatBlockRulesFacingForForm({
      values,
      actionId: 'combo',
      section: 'actions',
      ctx: baseCtx(),
    })
    expect(outcome).toMatchObject({
      status: 'unavailable',
      reason: { code: 'missing-action-reference' },
    })
    if (outcome.status === 'unavailable' && outcome.document) {
      const html = outcome.document.blocks
        .filter((block) => block.kind === 'richText')
        .map((block) => block.html)
        .join('')
      expect(html).toMatch(/makes one bite attack/i)
      expect(html).not.toMatch(/authored/i)
    }
  })

  it('resolves a saving throw from a shared casting ability without either catalog', () => {
    const breath = pickMonster('hell-hound').actions.find((row) => row.kind === 'save')
    if (!breath) throw new Error('Missing saving throw fixture')
    const action = {
      ...breath,
      resolution: savingThrowResolutionDraftSchema.parse({
        ...breath.resolution,
        method: {
          ...breath.resolution?.method,
          dcSource: {
            kind: 'ability' as const,
            reference: { kind: 'shared' as const, entryId: 'casting' },
            proficient: true,
          },
        },
      }),
    }
    const values = baseValues({
      actions: [
        action,
        {
          id: 'casting',
          kind: 'spell',
          name: 'Spellcasting',
          castingAbility: { kind: 'ability', ability: 'dex' },
          spells: [],
        },
      ] as MonsterFormValues['actions'],
    })
    const request = {
      actionId: action.id,
      section: 'actions',
      ctx: baseCtx({ equipmentCatalogStatus: 'error', spellCatalogStatus: 'error' }),
    } as const

    const ready = resolveActionStatBlockRulesFacingForForm({ ...request, values })
    expect(ready.status).toBe('ready')
    if (ready.status === 'ready') {
      expect(joinStatBlockProseDocument(ready.facing.rulesProse ?? [])).toContain('DC 12')
    }

    expect(
      resolveActionStatBlockRulesFacingForForm({
        ...request,
        values: { ...values, actions: [action] },
      }),
    ).toEqual({ status: 'unavailable', reason: { code: 'missing-action-reference' } })
  })

  it('shows special rules text without prose saving throws during catalog failures', () => {
    const outcome = resolveActionStatBlockRulesFacingForForm({
      values: baseValues({
        actions: [
          {
            id: 'roar',
            kind: 'custom',
            name: 'Roar',
            description: '<p>Each creature nearby must save or become Frightened.</p>',
          },
        ],
      }),
      ctx: baseCtx({ equipmentCatalogStatus: 'error', spellCatalogStatus: 'error' }),
      actionId: 'roar',
      section: 'actions',
    })
    expect(outcome.status).toBe('ready')
    if (outcome.status === 'ready') {
      expect(outcome.facing.descriptionHtml).toContain('Frightened')
      expect(outcome.facing.rulesProse).toBeUndefined()
    }
  })

  it.each([
    ['hell-hound', 'actions', 'fire-breath'],
    ['hell-hound', 'bonusActions', 'test-teleport'],
    ['knight', 'reactions', 'parry'],
    ['lich', 'legendaryActions', 'disrupt-life'],
  ] as const)(
    'keeps %s %s draft and published rules aligned during catalog failures',
    (slug, section, id) => {
      const monster = pickMonster(slug)
      const body =
        section === 'bonusActions'
          ? {
              ...monster,
              bonusActions: [{ kind: 'teleport' as const, id, name: 'Teleport', distanceFeet: 40 }],
            }
          : monster
      const action = monsterActionSectionRows<
        Parameters<typeof resolveActionStatBlockRulesFacing>[0]
      >(body, section).find((row) => row.id === id)
      if (!action) throw new Error('Missing section parity fixture')
      const published = resolveActionStatBlockRulesFacing(
        action,
        section,
        null,
        'error',
        buildSpellDisplayContext({
          monster: body,
          catalogState: 'error',
          equipmentById: new Map(),
          magicPropertyProvider: () => undefined,
        }),
        new Map(),
      )
      const preview = resolveActionStatBlockRulesFacingForForm({
        values: body as unknown as MonsterFormValues,
        ctx: baseCtx({ equipmentCatalogStatus: 'error', spellCatalogStatus: 'error' }),
        actionId: id,
        section,
      })
      expect(preview).toMatchObject({ status: 'ready', facing: published })
    },
  )

  it('reports unsupported action kinds as invalid draft data', () => {
    const values = baseValues({
      actions: [{ id: 'unknown', kind: 'unsupported-kind' } as never],
    })
    expect(
      resolveActionStatBlockRulesFacingForForm({
        values,
        ctx: baseCtx(),
        actionId: 'unknown',
        section: 'actions',
      }),
    ).toEqual({ status: 'invalid', reason: { code: 'unsupported-kind' } })
  })

  it.each(['reactions', 'legendaryActions'] as const)(
    'preserves weapon reference rules in %s once equipment is ready',
    (section) => {
      const monster = pickMonster('kobold-warrior')
      const weapon = monster.actions.find((row) => row.kind === 'weapon')
      if (!weapon) throw new Error('Missing weapon fixture')
      const dagger = pickEquipment('dagger')
      const id = 'follow-up'
      const body: Monster = {
        ...monster,
        reactions: [{ id, kind: 'parry', name: 'Parry', acBonus: 2, followUpActionId: weapon.id }],
        legendaryActions: {
          uses: { normal: 3 },
          actions: [{ id, kind: 'action-reference', actionIds: [weapon.id] }],
        },
      }
      const published = expectPublishedParity(
        body,
        section,
        id,
        baseCtx({
          equipmentCatalogById: new Map([[dagger.id, dagger]]),
          spellCatalogStatus: 'error',
        }),
      )
      expect(published.descriptionHtml).toMatch(/dagger/i)
      const withoutSource: Monster = { ...body, actions: [] }
      const unavailableCases = [
        { body, status: 'pending', reason: { code: 'catalog-pending', catalog: 'equipment' } },
        { body, status: 'error', reason: { code: 'catalog-error', catalog: 'equipment' } },
        { body, status: 'ready', reason: { code: 'missing-equipment-reference' } },
        {
          body: withoutSource,
          status: 'ready',
          reason: { code: 'missing-action-reference' },
        },
      ] as const
      for (const unavailable of unavailableCases) {
        expect(
          resolveActionStatBlockRulesFacingForForm({
            values: unavailable.body as unknown as MonsterFormValues,
            ctx: baseCtx({ equipmentCatalogStatus: unavailable.status }),
            actionId: id,
            section,
          }),
        ).toEqual({ status: 'unavailable', reason: unavailable.reason })

        const detail = buildMonsterDetailViewModel({
          monster: unavailable.body,
          creatureTypeLabel: 'Dragon',
          equipmentById: new Map(),
          catalogState: unavailable.status,
        })[section].find((row) => row.id === id)
        expect(detail).toBeDefined()
        if (section === 'reactions') {
          expect(detail?.descriptionHtml).toContain('adds 2 to its AC')
          expect(detail?.descriptionHtml).not.toContain('On a miss')
        } else {
          expect(detail?.descriptionHtml).toBeUndefined()
        }
      }
    },
  )

  it('uses the published derived reference heading in the draft panel', () => {
    const source = {
      id: 'source',
      kind: 'custom',
      name: 'Roar',
      description: '<p>The creature roars.</p>',
    } as const
    const reaction = { id: 'reaction', kind: 'action-reference', actionIds: [source.id] } as const
    const values = baseValues({
      actions: [source],
      reactions: [{ ...reaction, actionIds: [...reaction.actionIds] }],
    })
    const published = buildMonsterDetailViewModel({
      monster: values as unknown as Monster,
      creatureTypeLabel: 'Fiend',
      equipmentById: new Map(),
      catalogState: 'ready',
    }).reactions[0]
    const { resolution } = resolveFacingWithFacts({
      domain: 'monsterAction',
      source: 'draft',
      values,
      ctx: baseCtx(),
      section: 'reactions',
      actionId: reaction.id,
    })
    expect(published?.name).toBe('Use Roar')
    expect(resolution).toMatchObject({ status: 'ready', document: { heading: published?.name } })
  })

  it('preserves published reaction notes when the referenced action is missing', () => {
    const monster = pickMonster('hell-hound')
    const description = '<p>Authored reaction notes.</p>'
    const detail = buildMonsterDetailViewModel({
      monster: {
        ...monster,
        reactions: [
          {
            id: 'reflex',
            kind: 'action-reference',
            actionIds: ['missing'],
            description,
            trigger: { text: 'The creature is hit.' },
          },
        ],
      },
      creatureTypeLabel: 'Fiend',
      equipmentById: new Map(),
      catalogState: 'ready',
    })
    expect(detail.reactions[0]?.descriptionHtml).toBe(description)
  })

  it('distinguishes weapon selection, equipment lifecycle, and missing references', () => {
    const monster = pickMonster('kobold-warrior')
    const action = monster.actions.find((row) => row.kind === 'weapon')
    if (!action) throw new Error('Missing weapon fixture')

    const request = {
      values: baseValues({ equipment: monster.equipment, actions: [action] }),
      actionId: action.id,
      section: 'actions',
    } as const
    const resolve = (overrides?: Partial<ContentFormCtx>) =>
      resolveActionStatBlockRulesFacingForForm({ ...request, ctx: baseCtx(overrides) })

    expect(resolve({ equipmentCatalogStatus: 'pending' })).toEqual({
      status: 'unavailable',
      reason: { code: 'catalog-pending', catalog: 'equipment' },
    })
    expect(resolve({ equipmentCatalogStatus: 'error' })).toEqual({
      status: 'unavailable',
      reason: { code: 'catalog-error', catalog: 'equipment' },
    })
    expect(resolve({ spellCatalogStatus: 'error' })).toEqual({
      status: 'unavailable',
      reason: { code: 'missing-equipment-reference' },
    })

    const dagger = pickEquipment('dagger')
    const ready = resolve({
      equipmentCatalogById: new Map([[dagger.id, dagger]]),
      spellCatalogStatus: 'error',
    })
    expect(ready).toMatchObject({ status: 'ready', facing: { rulesProse: expect.any(Array) } })
    expect(
      resolve({
        armorClassRules: undefined,
        rulesetId: undefined,
        equipmentCatalogById: new Map([[dagger.id, dagger]]),
        spellCatalogStatus: 'error',
      }),
    ).toEqual(ready)

    const values = baseValues({ actions: [{ ...action, equipmentEntryId: undefined }] })
    expect(
      resolveActionStatBlockRulesFacingForForm({ ...request, values, ctx: baseCtx() }),
    ).toEqual({
      status: 'incomplete',
      reason: { code: 'missing-attack-input', field: 'equipment' },
    })
  })

  it('reports missing damage from the selected section when another section shares its id', () => {
    const actionId = 'shared-id'
    const values = baseValues({
      actions: [{ id: actionId, kind: 'custom', name: 'Roar', description: '<p>Roar.</p>' }],
      bonusActions: [
        {
          id: actionId,
          kind: 'attack',
          name: 'Scratch',
          modes: ['melee'],
          bonusSource: { reference: { kind: 'ability', ability: 'str' }, proficient: true },
          reach: 5,
        },
      ],
    })
    expect(
      resolveActionStatBlockRulesFacingForForm({
        values,
        ctx: baseCtx(),
        actionId,
        section: 'bonusActions',
      }),
    ).toEqual({ status: 'incomplete', reason: { code: 'missing-attack-input', field: 'damage' } })
  })

  it('resolves rules for an unavailable selected weapon from the full section draft', () => {
    const catalog = pickMonster('skeleton')
    const excluded = excludeSkeletonShortswordDraft(
      catalogOverlaySeed(catalog as unknown as Record<string, unknown>),
    )
    const shortswordEquipment = makeEquipment({
      id: 'srd-cc-5.2.1:shortsword',
      kind: 'weapon',
      name: 'Shortsword',
      damage: { dice: { count: 1, faces: 6 } },
      damageType: 'piercing',
    })
    const ctx = baseCtx({
      equipmentCatalogById: new Map([[shortswordEquipment.id, shortswordEquipment]]),
    })
    const values = excluded as unknown as MonsterFormValues
    const resolveDamage = (damage: Record<string, unknown>) =>
      resolveActionStatBlockRulesFacingForForm({
        values: {
          ...values,
          actions: values.actions?.map((action) =>
            action.id === 'shortsword' ? { ...action, damage } : action,
          ) as MonsterFormValues['actions'],
        },
        ctx,
        actionId: 'shortsword',
        section: 'actions',
      })
    const catalogDamage = resolveDamage({})
    expect(catalogDamage.status).toBe('ready')
    if (catalogDamage.status === 'ready') {
      const text = joinStatBlockProseDocument(catalogDamage.facing.rulesProse ?? [])
      expect(text).toMatch(/Melee Attack Roll/i)
      expect(text).toMatch(/\(1d6\) Piercing damage/i)
    }
    expect(resolveDamage({ dice: { count: 2 } })).toMatchObject({
      status: 'incomplete',
      reason: { code: 'missing-attack-input', field: 'damage' },
    })
    const override = resolveDamage({ dice: { count: 2, faces: 8 } })
    expect(override.status).toBe('ready')
    if (override.status === 'ready') {
      expect(joinStatBlockProseDocument(override.facing.rulesProse ?? [])).toMatch(
        /\(2d8\) Piercing damage/i,
      )
    }
    const published = buildMonsterDetailViewModel({
      monster: excluded as unknown as Monster,
      creatureTypeLabel: 'Undead',
      equipmentById: new Map(ctx.equipmentCatalogById ?? []),
      catalogState: 'ready',
    })
    expect(published.actions.some((row) => row.id === 'shortsword')).toBe(false)
  })

  it('keeps multiattack dependency resolution on full draft actions when a referenced weapon is unavailable', () => {
    const monster = pickMonster('kobold-warrior')
    const weapon = monster.actions.find((row) => row.kind === 'weapon')
    if (!weapon) throw new Error('Missing weapon fixture')
    const dagger = pickEquipment('dagger')
    const body: Monster = {
      ...monster,
      actions: [
        { ...weapon, available: false, damage: {} },
        {
          id: 'combo',
          kind: 'multiattack',
          name: 'Multiattack',
          steps: [{ actionIds: [weapon.id], count: 2 }],
        },
      ],
    }
    const ctx = baseCtx({ equipmentCatalogById: new Map([[dagger.id, dagger]]) })
    const unavailableWeaponPreview = resolveActionStatBlockRulesFacingForForm({
      values: body as unknown as MonsterFormValues,
      ctx,
      actionId: weapon.id,
      section: 'actions',
    })
    expect(unavailableWeaponPreview.status).toBe('ready')

    const multiattackPreview = resolveActionStatBlockRulesFacingForForm({
      values: body as unknown as MonsterFormValues,
      ctx,
      actionId: 'combo',
      section: 'actions',
    })
    expect(multiattackPreview.status).toBe('ready')
    if (multiattackPreview.status === 'ready') {
      expect(multiattackPreview.facing.descriptionHtml).toMatch(/dagger/i)
    }
    const detail = buildMonsterDetailViewModel({
      monster: body,
      creatureTypeLabel: 'Dragon',
      equipmentById: new Map(ctx.equipmentCatalogById ?? []),
      catalogState: 'ready',
    })
    expect(detail.actions.some((row) => row.id === weapon.id)).toBe(false)
    expect(detail.actions.some((row) => row.id === 'combo')).toBe(true)
  })

  it('keeps a finished attack ready when a sibling attack has no damage', () => {
    const monster = pickMonster('hell-hound')
    const values = normalizeMonsterFormValues(
      {
        ...monster,
        actions: [
          ...(monster.actions ?? []),
          {
            id: 'unfinished',
            kind: 'attack',
            name: 'Scratch',
            bonusSource: { reference: { kind: 'ability', ability: 'str' }, proficient: true },
            modes: ['melee'],
            reach: 5,
          },
        ],
      } as unknown as MonsterFormValues,
      { intent: 'draft', mode: 'create', armorClassRules: systemDefaultArmorClassRules() },
    ) as MonsterFormValues
    const bite = (values.actions ?? []).find((row) => row.id === 'bite')
    expect(bite).toBeTruthy()
    const outcome = resolveActionStatBlockRulesFacingForForm({
      values,
      ctx: baseCtx(),
      actionId: bite!.id,
      section: 'actions',
    })
    expect(
      resolveActionStatBlockRulesFacingForForm({
        values,
        ctx: baseCtx({ equipmentCatalogStatus: 'error', spellCatalogStatus: 'error' }),
        actionId: 'unfinished',
        section: 'actions',
      }),
    ).toEqual({
      status: 'incomplete',
      reason: { code: 'missing-attack-input', field: 'damage' },
    })
    expect(outcome.status).toBe('ready')
    if (outcome.status === 'ready') {
      expect(joinStatBlockProseDocument(outcome.facing.rulesProse ?? [])).toContain(
        'Melee Attack Roll',
      )
    }
  })
})

function saveValues(areaOfEffect: unknown): MonsterFormValues {
  return baseValues({
    actions: [
      {
        id: 'breath',
        kind: 'save',
        name: 'Fire Breath',
        resolution: savingThrowResolutionDraftSchema.parse({
          selectionMode: 'self',
          method: {
            kind: 'saving-throw',
            ability: 'dex',
            dcSource: { kind: 'ability', ability: 'dex', proficient: true },
          },
          areaOfEffect,
          effects: [],
          outcomes: [
            { result: 'failed-save', effects: [] },
            { result: 'successful-save', effects: [] },
          ],
        }),
      },
    ],
  })
}

function savePreviewText(areaOfEffect: unknown): string {
  const outcome = resolveActionStatBlockRulesFacingForForm({
    values: saveValues(areaOfEffect),
    ctx: baseCtx(),
    actionId: 'breath',
    section: 'actions',
  })
  expect(outcome.status).toBe('ready')
  if (outcome.status !== 'ready') return ''
  return joinStatBlockProseDocument(outcome.facing.rulesProse ?? [])
}

describe('save action area preview', () => {
  it('keeps the save sentence when a shape has no dimensions', () => {
    for (const shape of AREA_GEOMETRY_SHAPES) {
      const prose = savePreviewText({ shape })
      expect(prose).toMatch(/Saving Throw/)
      expect(prose).not.toMatch(/-foot/)
    }
  })

  it('keeps the save sentence when a line or cylinder is missing one dimension', () => {
    expect(savePreviewText({ shape: 'line', length: { value: 30, unit: 'ft' } })).not.toMatch(
      /-foot/,
    )
    expect(savePreviewText({ shape: 'cylinder', radius: { value: 10, unit: 'ft' } })).not.toMatch(
      /Cylinder/,
    )
  })

  it('includes the area phrase once every dimension is present', () => {
    expect(savePreviewText({ shape: 'sphere', radius: { value: 20, unit: 'ft' } })).toMatch(
      /20-foot/,
    )
    expect(
      savePreviewText({
        shape: 'line',
        length: { value: 30, unit: 'ft' },
        width: { value: 5, unit: 'ft' },
      }),
    ).toMatch(/30-foot-long/)
  })
})
