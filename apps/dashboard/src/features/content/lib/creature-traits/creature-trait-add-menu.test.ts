import { createSaveTraitRow } from './creature-trait-add-menu'
import { DEFAULT_FIXED_SAVE_DC, savingThrowResolutionDraftSchema } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

describe('createSaveTraitRow', () => {
  it('seeds envelope save defaults so draft requestSubmit can pass authoring chrome', () => {
    const row = createSaveTraitRow('trait-1')
    expect(row).toMatchObject({
      kind: 'save',
      resolution: {
        selectionMode: 'targets',
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: { kind: 'fixed', dc: DEFAULT_FIXED_SAVE_DC },
        },
      },
    })
    const parsed = savingThrowResolutionDraftSchema.safeParse(row.resolution)
    expect(parsed.success, JSON.stringify(parsed)).toBe(true)
  })
})
