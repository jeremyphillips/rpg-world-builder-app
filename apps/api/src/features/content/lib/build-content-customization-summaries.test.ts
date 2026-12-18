import { describe, expect, it, vi } from 'vitest'

import * as contracts from '@rpg/contracts'

import { makeTestCampaign } from '../../../test/fixtures/campaigns'
import { useIntegrationDb } from '../../../test/setup/integration-db'
import { monstersWriteConfig } from '../monsters/monsters.config'
import { MonsterPatchModel } from '../monsters/monster-patch.model'
import { resolveContentListForCampaign } from '../content.service'
import {
  buildContentCustomizationSummaryMap,
  customizationSummaryForResolvedSystemRow,
} from './build-content-customization-summaries'

useIntegrationDb()

const SWARM_ID = 'srd-cc-5.2.1:swarm-of-insects'

describe('customizationSummaryForResolvedSystemRow', () => {
  it('returns a cheap unmodified summary when no patch exists', () => {
    const summary = customizationSummaryForResolvedSystemRow({
      participantId: 'monsters',
      seedRecord: { id: SWARM_ID, name: 'Swarm', slug: 'swarm-of-insects' },
      row: {
        id: SWARM_ID,
        catalogLayer: 'system',
        name: 'Swarm',
        slug: 'swarm-of-insects',
      },
      patch: undefined,
    })
    expect(summary).toMatchObject({
      state: 'unmodified',
      storedPatch: 'none',
      overlayVersion: null,
    })
  })
})

describe('buildContentCustomizationSummaryMap performance guard', () => {
  it('does not run the summary walker for non-managers or unpatched system rows', async () => {
    const campaign = await makeTestCampaign()
    const { items } = await resolveContentListForCampaign(
      monstersWriteConfig.readConfig,
      campaign.id,
    )
    const swarm = items.find((row) => row.id === SWARM_ID)
    expect(swarm).toBeDefined()

    const walkerSpy = vi.spyOn(contracts, 'resolveSystemOverlayChangeSummary')

    const playerMap = await buildContentCustomizationSummaryMap({
      readConfig: monstersWriteConfig.readConfig,
      campaignId: campaign.id,
      systemRows: items,
      overlayFailures: [],
      viewerIsManager: false,
    })
    expect(playerMap.size).toBe(0)
    expect(walkerSpy).not.toHaveBeenCalled()

    walkerSpy.mockClear()
    const managerMap = await buildContentCustomizationSummaryMap({
      readConfig: monstersWriteConfig.readConfig,
      campaignId: campaign.id,
      systemRows: [swarm!],
      overlayFailures: [],
      viewerIsManager: true,
    })
    expect(managerMap.get(SWARM_ID)).toMatchObject({
      state: 'unmodified',
      storedPatch: 'none',
    })
    expect(walkerSpy).not.toHaveBeenCalled()

    await MonsterPatchModel.create({
      campaignId: campaign.id,
      targetId: SWARM_ID,
      generation: crypto.randomUUID(),
      patch: {
        version: 1,
        revision: 0,
        set: { name: 'Renamed Swarm' },
      },
    })

    const { items: patchedItems } = await resolveContentListForCampaign(
      monstersWriteConfig.readConfig,
      campaign.id,
    )
    const patchedSwarm = patchedItems.find((row) => row.id === SWARM_ID)
    expect(patchedSwarm).toBeDefined()

    walkerSpy.mockClear()
    const patchedMap = await buildContentCustomizationSummaryMap({
      readConfig: monstersWriteConfig.readConfig,
      campaignId: campaign.id,
      systemRows: [patchedSwarm!],
      overlayFailures: [],
      viewerIsManager: true,
    })
    expect(patchedMap.get(SWARM_ID)?.state).toBe('modified')
    expect(walkerSpy).toHaveBeenCalledTimes(1)

    walkerSpy.mockRestore()
  })
})
