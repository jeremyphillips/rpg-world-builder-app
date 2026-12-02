import { describe, expect, it } from 'vitest'

import { identityResolved } from '../../primitives/identity/identity-resolution'
import { resolvedDisplayName } from '../../primitives/identity/resolved-display-name'
import { projectContentRowDisplayTitle } from './project-content-row-display-title'

describe('projectContentRowDisplayTitle', () => {
  it('uses Unnamed <noun> for incomplete identity with empty name and defaultName', () => {
    const identity = resolvedDisplayName({
      name: '',
      defaultName: '',
      source: 'incomplete',
      identityStatus: { status: 'incomplete' },
    })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe('Unnamed Action')
  })

  it('keeps ordinal incomplete labels instead of Unnamed', () => {
    const identity = resolvedDisplayName({
      name: 'Trait 2',
      source: 'incomplete',
      identityStatus: { status: 'incomplete' },
    })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Trait' })).toBe('Trait 2')
  })

  it('shows unresolved status labels instead of Unnamed', () => {
    const identity = resolvedDisplayName({
      name: 'Unresolved reference',
      defaultName: 'Unresolved reference',
      source: 'unresolved-reference',
      identityStatus: { status: 'unresolved-reference' },
    })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe(
      'Unresolved reference',
    )
  })

  it('preserves pending-reference empty name without inventing Unnamed', () => {
    const identity = resolvedDisplayName({
      name: '',
      source: 'incomplete',
      identityStatus: { status: 'pending-reference' },
    })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe('')
  })

  it('uses override name when present', () => {
    const identity = resolvedDisplayName({
      name: 'My Bite',
      defaultName: 'Bite',
      source: 'override',
      identityStatus: identityResolved('reference'),
    })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe('My Bite')
  })

  it('uses derived definition name', () => {
    const identity = resolvedDisplayName({
      name: 'Natural weapon',
      defaultName: 'Natural weapon',
      source: 'definition',
      identityStatus: identityResolved('definition'),
    })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe('Natural weapon')
  })
})
