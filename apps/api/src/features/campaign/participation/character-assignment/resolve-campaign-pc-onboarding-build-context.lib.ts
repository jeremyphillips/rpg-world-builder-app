import {
  resolveCampaignBuildContext,
  type CampaignPcBuildContext,
  type SystemRulesetId,
} from '@rpg/contracts'
import { resolveIndexedCampaignSpellcastingProgressionConfig } from '@rpg/catalog/spellcasting-progressions'

import { HttpError } from '../../../../lib/http-error'
import { findCampaignById } from '../../find-campaign-by-id'
import { loadCampaignCharacterBuildCatalog } from '../../../character/lib/load-campaign-character-build-catalog.lib'
import { getRulesetPatchRead } from '../../../vocabulary'

export async function resolveCampaignPcOnboardingBuildContext({
  campaignId,
  userId,
}: {
  campaignId: string
  userId: string
}): Promise<CampaignPcBuildContext> {
  const campaign = await findCampaignById(campaignId)
  if (!campaign) {
    throw new HttpError(500, 'integrity_error', 'Campaign for this invitation no longer exists.')
  }

  const patch = await getRulesetPatchRead(campaignId)
  if (!patch) {
    throw new HttpError(500, 'integrity_error', 'Campaign rules are unavailable.')
  }

  const rulesetId = campaign.rulesetId as SystemRulesetId
  const spellcastingProgression = resolveIndexedCampaignSpellcastingProgressionConfig(
    rulesetId,
    patch.characterCreation.progression.spellcasting,
  )
  const catalog = await loadCampaignCharacterBuildCatalog({
    campaignId,
    rulesetId,
    membership: { campaignRole: 'pc', pcCharacterIds: [] },
    playActor: { kind: 'new_pc' },
  })

  const context = resolveCampaignBuildContext({
    campaignId,
    rulesetId,
    catalog,
    patch,
    spellcastingProgression,
    characterKind: 'pc',
    ownershipTarget: { type: 'user', userId },
    acquisition: { kind: 'campaign_pc_onboarding', campaignId },
    playActor: { kind: 'new_pc' },
  })

  if (!context || context.characterKind !== 'pc') {
    throw new HttpError(500, 'integrity_error', 'Campaign PC build context could not be assembled.')
  }

  return context
}
