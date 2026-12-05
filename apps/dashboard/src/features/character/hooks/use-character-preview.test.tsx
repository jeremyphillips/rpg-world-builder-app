import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'

import {
  buildCharacterPreviewFromResolution,
  createEmptyCharacterBuilderDraft,
  resolveCharacterBuild,
} from '@rpg/contracts'

import { createStandaloneBuilderContextFixture } from '../lib/fixtures/character-builder-fixtures'
import { useCharacterPreview } from './use-character-preview'

describe('useCharacterPreview', () => {
  it('derives preview from draft and context only', () => {
    const context = createStandaloneBuilderContextFixture()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      identity: { name: 'Verna' },
    }
    const resolution = resolveCharacterBuild(draft, context)

    const { result } = renderHook(() => useCharacterPreview(resolution))

    expect(result.current).toEqual(buildCharacterPreviewFromResolution(resolution))
  })
})
