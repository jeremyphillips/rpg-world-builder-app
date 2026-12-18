import {
  CONTENT_CATALOG_PLAY_SCOPE,
  CONTENT_CATALOG_REFERENCE_SCOPE,
  CONTENT_CATALOG_SCOPE_QUERY,
  CONTENT_PLAY_ACTOR_CHARACTER_ID_QUERY,
} from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { CSRF_HEADER } from '../../lib/cookies'
import { createTestCampaign, registerAndLoginTestUser } from '../../test/auth-agent'
import { minimalStandalonePcInput } from '../../test/fixtures/characters'
import { setMembershipControlledPcs } from '../../test/helpers/campaign-participation'
import { registerCampaignMember } from '../../test/helpers/campaign-membership'
import { createPcRecord } from '../character/character.repository'
import { overlayPatchGeneration } from '../../test/helpers/system-overlay-write'
import { useIntegrationApp } from '../../test/setup/integration-app'
import { useIntegrationDb } from '../../test/setup/integration-db'
import { FeatPatchModel } from './feats/feat-patch.model'

const getApp = useIntegrationApp()

useIntegrationDb()

const playCatalogScope = `${CONTENT_CATALOG_SCOPE_QUERY}=${CONTENT_CATALOG_PLAY_SCOPE}`
const referenceScope = `${CONTENT_CATALOG_SCOPE_QUERY}=${CONTENT_CATALOG_REFERENCE_SCOPE}`

function expectOverlayMetadataStripped(row: Record<string, unknown>) {
  expect(row.customization).toBeUndefined()
  expect(row.overlayVersion).toBeUndefined()
  expect(row.seedRowIdsByPath).toBeUndefined()
  expect(row.overlayReadDiagnostics).toBeUndefined()
}

describe('player overlay read projection (HTTP)', () => {
  it('strips overlay metadata and customization from list responses', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp())
    const campaignId = await createTestCampaign(agent, csrfToken)
    const generation = overlayPatchGeneration()

    const listRes = await agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)
    const alert = listRes.body.feats.find((feat: { slug: string }) => feat.slug === 'alert')
    expect(alert).toBeDefined()

    await FeatPatchModel.create({
      campaignId,
      targetId: alert.id,
      generation,
      patch: { version: 1, revision: 0, set: { name: 'Stripped Alert' } },
    })

    const managerList = await agent
      .get(`/api/campaigns/${campaignId}/content/feats?${referenceScope}`)
      .set(CSRF_HEADER, csrfToken)
      .expect(200)
    const managerRow = managerList.body.feats.find((row: { id: string }) => row.id === alert.id)
    expect(managerRow?.customization?.state).toBe('modified')
    expect(managerRow?.overlayVersion).toBeTruthy()

    const player = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'player-overlay-strip@example.com',
      campaignRole: 'pc',
    })

    const playerList = await player.agent
      .get(`/api/campaigns/${campaignId}/content/feats?${referenceScope}`)
      .set(CSRF_HEADER, player.csrfToken)
      .expect(200)

    const playerRow = playerList.body.feats.find((row: { id: string }) => row.id === alert.id)
    expect(playerRow).toBeDefined()
    expectOverlayMetadataStripped(playerRow)
  })

  it('strips overlay metadata from character build play-catalog responses', async () => {
    const owner = await registerAndLoginTestUser(getApp(), {
      email: 'play-catalog-overlay-owner@example.com',
      password: 'supersecret',
      displayName: 'Play catalog owner',
    })
    const campaignId = await createTestCampaign(owner.agent, owner.csrfToken)
    const generation = overlayPatchGeneration()

    const listRes = await owner.agent
      .get(`/api/campaigns/${campaignId}/content/feats`)
      .set(CSRF_HEADER, owner.csrfToken)
      .expect(200)
    const alert = listRes.body.feats.find((feat: { slug: string }) => feat.slug === 'alert')
    expect(alert).toBeDefined()

    await FeatPatchModel.create({
      campaignId,
      targetId: alert.id,
      generation,
      patch: { version: 1, revision: 0, set: { name: 'Play catalog alert' } },
    })

    const member = await registerCampaignMember(getApp(), {
      campaignId,
      email: 'play-catalog-overlay-member@example.com',
      campaignRole: 'pc',
    })

    const pc = await createPcRecord(
      { ...minimalStandalonePcInput, name: 'Play actor' },
      member.userId,
    )
    await setMembershipControlledPcs({
      campaignId,
      userId: member.userId,
      controlledCharacterId: pc.id,
    })

    const catalog = await member.agent
      .get(
        `/api/campaigns/${campaignId}/content/feats?${playCatalogScope}&${CONTENT_PLAY_ACTOR_CHARACTER_ID_QUERY}=${pc.id}`,
      )
      .set(CSRF_HEADER, member.csrfToken)
      .expect(200)

    const row = catalog.body.feats.find((entry: { id: string }) => entry.id === alert.id)
    expect(row).toBeDefined()
    expectOverlayMetadataStripped(row)
  })
})
