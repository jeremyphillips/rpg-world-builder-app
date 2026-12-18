import { describe, expect, it, vi } from 'vitest'

vi.mock('../../campaign', () => ({
  findCampaignById: vi.fn(),
}))

import type { Species } from '@rpg/contracts'

import { findCampaignById } from '../../campaign'
import { speciesWriteConfig } from '../species/species.config'
import { projectContentEntityWriteResponse } from './apply-content-list-read-projection'

describe('projectContentEntityWriteResponse', () => {
  it('strips manager overlay metadata when the campaign is missing', async () => {
    vi.mocked(findCampaignById).mockResolvedValue(null)

    const entity = {
      id: 'srd-cc-5.2.1:elf',
      catalogLayer: 'system' as const,
      name: 'Elf',
      overlayVersion: 'stale-token',
      seedRowIdsByPath: { heritage: ['added-row'] },
      overlayReadDiagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
    } as unknown as Species

    const projected = await projectContentEntityWriteResponse(
      speciesWriteConfig,
      'missing-campaign-id',
      entity,
      { viewerIsManager: true },
    )

    expect(projected).toEqual({
      id: entity.id,
      catalogLayer: 'system',
      name: 'Elf',
    })
  })
})
