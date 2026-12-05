import { describe, expect, it } from 'vitest'
import { resolvedDisplayNameName } from '../../../../../primitives/identity/resolved-display-name'

import { savePresetPublishSchema } from '../action-preset-family-schemas'
import { parsePublishConfigForRegistration } from '../../../../preset-family/strict-registration-parse'
import { monsterActionSchema } from '../../../action'
import { resolveActionDisplayName } from '../../../../../runtime/monster/action/resolve-action-display-name'
import {
  BREATH_MECHANICAL_CLAUSE_MARKERS,
  BREATH_PRESET_SAVE_ABILITY,
  createRegisteredBreathSaveAction,
  getRegisteredBreathPreset,
  snapshotRegisteredBreathPresetFacing,
} from '../../../../../runtime/monster/__tests__/fixtures/save-breath-verification-fixtures'
import { RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID } from '../../../../lib/resolution/envelope/schema'
import {
  BREATH_PRESET_IDS,
  buildBreathPresetResolution,
  type BreathPresetId,
} from '../save-breath-initialization'

const BREATH_WEAPON_DC_SOURCE = {
  kind: 'ability',
  reference: { kind: 'ability', ability: 'con' },
  proficient: true,
} as const
const BREATH_WEAPON_RECHARGE = { kind: 'recharge', minRoll: 5 } as const

const DAMAGE_HALF_BREATH_PRESET_IDS = [
  'fire-breath',
  'lightning-breath',
  'acid-breath',
  'cold-breath',
  'poison-breath',
  'steam-breath',
] as const satisfies readonly BreathPresetId[]

describe('save breath initialization', () => {
  it.each(BREATH_PRESET_IDS)(
    'preset %s merges into publish-valid save preset config',
    (presetId) => {
      const resolution = buildBreathPresetResolution(presetId)
      parsePublishConfigForRegistration(
        savePresetPublishSchema,
        {
          resolution,
          limitedUse: BREATH_WEAPON_RECHARGE,
        },
        `breath preset ${presetId}`,
      )
    },
  )

  it.each(DAMAGE_HALF_BREATH_PRESET_IDS)(
    'preset %s uses the primary damage effect id',
    (presetId) => {
      const resolution = buildBreathPresetResolution(presetId)
      expect(resolution.effects[0]?.id).toBe(RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID)
      expect(
        resolution.outcomes.some(
          (row) =>
            row.result === 'successful-save' &&
            row.effects.some(
              (effect) =>
                effect.kind === 'effect-reference' &&
                effect.effectId === RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID,
            ),
        ),
      ).toBe(true)
    },
  )

  it('fire breath keeps dex save, 15-ft cone, and half damage on success', () => {
    const resolution = buildBreathPresetResolution('fire-breath')
    expect(resolution.method).toEqual({
      kind: 'saving-throw',
      ability: 'dex',
      dcSource: BREATH_WEAPON_DC_SOURCE,
    })
    expect(resolution.areaOfEffect).toEqual({
      shape: 'cone',
      length: { value: 15, unit: 'ft' },
    })
    expect(resolution.effects[0]).toMatchObject({
      kind: 'damage',
      damageType: 'fire',
      roll: { dice: { count: 1, faces: 6 } },
    })
    expect(resolution.outcomes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          result: 'successful-save',
          effects: [
            expect.objectContaining({
              kind: 'effect-reference',
              amount: 'half',
              effectId: RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID,
            }),
          ],
        }),
      ]),
    )
  })

  it('lightning breath uses a 60×5 line and 1d10 lightning for new acquisitions', () => {
    const resolution = buildBreathPresetResolution('lightning-breath')
    expect(resolution.method).toEqual({
      kind: 'saving-throw',
      ability: 'dex',
      dcSource: BREATH_WEAPON_DC_SOURCE,
    })
    expect(resolution.areaOfEffect).toEqual({
      shape: 'line',
      length: { value: 60, unit: 'ft' },
      width: { value: 5, unit: 'ft' },
    })
    expect(resolution.effects[0]).toMatchObject({
      damageType: 'lightning',
      roll: { dice: { count: 1, faces: 10 } },
    })
  })

  it('sleep breath preset config stays publish-valid with assignment supplemental description', () => {
    const resolution = buildBreathPresetResolution('sleep-breath')
    parsePublishConfigForRegistration(
      savePresetPublishSchema,
      {
        resolution,
        limitedUse: BREATH_WEAPON_RECHARGE,
        description:
          'Taking damage ends the effect on a target. As an action, an ally within 5 feet of a target can wake the target.',
      },
      'sleep breath with assignment description',
    )
  })

  it('steam breath adds failure-or-success underwater note', () => {
    const resolution = buildBreathPresetResolution('steam-breath')
    expect(resolution.outcomes.some((row) => row.result === 'failed-or-successful-save')).toBe(true)
  })

  it('petrifying and sleep breath expose meaningful repeat-save second failures', () => {
    for (const presetId of ['petrifying-breath', 'sleep-breath', 'paralyzing-breath'] as const) {
      const failed = buildBreathPresetResolution(presetId).outcomes.find(
        (row) => row.result === 'failed-save',
      )
      expect(failed?.repeatSave?.secondFailure.effects?.length).toBeGreaterThan(0)
    }
  })

  it('weakening breath uses occupant filtering and note-backed repeat cadence', () => {
    const resolution = buildBreathPresetResolution('weakening-breath')
    expect(resolution.occupantRequirements).toEqual([
      { kind: 'written', text: "that isn't currently affected by this breath" },
    ])
    const failed = resolution.outcomes.find((row) => row.result === 'failed-save')
    expect(failed?.repeatSave?.secondFailure.note).toContain('end of each of its turns')
  })
})

describe('registered breath preset verification matrix', () => {
  it.each(BREATH_PRESET_IDS)(
    'preset %s parses as publish-valid monster save action',
    (presetId) => {
      const action = createRegisteredBreathSaveAction(presetId)
      expect(action.kind).toBe('save')
      expect(monsterActionSchema.parse(action)).toEqual(action)
    },
  )

  it.each(BREATH_PRESET_IDS)(
    'preset %s resolves display name and recharge heading from registry label',
    (presetId) => {
      const registration = getRegisteredBreathPreset(presetId)
      const action = createRegisteredBreathSaveAction(presetId)
      expect(resolvedDisplayNameName(resolveActionDisplayName({ action }))).toBe(registration.label)
      expect(snapshotRegisteredBreathPresetFacing(presetId).heading).toBe(
        `${registration.label} (Recharge 5–6)`,
      )
    },
  )

  it.each(
    BREATH_PRESET_IDS.map((presetId) => [presetId, BREATH_PRESET_SAVE_ABILITY[presetId]] as const),
  )('preset %s uses %s target save ability independent of Con dc source', (presetId, ability) => {
    const resolution = buildBreathPresetResolution(presetId)
    const registration = getRegisteredBreathPreset(presetId)
    expect(resolution.method).toEqual({
      kind: 'saving-throw',
      ability,
      dcSource: BREATH_WEAPON_DC_SOURCE,
    })
    const method = registration.publishConfig.resolution as { method: { dcSource: unknown } }
    expect(method.method.dcSource).toEqual(BREATH_WEAPON_DC_SOURCE)
  })

  it('sleep breath keeps wake rules supplemental without duplicating mechanical clauses', () => {
    const { supplementalText, mechanicalBody } =
      snapshotRegisteredBreathPresetFacing('sleep-breath')
    expect(supplementalText).toContain('wake the target')
    for (const marker of BREATH_MECHANICAL_CLAUSE_MARKERS) {
      expect(supplementalText).not.toContain(marker)
    }
    expect(mechanicalBody).toContain('First Failure:')
    expect(mechanicalBody).toContain('Second Failure:')
  })

  it('paralyzing breath prints structured repeat cadence once in mechanical prose', () => {
    const { mechanicalBody, supplementalText } =
      snapshotRegisteredBreathPresetFacing('paralyzing-breath')
    expect(supplementalText).toBeUndefined()
    expect(mechanicalBody).toContain('First Failure:')
    expect(mechanicalBody).toContain('Second Failure:')
    expect(mechanicalBody.match(/repeat the saving throw/gi)?.length).toBe(1)
    expect(mechanicalBody).toContain('automatically succeeding after 1 minute')
  })

  it('cold-breath frost name override keeps cold resolution and display name', () => {
    const frost = createRegisteredBreathSaveAction('cold-breath', { name: 'Frost Breath' })
    const baseline = createRegisteredBreathSaveAction('cold-breath')
    expect(frost.name).toBe('Frost Breath')
    expect(resolvedDisplayNameName(resolveActionDisplayName({ action: frost }))).toBe(
      'Frost Breath',
    )
    expect(resolvedDisplayNameName(resolveActionDisplayName({ action: baseline }))).toBe(
      'Cold Breath',
    )
    if (frost.kind !== 'save' || baseline.kind !== 'save') throw new Error('expected save')
    expect(frost.resolution).toEqual(baseline.resolution)
    expect(frost.recognizedPresetId).toBe('cold-breath')
  })
})
