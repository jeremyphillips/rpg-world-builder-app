import { describe, expect, it } from 'vitest'

import { createEmptyCharacterBuilderDraft } from '@rpg/contracts'

import { mergeCharacterBuilderDraft } from './merge-character-builder-draft'

describe('mergeCharacterBuilderDraft', () => {
  const base = {
    ...createEmptyCharacterBuilderDraft(),
    identity: { ...createEmptyCharacterBuilderDraft().identity, name: 'Base' },
    class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    choiceSelections: { 'class:skills': ['athletics'] },
  }

  it('merges nested identity fields', () => {
    const merged = mergeCharacterBuilderDraft(base, { identity: { name: 'Updated' } })
    expect(merged.identity).toEqual({ ...base.identity, name: 'Updated' })
    expect(merged).not.toBe(base)
  })

  it('replaces choiceSelections wholesale when provided', () => {
    const merged = mergeCharacterBuilderDraft(base, {
      choiceSelections: { 'class:skills': ['acrobatics'] },
    })
    expect(merged.choiceSelections).toEqual({ 'class:skills': ['acrobatics'] })
  })

  it('clears a nested class field via undefined classId', () => {
    const merged = mergeCharacterBuilderDraft(base, {
      class: { classId: undefined, level: 1 },
    })
    expect(merged.class.classId).toBeUndefined()
  })

  it('returns a new object identity for nested merges', () => {
    const merged = mergeCharacterBuilderDraft(base, { identity: { name: 'Next' } })
    expect(merged).not.toBe(base)
    expect(merged.identity).not.toBe(base.identity)
  })

  it('leaves draft content unchanged when the patch is empty', () => {
    const merged = mergeCharacterBuilderDraft(base, {})
    expect(merged).toEqual(base)
    expect(merged).not.toBe(base)
  })
})
