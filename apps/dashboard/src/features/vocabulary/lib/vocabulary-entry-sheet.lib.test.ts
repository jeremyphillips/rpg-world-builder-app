import { describe, expect, it, vi } from 'vitest'

import { submitVocabularyEntrySheet } from './vocabulary-entry-sheet.lib'

describe('submitVocabularyEntrySheet', () => {
  it('maps create availability to status on initial submit', async () => {
    const onResult = vi.fn()

    await submitVocabularyEntrySheet({
      values: { label: 'Construct', description: '', available: false },
      isEdit: false,
      campaignId: 'camp_1',
      setId: 'damage-types',
      onResult,
      onBlocked: vi.fn(),
    })

    expect(onResult).toHaveBeenCalledWith({
      kind: 'create',
      values: {
        label: 'Construct',
        description: '',
        status: 'disabled',
      },
    })
  })

  it('defaults create availability to active when available is true', async () => {
    const onResult = vi.fn()

    await submitVocabularyEntrySheet({
      values: { label: 'Construct', description: '', available: true },
      isEdit: false,
      campaignId: 'camp_1',
      setId: 'damage-types',
      onResult,
      onBlocked: vi.fn(),
    })

    expect(onResult).toHaveBeenCalledWith({
      kind: 'create',
      values: {
        label: 'Construct',
        description: '',
        status: 'active',
      },
    })
  })
})
