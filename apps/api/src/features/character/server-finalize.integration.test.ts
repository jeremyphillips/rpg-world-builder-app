import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  acceptCampaignInvite,
  computeInviteExpiresAt,
  createInviteRecord,
  generateInviteToken,
  hashInviteToken,
} from '../campaign-invite'
import { CharacterModel } from './index'
import { findCampaignMembershipLean } from '../../test/helpers/campaign-membership'
import { findCampaignParticipationLean } from '../../test/helpers/campaign-participation'
import {
  completeCampaignOnboardingForUser,
  isCampaignCharacterAssignmentFailureError,
} from '../campaign'
import { createPcRecord } from './character.repository'
import {
  illegalPcDraftQuotaViolation,
  minimalStandalonePcDraft,
} from '../../test/fixtures/character-builder-drafts'
import { minimalStandalonePcInput } from '../../test/fixtures/characters'
import { inviteCompletionMissingSubclassPcInput } from '../../test/fixtures/invite-completion-characters'
import { makeTestCampaign } from '../../test/fixtures/campaigns'
import { makeTestUser } from '../../test/fixtures/users'
import { registerAndLoginTestUser } from '../../test/auth-agent'
import { CSRF_HEADER } from '../../lib/cookies'
import { useIntegrationApp } from '../../test/setup/integration-app'
import { useIntegrationDb } from '../../test/setup/integration-db'
const getApp = useIntegrationApp()

useIntegrationDb()

afterEach(() => {
  vi.restoreAllMocks()
})

describe('server finalize — PC create and onboarding', () => {
  it('rejects an onboarding draft that fails choice quotas with build_invalid and persists nothing', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'server-finalize-quota@example.com' })
    const rawToken = generateInviteToken()

    await createInviteRecord({
      campaignId,
      email: player.email,
      normalizedEmail: player.email,
      tokenHash: hashInviteToken(rawToken),
      expiresAt: computeInviteExpiresAt(),
      invitedByUserId: owner.id,
    })

    await acceptCampaignInvite({
      rawToken,
      userId: player.id,
      userEmail: player.email,
    })

    const beforeCharacters = await CharacterModel.countDocuments({ userId: player.id })

    await expect(
      completeCampaignOnboardingForUser({
        campaignId,
        userId: player.id,
        userEmail: player.email,
        source: 'new',
        draft: illegalPcDraftQuotaViolation(),
      }),
    ).rejects.toSatisfy((error: unknown) => {
      if (!isCampaignCharacterAssignmentFailureError(error)) return false
      return error.failure.kind === 'build_invalid'
    })

    const afterCharacters = await CharacterModel.countDocuments({ userId: player.id })
    expect(afterCharacters).toBe(beforeCharacters)

    const membership = await findCampaignMembershipLean({
      campaignId,
      userId: player.id,
    })
    expect(membership?.controlledCharacterId).toBeNull()
  })

  it('rejects a foreign heritage on trusted submission without persisting a character', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp(), {
      email: 'foreign-heritage@example.com',
      password: 'supersecret',
      displayName: 'Foreign Heritage',
    })
    const before = await CharacterModel.countDocuments()
    const draft = minimalStandalonePcDraft()
    const response = await agent
      .post('/api/characters')
      .set(CSRF_HEADER, csrfToken)
      .send({
        rulesetId: 'srd-cc-5.2.1',
        draft: { ...draft, species: { ...draft.species, heritageId: 'foreign-option' } },
      })
      .expect(400)
    expect(response.body.error.details.issues).toContainEqual(
      expect.objectContaining({ code: 'heritage_unavailable' }),
    )
    expect(await CharacterModel.countDocuments()).toBe(before)
  })

  it('rejects the same illegal draft on standalone POST /api/characters', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp(), {
      email: 'server-finalize-standalone-quota@example.com',
      password: 'supersecret',
      displayName: 'Standalone Quota',
    })

    const beforeCharacters = await CharacterModel.countDocuments()

    const response = await agent
      .post('/api/characters')
      .set(CSRF_HEADER, csrfToken)
      .send({
        rulesetId: 'srd-cc-5.2.1',
        draft: illegalPcDraftQuotaViolation(),
      })
      .expect(400)

    expect(response.body.error.code).toBe('pc_character_build_invalid')
    expect(response.body.error.details?.issues?.length).toBeGreaterThan(0)

    const afterCharacters = await CharacterModel.countDocuments()
    expect(afterCharacters).toBe(beforeCharacters)
  })

  it('still rejects existing assignment level and content failures and accepts a stored server-finalized sheet', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'server-finalize-existing@example.com' })
    const rawToken = generateInviteToken()

    await createInviteRecord({
      campaignId,
      email: player.email,
      normalizedEmail: player.email,
      tokenHash: hashInviteToken(rawToken),
      expiresAt: computeInviteExpiresAt(),
      invitedByUserId: owner.id,
    })

    await acceptCampaignInvite({
      rawToken,
      userId: player.id,
      userEmail: player.email,
    })

    const levelMismatchCharacter = await createPcRecord(
      {
        ...minimalStandalonePcInput,
        classes: [{ classId: 'srd-cc-5.2.1:fighter', level: 3 }],
      },
      player.id,
    )

    await expect(
      completeCampaignOnboardingForUser({
        campaignId,
        userId: player.id,
        userEmail: player.email,
        source: 'existing',
        characterId: levelMismatchCharacter.id,
      }),
    ).rejects.toMatchObject({
      failure: {
        kind: 'campaign_ineligible',
        blockingIssues: expect.arrayContaining([
          expect.objectContaining({ code: 'level_mismatch' }),
        ]),
      },
    })

    const missingSubclassCharacter = await createPcRecord(
      inviteCompletionMissingSubclassPcInput,
      player.id,
    )

    await expect(
      completeCampaignOnboardingForUser({
        campaignId,
        userId: player.id,
        userEmail: player.email,
        source: 'existing',
        characterId: missingSubclassCharacter.id,
      }),
    ).rejects.toMatchObject({
      failure: {
        kind: 'campaign_ineligible',
      },
    })

    const eligibleCharacter = await createPcRecord(minimalStandalonePcInput, player.id)

    const applied = await completeCampaignOnboardingForUser({
      campaignId,
      userId: player.id,
      userEmail: player.email,
      source: 'existing',
      characterId: eligibleCharacter.id,
    })

    expect(applied).toMatchObject({
      outcome: 'applied',
      campaignId,
      characterId: eligibleCharacter.id,
    })

    const participation = await findCampaignParticipationLean({
      campaignId,
      characterId: eligibleCharacter.id,
      leftAt: null,
    })
    expect(participation).toBeTruthy()
  })

  it('finalizes a legal builder draft on standalone POST /api/characters', async () => {
    const { agent, csrfToken } = await registerAndLoginTestUser(getApp(), {
      email: 'server-finalize-standalone-legal@example.com',
      password: 'supersecret',
      displayName: 'Standalone Legal',
    })

    const response = await agent
      .post('/api/characters')
      .set(CSRF_HEADER, csrfToken)
      .send({
        rulesetId: 'srd-cc-5.2.1',
        draft: minimalStandalonePcDraft(),
      })
      .expect(201)

    expect(response.body.character).toMatchObject({
      name: 'Verna',
      rulesetId: 'srd-cc-5.2.1',
      characterType: 'pc',
    })
  })
})
