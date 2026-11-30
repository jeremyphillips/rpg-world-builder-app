/**
 * Compile-time probes for preset-family registration `initialConfig` shapes.
 *
 * `DefineFamilyPresetInput.initialConfig` is still `unknown` — registration APIs do
 * not yet thread per-definition Zod schemas into the preset row type. Runtime
 * strictness comes from `parsePublishConfigForRegistration` inside
 * `createMechanicalDefinition.defineFamily`. These fixtures document the Zod input
 * shapes authors should pass until registration types are schema-parameterized.
 */
import { describe, expectTypeOf, it } from 'vitest'
import type { z } from 'zod'

import { saveMechanicalDefinition } from '../action/action-preset-family-registrations'
import { buildDamageBreathResolution } from '../action/save-breath-initialization'
import {
  naturalWeaponPresetPublishSchema,
  savePresetPublishSchema,
} from '../action/action-preset-family-schemas'
import type { DefineFamilyPresetInput } from './define-family'

type SavePresetPublishInput = z.input<typeof savePresetPublishSchema>
type NaturalWeaponPresetPublishInput = z.input<typeof naturalWeaponPresetPublishSchema>

/** Registration-time probe: save-family preset rows accept publish-schema input. */
type SaveFamilyPresetProbe<TId extends string> = Omit<
  DefineFamilyPresetInput<TId>,
  'initialConfig'
> & {
  readonly initialConfig: SavePresetPublishInput
}

type SaveFamilyRegistrationPreset = Parameters<
  typeof saveMechanicalDefinition.defineFamily
>[0]['presets'][number]

const BREATH_WEAPON_DC_SOURCE = { kind: 'ability', ability: 'con', proficient: true } as const
const BREATH_WEAPON_RECHARGE = { kind: 'recharge', minRoll: 5 } as const

const fireBreathInitialConfig = {
  dcSource: BREATH_WEAPON_DC_SOURCE,
  resolution: buildDamageBreathResolution('fire'),
  limitedUse: BREATH_WEAPON_RECHARGE,
} satisfies SavePresetPublishInput

const fireBreathPresetRow = {
  id: 'fire-breath',
  label: 'Fire Breath',
  initialConfig: fireBreathInitialConfig,
} satisfies SaveFamilyPresetProbe<'fire-breath'>

const naturalWeaponOnlyConfig = {
  mode: 'melee' as const,
  reach: 5,
  damage: { dice: { count: 1, faces: 6 } },
  damageType: 'bludgeoning' as const,
} satisfies NaturalWeaponPresetPublishInput

describe('mechanical registration type fixtures', () => {
  it('anchors compile-time registration config probes', () => {
    expectTypeOf(fireBreathInitialConfig).toMatchTypeOf<SavePresetPublishInput>()
    expectTypeOf(fireBreathPresetRow).toMatchTypeOf<SaveFamilyRegistrationPreset>()
    expectTypeOf(fireBreathPresetRow).toMatchTypeOf<DefineFamilyPresetInput<'fire-breath'>>()

    const _wrongFamilyConfig: SaveFamilyPresetProbe<'bite'> = {
      id: 'bite',
      label: 'Bite',
      // @ts-expect-error — natural-weapon publish input is not valid on the save family
      initialConfig: naturalWeaponOnlyConfig,
    }
    expectTypeOf(_wrongFamilyConfig).toMatchTypeOf<SaveFamilyPresetProbe<'bite'>>()
  })
})
