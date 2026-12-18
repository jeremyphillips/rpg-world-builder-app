import { describe, expect, it } from 'vitest'

import { emptyOverlayChangeCounts } from '@rpg/contracts'

import {
  projectContentReadModel,
  projectOverlayFailureReadModel,
} from './project-content-read-model'

const systemRow = {
  id: 'srd-cc-5.2.1:fireball',
  catalogLayer: 'system' as const,
  name: 'Fireball',
  overlayVersion: 'token-1',
  seedRowIdsByPath: { features: ['a'] },
  overlayReadDiagnostics: { identityConflicts: [], orphanedSeedOverrides: ['x'] },
}

const customization = {
  state: 'modified' as const,
  storedPatch: 'present' as const,
  hasDiagnostics: false,
  counts: { ...emptyOverlayChangeCounts(), changedValueCount: 1, totalCount: 1 },
  overlayVersion: 'token-1',
}

describe('projectContentReadModel', () => {
  it('strips overlay metadata and customization for non-managers', () => {
    const projected = projectContentReadModel(systemRow, {
      viewer: { viewerIsManager: false },
      customization,
    })
    expect(projected).toEqual({
      id: systemRow.id,
      catalogLayer: 'system',
      name: 'Fireball',
    })
  })

  it('attaches customization for managers on system rows', () => {
    const projected = projectContentReadModel(systemRow, {
      viewer: { viewerIsManager: true },
      customization,
    })
    expect(projected).toMatchObject({
      customization,
      overlayVersion: 'token-1',
      seedRowIdsByPath: systemRow.seedRowIdsByPath,
    })
  })

  it('strips overlay metadata for managers when customization is absent', () => {
    const projected = projectContentReadModel(systemRow, {
      viewer: { viewerIsManager: true },
    })
    expect(projected).toEqual({
      id: systemRow.id,
      catalogLayer: 'system',
      name: 'Fireball',
    })
  })

  it('never attaches customization on homebrew rows', () => {
    const homebrew = {
      id: 'hb-1',
      catalogLayer: 'homebrew' as const,
      name: 'Custom',
      overlayVersion: 'token-2',
    }
    const projected = projectContentReadModel(homebrew, {
      viewer: { viewerIsManager: true },
      customization,
    })
    expect(projected).toEqual({ id: 'hb-1', catalogLayer: 'homebrew', name: 'Custom' })
  })
})

describe('projectOverlayFailureReadModel', () => {
  const failure = {
    targetId: 'srd-cc-5.2.1:broken',
    slug: 'broken',
    name: 'Broken',
    code: 'overlay_validation' as const,
    message: 'Stored system overlay is invalid.',
  }

  it('leaves failures unchanged for non-managers', () => {
    expect(
      projectOverlayFailureReadModel(failure, {
        viewer: { viewerIsManager: false },
        customization: { ...customization, state: 'unresolved', counts: null },
      }),
    ).toEqual(failure)
  })

  it('adds unresolved customization for managers', () => {
    const unresolved = { ...customization, state: 'unresolved' as const, counts: null }
    expect(
      projectOverlayFailureReadModel(failure, {
        viewer: { viewerIsManager: true },
        customization: unresolved,
      }),
    ).toEqual({ ...failure, customization: unresolved })
  })
})
