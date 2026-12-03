import {
  EQUIPMENT_MAGIC_PROPERTY_ISSUE_CODE,
  equipmentSchema,
  fieldValidationMessages,
  formatFieldMessage,
} from '@rpg/contracts'
import {
  collectTabbedFormResolverItems,
  groupIssuesForItemPrefix,
  makeFieldErrorMap,
} from '@rpg/ui/form'
import { collectIssueClaimReport } from '@rpg/ui/form/test-utils'
import { describe, expect, it } from 'vitest'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { MONSTER_CHALLENGE_HEADING } from '../monster-form-labels'
import { buildMonsterTabs } from '../monster-form-fields'
import { resolveMonsterFormSchema } from '../monster-form-schema'
import { normalizeMonsterFormValues } from '../normalize-monster-form-values'

const RULESET = 'srd-cc-5.2.1'
const onHitPropertyId = `${RULESET}:weapon-on-hit-effects`

const longsword = equipmentSchema.parse({
  id: `${RULESET}:longsword`,
  slug: 'longsword',
  rulesetId: RULESET,
  catalogLayer: 'system',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Longsword',
  description: '',
  cost: { amount: 15, currency: 'gp' },
  weight: { value: 3, unit: 'lb' },
  kind: 'weapon',
  category: 'martial',
  mode: 'melee',
  properties: ['finesse'],
  mastery: 'nick',
  damage: { dice: { count: 1, faces: 8 } },
  damageType: 'slashing',
})

const ctx = {
  rulesetId: RULESET,
  equipmentCatalogStatus: 'ready',
  skillCatalogStatus: 'ready',
  spellCatalogStatus: 'ready',
  equipmentCatalogById: new Map([[longsword.id, longsword]]),
  skillCatalogBySlug: new Map(),
  spellCatalogById: new Map(),
} as unknown as ContentFormCtx

const schema = resolveMonsterFormSchema(ctx, 'publish')
const errorMap = makeFieldErrorMap(collectTabbedFormResolverItems(buildMonsterTabs(ctx)))

const body = {
  name: 'Test',
  sizes: ['medium'],
  creatureType: 'humanoid',
  alignment: 'n',
  abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
  armorClass: {},
  hitPoints: { kind: 'hit-dice', count: 1 },
  movement: [{ mode: 'walk', feet: 30 }],
  senses: [{ type: 'darkvision', range: 60 }],
  communication: {},
  challengeRating: '1',
  proficiencies: { savingThrows: [], skills: [], languages: [], weapons: [] },
  defenses: {
    vulnerabilities: [],
    resistances: [],
    immunities: [],
    conditionImmunities: [],
  },
  equipment: [],
  traits: [],
  actions: [],
  bonusActions: [],
  reactions: [],
}

function publish(
  actions: unknown[],
  traits: unknown[] = body.traits,
  overrides: Record<string, unknown> = {},
) {
  return schema.safeParse({ ...body, actions, traits, ...overrides }, { error: errorMap })
}

function catalogIssueCodes(result: ReturnType<typeof publish>) {
  if (result.success) return []
  return result.error.issues
    .map((issue) => ('params' in issue ? issue.params?.code : undefined))
    .filter((code): code is string => typeof code === 'string')
}

function messages(result: ReturnType<typeof publish>) {
  if (result.success) return []
  return result.error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: formatFieldMessage(issue.message),
  }))
}

function messageAt(result: ReturnType<typeof publish>, path: string) {
  return messages(result).find((issue) => issue.path === path)?.message
}

describe('monster publish validation messages', () => {
  it('claims a missing challenge rating on the select', () => {
    const fields = collectTabbedFormResolverItems(buildMonsterTabs(ctx))
    const { challengeRating: _omitted, ...withoutRating } = body
    const claim = collectIssueClaimReport({
      schema,
      values: withoutRating,
      fields,
    }).find((entry) => entry.path === 'challengeRating')

    expect(claim).toMatchObject({
      targetRole: 'control',
      claim: { kind: 'field', target: 'challengeRating' },
    })
    expect(claim?.message).toBe(
      formatFieldMessage(
        fieldValidationMessages.requiredSelect({ label: MONSTER_CHALLENGE_HEADING }),
      ),
    )
  })

  it('names the missing control instead of the actions slot', () => {
    const result = publish([
      { id: 'spell', kind: 'spell', spells: [] },
      { id: 'special', kind: 'custom', name: 'Parry', description: '<p></p>' },
      { id: 'attack', kind: 'attack', name: 'Slash' },
      { id: 'weapon', kind: 'weapon', onHit: { effects: [] } },
      { id: 'multi', kind: 'multiattack', steps: [] },
      {
        id: 'step',
        kind: 'multiattack',
        name: 'Multiattack',
        steps: [{ count: 1, actionIds: [] }],
      },
      {
        id: 'save',
        kind: 'save',
        name: 'Breath',
        resolution: {
          method: {
            kind: 'saving-throw',
            ability: 'dex',
            dcSource: { kind: 'ability', ability: 'con', proficient: false },
          },
          effects: [
            {
              id: 'damage',
              kind: 'damage',
              roll: { dice: { count: 1, faces: 6 } },
              damageType: 'fire',
            },
          ],
          outcomes: [{ result: 'failed-save', effects: [] }],
        },
      },
    ])

    expect(messageAt(result, 'actions.0.castingAbility')).toBe('Required.')
    expect(messageAt(result, 'actions.0.spells')).toBe('Add at least one item.')
    expect(messageAt(result, 'actions.0.name')).toBe('Required.')
    expect(messageAt(result, 'actions.1.description')).toBe('Enter rules text or a saving throw.')
    expect(messageAt(result, 'actions.1.name')).toBeUndefined()
    expect(messageAt(result, 'actions.2.modes')).toBe('Required.')
    expect(messageAt(result, 'actions.2.bonusSource')).toBe('Required.')
    expect(messageAt(result, 'actions.2.damage')).toBe('Required.')
    expect(messageAt(result, 'actions.2.damageType')).toBe('Required.')
    expect(messageAt(result, 'actions.3.equipmentEntryId')).toBe('Required.')
    expect(messages(result).some((issue) => issue.path.startsWith('actions.3.onHit'))).toBe(false)
    expect(messageAt(result, 'actions.4.steps')).toBe('Add at least one item.')
    expect(messageAt(result, 'actions.5.steps.0.actionIds')).toBe('Add at least one item.')
    expect(messageAt(result, 'actions.6.resolution.selectionMode')).toBe(
      'Saving throw actions select an area from self or creatures in reach or at a distance.',
    )
    expect(messages(result).some((issue) => issue.message === 'actions is required.')).toBe(false)
    expect(messages(result).some((issue) => issue.path.endsWith('available'))).toBe(false)

    const attackIssues = messages(result).filter((issue) => issue.path.startsWith('actions.2.'))
    expect(
      groupIssuesForItemPrefix(
        attackIssues.map((issue) => ({
          path: issue.path,
          message: issue.message,
          severity: 'field' as const,
        })),
        'actions.2',
        'actions',
        2,
        [],
      ).totalCount,
    ).toBeGreaterThan(1)
  })

  it('keeps a partial on-hit row and an empty damage override', () => {
    const normalized = normalizeMonsterFormValues(
      {
        ...body,
        actions: [
          {
            id: 'bite',
            kind: 'natural-weapon',
            name: 'Bite',
            mode: 'melee',
            reach: 5,
            damage: { dice: { count: 1, faces: 6 } },
            damageType: 'piercing',
            onHit: {
              effects: [
                {},
                { kind: 'damage', damageType: 'fire', roll: { dice: { count: 1 } } },
                { kind: 'condition' },
                { kind: 'note', description: '   ' },
                {
                  kind: 'condition',
                  conditionId: 'prone',
                  damageType: 'fire',
                  roll: { dice: { count: 2, faces: 6 } },
                },
              ],
            },
          },
          {
            id: 'bow',
            kind: 'weapon',
            equipmentEntryId: 'bow',
            damage: {},
            onHit: { effects: [] },
          },
        ],
      } as never,
      { intent: 'publish' },
    )
    const actions = normalized.actions as Record<string, unknown>[]
    expect(actions[0]?.onHit).toEqual({
      effects: [
        { kind: 'damage', damageType: 'fire', roll: { dice: { count: 1 } } },
        { kind: 'condition' },
        { kind: 'note' },
        { kind: 'condition', conditionId: 'prone' },
      ],
    })
    expect(actions[1]?.onHit).toBeUndefined()
    expect(actions[1]?.damage).toEqual({})
  })

  it('rejects a typed melee attack that has no stored roll and allows omitted reach', () => {
    const result = publish([
      {
        id: 'slash',
        kind: 'attack',
        name: 'Slash',
        modes: ['melee'],
        damageType: 'slashing',
        bonusSource: { kind: 'ability', ability: 'str', proficient: true },
      },
    ])
    expect(messageAt(result, 'actions.0.damage')).toBe('Required.')
    expect(messageAt(result, 'actions.0.reach')).toBeUndefined()
    expect(messageAt(result, 'actions.0.damageType')).toBeUndefined()
  })

  it('publishes an unchecked proficiency and strips empty rules text', () => {
    const attack = publish([
      {
        id: 'atk',
        kind: 'attack',
        name: 'Slash',
        bonusSource: { kind: 'ability', ability: 'str', proficient: false },
        modes: ['melee'],
        reach: 5,
        damage: { dice: { count: 1, faces: 6 } },
        damageType: 'slashing',
      },
    ])
    expect(attack.success, JSON.stringify(messages(attack))).toBe(true)
    if (attack.success) {
      expect(attack.data.actions[0]).toMatchObject({
        bonusSource: { proficient: false },
      })
    }

    const special = publish([
      { id: 'note', kind: 'custom', name: 'Note', description: '<p>A real trick.</p>' },
    ])
    expect(special.success).toBe(true)

    const recharge = publish([
      {
        id: 'note',
        kind: 'custom',
        name: 'Note',
        description: '<p>A real trick.</p>',
        limitedUse: { kind: 'recharge', minRoll: 1 },
      },
    ])
    expect(messageAt(recharge, 'actions.0.limitedUse.minRoll')).toBe(
      'This field must be at least 2.',
    )
  })

  it('requires custom trait prose and keeps preset sentences on their own paths', () => {
    const traits = publish(
      [],
      [
        { id: 'custom', kind: 'custom', name: 'Custom', description: '<p><br></p>' },
        { id: 'light', definitionId: 'illumination' },
        {
          id: 'reek',
          definitionId: 'stench',
          method: {
            kind: 'saving-throw',
            ability: 'con',
            dcSource: { kind: 'fixed', dc: 0 },
          },
          radius: 5,
          successImmunity: false,
        },
        { id: 'mimic', definitionId: 'mimicry' },
        { id: 'elemental', definitionId: 'elemental-form' },
        {
          id: 'template',
          kind: 'template',
          templateId: 'legendary-resistance',
          config: { uses: {} },
        },
      ],
    )
    expect(messageAt(traits, 'traits.0.description')).toBe('Enter rules text or a saving throw.')
    expect(messageAt(traits, 'traits.1.radius')).toBe('Bright radius is required.')
    expect(messageAt(traits, 'traits.2.method.dcSource.dc')).toBe('Save DC must be at least 1.')
    expect(messageAt(traits, 'traits.3.sounds')).toBe('Choose which sounds it can mimic.')
    expect(messageAt(traits, 'traits.4.space')).toBe('Choose a space.')
    expect(messageAt(traits, 'traits.5.config.uses.normal')).toBe('Uses is required.')
    expect(messages(traits).some((issue) => issue.path.endsWith('available'))).toBe(false)
  })

  it('recognizes configurable on-hit magic properties through the catalog provider', () => {
    const recognized = publish([], body.traits, {
      equipment: [
        {
          entryId: 'sword',
          equipmentId: longsword.id,
          magical: true,
          magicProperties: [{ kind: 'preset', propertyId: onHitPropertyId }],
        },
      ],
    })
    expect(catalogIssueCodes(recognized)).not.toContain(
      EQUIPMENT_MAGIC_PROPERTY_ISSUE_CODE.unknownPreset,
    )
    expect(catalogIssueCodes(recognized)).toContain(
      EQUIPMENT_MAGIC_PROPERTY_ISSUE_CODE.invalidConfigurablePresetOnHit,
    )
    expect(recognized.success).toBe(false)
  })

  it('rejects empty, incomplete, and replacement on-hit payloads on configurable presets at publish', () => {
    const emptyEffects = publish([], body.traits, {
      equipment: [
        {
          entryId: 'sword',
          equipmentId: longsword.id,
          magical: true,
          magicProperties: [
            {
              kind: 'preset',
              propertyId: onHitPropertyId,
              onHit: { effects: [] },
            },
          ],
        },
      ],
    })
    expect(catalogIssueCodes(emptyEffects)).toContain(
      EQUIPMENT_MAGIC_PROPERTY_ISSUE_CODE.invalidConfigurablePresetOnHit,
    )

    const incomplete = publish([], body.traits, {
      equipment: [
        {
          entryId: 'sword',
          equipmentId: longsword.id,
          magical: true,
          magicProperties: [
            {
              kind: 'preset',
              propertyId: onHitPropertyId,
              onHit: {
                effects: [{ kind: 'damage', roll: { dice: { count: 1, faces: 6 } } }],
              },
            },
          ],
        },
      ],
    })
    expect(catalogIssueCodes(incomplete)).toContain(
      EQUIPMENT_MAGIC_PROPERTY_ISSUE_CODE.invalidConfigurablePresetOnHit,
    )

    const replacement = publish([], body.traits, {
      equipment: [
        {
          entryId: 'sword',
          equipmentId: longsword.id,
          magical: true,
          magicProperties: [
            {
              kind: 'preset',
              propertyId: onHitPropertyId,
              onHit: {
                effects: [
                  {
                    kind: 'condition',
                    conditionId: 'petrified',
                    replacesConditionId: 'restrained',
                  },
                ],
              },
            },
          ],
        },
      ],
    })
    expect(catalogIssueCodes(replacement)).toContain(
      EQUIPMENT_MAGIC_PROPERTY_ISSUE_CODE.invalidConfigurablePresetOnHit,
    )

    const complete = publish([], body.traits, {
      equipment: [
        {
          entryId: 'sword',
          equipmentId: longsword.id,
          magical: true,
          magicProperties: [
            {
              kind: 'preset',
              propertyId: onHitPropertyId,
              onHit: {
                effects: [
                  {
                    kind: 'damage',
                    roll: { dice: { count: 1, faces: 6 } },
                    damageType: 'fire',
                  },
                ],
              },
            },
          ],
        },
      ],
    })
    expect(complete.success, JSON.stringify(messages(complete))).toBe(true)
  })

  it('does not require a name for a derived weapon', () => {
    const result = publish([{ id: 'sword', kind: 'weapon', equipmentEntryId: 'sword' }])
    expect(messages(result).some((issue) => issue.path === 'actions.0.name')).toBe(false)
  })

  it('puts legendary uses on a two-digit row', () => {
    const actions = buildMonsterTabs(ctx).find((tab) => tab.id === 'actions')
    const group = actions?.fields.find(
      (field) => 'heading' in field && field.heading?.label === 'Legendary Actions',
    )
    const row =
      group && 'fields' in group
        ? group.fields.find((field) => 'kind' in field && field.kind === 'row')
        : undefined
    expect(row && 'fields' in row ? row.fields : []).toEqual([
      expect.objectContaining({
        name: 'legendaryActions.uses.normal',
        digits: 2,
        width: 'auto',
        control: 'stepper',
      }),
      expect.objectContaining({
        name: 'legendaryActions.uses.inLair',
        digits: 2,
        width: 'auto',
        control: 'stepper',
      }),
    ])
  })

  it('shows legendary uses when legendaryActions.actions is non-empty', () => {
    const actionsTab = buildMonsterTabs(ctx).find((tab) => tab.id === 'actions')
    const group = actionsTab?.fields.find(
      (field): field is Extract<typeof field, { kind: 'group' }> => {
        return (
          'kind' in field &&
          field.kind === 'group' &&
          'heading' in field &&
          field.heading != null &&
          'label' in field.heading &&
          field.heading.label === 'Legendary Actions'
        )
      },
    )
    expect(group && 'visibility' in group ? group.visibility : undefined).toEqual(
      expect.objectContaining({
        dependsOn: ['legendaryActions.actions'],
      }),
    )
    const visibleWhen =
      group && 'visibility' in group && group.visibility ? group.visibility.visibleWhen : undefined
    expect(visibleWhen).toBeTypeOf('function')
    if (!visibleWhen) return
    expect(visibleWhen({ 'legendaryActions.actions': [{ id: 'wing' }] })).toBe(true)
    expect(visibleWhen({ 'legendaryActions.actions': [] })).toBe(false)
    expect(visibleWhen({ legendaryActions: { actions: [{ id: 'wing' }] } })).toBe(false)
  })
})
