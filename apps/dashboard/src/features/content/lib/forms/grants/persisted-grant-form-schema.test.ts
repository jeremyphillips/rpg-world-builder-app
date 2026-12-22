import { grantGroupsSchema, levelValidationMessages, type GrantGroups } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { makeContentFormCtx } from '../../fixtures/content-form-ctx'
import {
  createPersistedGrantGroupsFormSchema,
  persistedGrantGroupsFormSchema,
} from './persisted-grant-form-schema'

const senseGrant = { id: 'sense-1', kind: 'sense' as const, type: 'darkvision' as const, range: 60 }

function groupWithUnlock(level: number): GrantGroups[number] {
  return { unlock: { level }, grants: [{ ...senseGrant, id: `sense-${level}` }] }
}

describe('createPersistedGrantGroupsFormSchema', () => {
  it('keeps storage validation up to absolute max when campaign cap allows it', () => {
    const groups = grantGroupsSchema.parse([groupWithUnlock(22)])
    expect(createPersistedGrantGroupsFormSchema(25).parse(groups)).toEqual(groups)
  })

  it('rejects unlock levels above the campaign cap with campaign-specific copy', () => {
    const groups = grantGroupsSchema.parse([groupWithUnlock(26)])
    const result = createPersistedGrantGroupsFormSchema(25).safeParse(groups)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues[0]?.message).toBe(
      levelValidationMessages.overCampaignMax({ maxLevel: 25 }),
    )
    expect(result.error.issues[0]?.path).toEqual([0, 'unlock', 'level'])
  })

  it('default schema matches campaign max 20 tier-1 max copy for levels above 20', () => {
    const groups = grantGroupsSchema.parse([groupWithUnlock(21)])
    const result = persistedGrantGroupsFormSchema.safeParse(groups)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues[0]?.path).toEqual([0, 'unlock', 'level'])
    expect(result.error.issues[0]?.message).toMatch(/Unlock level/)
  })
})
