import { describe, expect, it } from 'vitest'
import type { GrantGroups } from '@rpg/contracts'

import { persistedGrantGroupsFormSchema } from '../../persisted-grant-form-schema'
import {
  formRowsToGrantGroups,
  grantGroupsToFormRows,
} from './grant-form-flat-converter.retired'

/**
 * Documents the retired flat-row converter — not a production authoring contract.
 * Production grant editors validate through `persistedGrantGroupsFormSchema`.
 */
describe('retired grant flat converter (historical)', () => {
  it('documents languageChoice loss that motivated persisted grant authoring', () => {
    const groups: GrantGroups = [
      {
        grants: [
          { id: 'choice', kind: 'languageChoice', choose: 1, categories: ['standard'] },
          { id: 'sense', kind: 'sense', type: 'darkvision', range: 90 },
        ],
      },
    ]
    const rows = grantGroupsToFormRows(groups)
    expect(rows).toHaveLength(1)
    expect(rows[0]?.id).toBe('sense')

    const restored = formRowsToGrantGroups(rows)
    expect(restored[0]?.grants.some((grant) => grant.kind === 'languageChoice')).toBe(false)
  })

  it('persisted schema keeps languageChoice and sense grants on the same group', () => {
    const groups: GrantGroups = [
      {
        grants: [
          { id: 'choice', kind: 'languageChoice', choose: 1, categories: ['standard'] },
          { id: 'sense', kind: 'sense', type: 'darkvision', range: 90 },
        ],
      },
    ]
    expect(persistedGrantGroupsFormSchema.parse(groups)).toEqual(groups)
  })
})