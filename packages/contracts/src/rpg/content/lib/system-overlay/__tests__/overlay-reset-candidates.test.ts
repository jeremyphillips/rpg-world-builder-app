import { describe, expect, it } from 'vitest'

import { resolveOverlayResetCandidateIds } from '../overlay-reset-candidates'

describe('resolveOverlayResetCandidateIds', () => {
  it('collects parsed identity additions at any depth', () => {
    const patch = {
      version: 1,
      revision: 0,
      collections: {
        features: {
          kind: 'identity',
          overrides: [
            {
              origin: 'seed',
              id: 'seed-feature',
              collections: {
                tables: {
                  kind: 'identity',
                  overrides: [],
                  additions: [{ origin: 'homebrew', id: 'nested-added', row: { name: 'Nested' } }],
                  removedIds: [],
                },
              },
            },
          ],
          additions: [{ origin: 'homebrew', id: 'top-added', row: { name: 'Top' } }],
          removedIds: [],
        },
      },
    }

    expect(resolveOverlayResetCandidateIds({ patch })).toEqual(
      expect.arrayContaining(['top-added', 'nested-added']),
    )
  })

  it('tolerantly scans malformed patches for addition ids', () => {
    const patch = {
      revision: 'unreadable',
      collections: {
        traits: {
          additions: [{ id: 'trait-a' }, { entryId: 'trait-b' }],
        },
      },
    }

    expect(resolveOverlayResetCandidateIds({ patch })).toEqual(
      expect.arrayContaining(['trait-a', 'trait-b']),
    )
  })

  it('excludes identity conflict ids', () => {
    const patch = {
      version: 1,
      revision: 0,
      collections: {
        traits: {
          kind: 'identity',
          overrides: [],
          additions: [{ origin: 'homebrew', id: 'conflict-id', row: {} }],
          removedIds: [],
        },
      },
    }

    expect(
      resolveOverlayResetCandidateIds({ patch, excludeIds: ['conflict-id', 'other'] }),
    ).toEqual([])
  })

  it('collects nested additions inside an added parent row', () => {
    const patch = {
      version: 1,
      revision: 0,
      collections: {
        features: {
          kind: 'identity',
          overrides: [],
          additions: [
            {
              origin: 'homebrew',
              id: 'parent-feature',
              row: { name: 'Parent' },
              collections: {
                tables: {
                  kind: 'identity',
                  overrides: [],
                  additions: [{ origin: 'homebrew', id: 'nested-under-parent', row: {} }],
                  removedIds: [],
                },
              },
            },
          ],
          removedIds: [],
        },
      },
    }

    expect(resolveOverlayResetCandidateIds({ patch })).toEqual(
      expect.arrayContaining(['parent-feature', 'nested-under-parent']),
    )
  })

  it('returns an empty set for non-object patches', () => {
    expect(resolveOverlayResetCandidateIds({ patch: null })).toEqual([])
    expect(resolveOverlayResetCandidateIds({ patch: 'legacy' })).toEqual([])
  })
})
