import { describe, expect, it } from 'vitest'

import type { ContentFormCtx } from '../registry/content-form-registry'
import {
  STRUCTURED_SAVE_ADD_TARGET_RESTRICTIONS_LABEL,
  STRUCTURED_SAVE_TARGET_RESTRICTIONS_LABEL,
} from './structured-save-targeting-copy'
import {
  monsterSaveAreaModeForAction,
  structuredSaveTargetingFields,
} from './structured-save-targeting-fields'

const ctx = {
  creatureTypeVocabulary: { activeIds: [], labelById: {} },
} as unknown as ContentFormCtx

describe('structuredSaveTargetingFields', () => {
  it('omits selection mode controls when areaMode is areaFromSelf', () => {
    const fields = structuredSaveTargetingFields({
      ctx,
      areaMode: 'areaFromSelf',
      resolutionPrefix: 'resolution',
      includeOccupantRequirements: true,
    })
    const names = JSON.stringify(fields)
    expect(names).toContain('resolution.areaOfEffect.shape')
    expect(names).toContain('resolution.occupantRequirements')
    expect(names).not.toContain('resolution.selectionMode')
    expect(names).not.toContain('resolution.target')
    expect(names).toContain(STRUCTURED_SAVE_ADD_TARGET_RESTRICTIONS_LABEL)
    expect(names).toContain(STRUCTURED_SAVE_TARGET_RESTRICTIONS_LABEL)
    expect(names).not.toContain('panel')
  })

  it('keeps segmented targeting for generic monster saves', () => {
    const fields = structuredSaveTargetingFields({ ctx, areaMode: 'segmented' })
    const names = JSON.stringify(fields)
    expect(names).toContain('resolution.selectionMode')
    expect(names).toContain('resolution.target')
    expect(names).not.toContain('"variant":"panel"')
  })
})

describe('monsterSaveAreaModeForAction', () => {
  it('uses area-from-self for breath-weapon family saves', () => {
    expect(monsterSaveAreaModeForAction({ familyId: 'breath-weapon' })).toBe('areaFromSelf')
    expect(monsterSaveAreaModeForAction({})).toBe('segmented')
  })
})
