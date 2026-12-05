import { describe, expect, it } from 'vitest'

import { applyBuilderFieldPatch } from '../apply-builder-field-patch'
import { createEmptyCharacterBuilderDraft } from '../draft'

describe('applyBuilderFieldPatch', () => {
  it('ignores class even when the patch object includes it', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    }

    const patch = {
      class: { classId: 'srd-cc-5.2.1:wizard', level: 5 },
      identity: { name: 'Alyx' },
    } as Partial<typeof draft>

    const next = applyBuilderFieldPatch(draft, patch)

    expect(next.class).toEqual(draft.class)
    expect(next.identity.name).toBe('Alyx')
  })
})
