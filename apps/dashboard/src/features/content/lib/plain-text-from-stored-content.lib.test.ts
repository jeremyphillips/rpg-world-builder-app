import { describe, expect, it } from 'vitest'

import { plainTextFromStoredContent } from './plain-text-from-stored-content.lib'

describe('plainTextFromStoredContent (dashboard re-export)', () => {
  it('strips TipTap HTML via the @rpg/ui SSOT', () => {
    expect(
      plainTextFromStoredContent(
        '<p>TODO: Balance, agility, and acrobatic feats in difficult situations.</p>',
      ),
    ).toBe('TODO: Balance, agility, and acrobatic feats in difficult situations.')
  })
})
