import { describe, expect, it } from 'vitest'

import {
  CHARACTER_TYPE_ENTRIES,
  CHARACTER_TYPE_IDS,
  characterKindSchema,
  characterPcNpcSchema,
  characterTypeSchema,
} from './character-type'

describe('character-type vocabulary', () => {
  it('aliases kind and type schemas to the pc/npc enum', () => {
    expect(CHARACTER_TYPE_IDS).toEqual(['pc', 'npc'])
    expect(characterKindSchema).toBe(characterPcNpcSchema)
    expect(characterTypeSchema).toBe(characterPcNpcSchema)
  })

  it('parses only pc and npc', () => {
    expect(characterPcNpcSchema.safeParse('pc').success).toBe(true)
    expect(characterPcNpcSchema.safeParse('npc').success).toBe(true)
    expect(characterPcNpcSchema.safeParse('companion').success).toBe(false)
  })

  it('entries satisfy GameTermEntry for each kind', () => {
    for (const id of CHARACTER_TYPE_IDS) {
      expect(CHARACTER_TYPE_ENTRIES[id].label).toBeTruthy()
    }
  })
})
