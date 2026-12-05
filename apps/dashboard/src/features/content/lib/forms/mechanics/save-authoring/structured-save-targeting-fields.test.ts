import { deathBurstResolutionTargetingBinding, monsterSaveTargetingBinding } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import type { ContentFormCtx } from '../../registry/content-form-registry'
import {
  STRUCTURED_SAVE_ADD_TARGET_RESTRICTIONS_LABEL,
  STRUCTURED_SAVE_TARGET_RESTRICTIONS_LABEL,
} from './structured-save-targeting-copy'
import { structuredSaveTargetingFields } from './structured-save-targeting-fields'

const ctx = {
  creatureTypeVocabulary: { activeIds: [], labelById: {} },
} as unknown as ContentFormCtx

function fieldJson(binding: ReturnType<typeof deathBurstResolutionTargetingBinding>) {
  return JSON.stringify(structuredSaveTargetingFields({ ctx, binding }))
}

describe('structuredSaveTargetingFields', () => {
  it('omits selection mode controls for trait area-from-self binding', () => {
    const names = fieldJson(deathBurstResolutionTargetingBinding())
    expect(names).toContain('resolution.areaOfEffect.shape')
    expect(names).toContain('resolution.occupantRequirements')
    expect(names).not.toContain('resolution.selectionMode')
    expect(names).not.toContain('resolution.target')
    expect(names).toContain(STRUCTURED_SAVE_ADD_TARGET_RESTRICTIONS_LABEL)
    expect(names).toContain(STRUCTURED_SAVE_TARGET_RESTRICTIONS_LABEL)
    expect(names).not.toContain('panel')
  })

  it('places the subtle separator after occupant restrictions on area-from-self', () => {
    const fields = structuredSaveTargetingFields({
      ctx,
      binding: deathBurstResolutionTargetingBinding(),
    })
    const serializedGroups = JSON.stringify(fields)
    expect(serializedGroups).not.toMatch(
      /"heading":\{"label":"Area from self"\}[^}]*"separator":"subtle"/,
    )
    const serialized = JSON.stringify(fields)
    const restrictionsIdx = serialized.indexOf(STRUCTURED_SAVE_TARGET_RESTRICTIONS_LABEL)
    const trailingSepIdx = serialized.lastIndexOf('"separator":"subtle"')
    expect(restrictionsIdx).toBeGreaterThan(-1)
    expect(trailingSepIdx).toBeGreaterThan(restrictionsIdx)
  })

  it('keeps segmented targeting for generic monster save binding', () => {
    const names = fieldJson(monsterSaveTargetingBinding({ familyId: undefined }))
    expect(names).toContain('resolution.selectionMode')
    expect(names).toContain('resolution.target')
    expect(names).not.toContain('"variant":"panel"')
  })

  it('emits area-from-self fields for registered fixed-area monster families', () => {
    const names = fieldJson(monsterSaveTargetingBinding({ familyId: 'breath-weapon' }))
    expect(names).toContain('resolution.areaOfEffect.shape')
    expect(names).toContain('resolution.occupantRequirements')
    expect(names).not.toContain('resolution.selectionMode')
    expect(names).not.toContain('resolution.target')
  })
})
