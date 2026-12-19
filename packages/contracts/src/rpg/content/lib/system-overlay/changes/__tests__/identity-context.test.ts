import { describe, expect, it } from 'vitest'

import { buildOverlayChangeSetIdentityContext } from '../identity-context'
import { createCollectingSink, walkOverlayChanges } from '../index'
import { overlayPolicyForParticipant } from '../../participant-policies'

describe('buildOverlayChangeSetIdentityContext', () => {
  it('captures seed and campaign row snapshots referenced by overlay entries', () => {
    const seed = {
      name: 'Caster',
      traits: [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ],
    }
    const effective = {
      ...seed,
      traits: [
        { id: 'b', name: 'Beta' },
        { id: 'a', name: 'Alpha renamed' },
      ],
    }
    const policy = overlayPolicyForParticipant('monsters', 'publish')
    const { sink, entries } = createCollectingSink()
    walkOverlayChanges(seed, effective, policy, sink, { touched: 'all' })

    const context = buildOverlayChangeSetIdentityContext({
      participantId: 'monsters',
      seed,
      effective,
      entries,
    })

    expect(context.seedEntityName).toBe('Caster')
    expect(context.collections.traits?.rows.a?.seed?.name).toBe('Alpha')
    expect(context.collections.traits?.rows.a?.campaign?.name).toBe('Alpha renamed')
    expect(entries.some((entry) => entry.unit === 'order')).toBe(true)
    expect(context.collections.traits?.rows.b).toBeDefined()
  })
})
