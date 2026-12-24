import { describe, expect, it } from 'vitest'

import { collectAgentDocLinkFailures } from './check-agent-doc-links.mjs'

describe('agent doc link checker', () => {
  it('finds no broken files or anchors in agent entry docs', () => {
    expect(collectAgentDocLinkFailures()).toEqual([])
  })

  it('flags a missing fixture file', () => {
    expect(collectAgentDocLinkFailures('/tmp/missing-agent-docs-root').length).toBeGreaterThan(0)
  })
})
