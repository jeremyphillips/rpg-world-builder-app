import { describe, expect, it } from 'vitest'

import { fearAuraLockedSaveMethodPublishSchema } from '../../../saving-throw/locked-sentence-save-method-schema'
import { resolutionSavingThrowMethodSchema } from '../../envelope-save/save-method-schemas'
import { spellResolutionSchema } from '../../../../spell/resolution/schema'
import { savingThrowResolutionSchema } from '../schema'

describe('resolution envelope field identity', () => {
  it('reuses the same Zod field objects across branded projections', () => {
    expect(spellResolutionSchema.shape.outcomes).toBe(savingThrowResolutionSchema.shape.outcomes)
    expect(fearAuraLockedSaveMethodPublishSchema.shape.dcSource).toBe(
      resolutionSavingThrowMethodSchema.shape.dcSource,
    )
  })
})
