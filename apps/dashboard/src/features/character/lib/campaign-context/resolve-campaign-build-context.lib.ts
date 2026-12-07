import {
  resolveCampaignBuildContext as resolveCampaignBuildContextFromContracts,
  resolveCampaignBuildRules as resolveCampaignBuildRulesFromPatch,
  type CampaignBuildContext,
  type CharacterBuildCatalog,
  type CharacterOwnershipTarget,
  type ContentPlayActor,
  type RulesetPatchRead,
  type SystemRulesetId,
} from '@rpg/contracts'
import type { CharacterBuildAcquisition } from '@rpg/contracts/rpg/character-builder'

import { resolveCampaignSpellcastingProgression } from '@/lib/campaign-spellcasting-progression.lib'

type CampaignBuildContextSource = {
  campaignId: string
  rulesetId: SystemRulesetId
  catalog: CharacterBuildCatalog
  patch: RulesetPatchRead
  characterKind: CampaignBuildContext['characterKind']
  ownershipTarget: CharacterOwnershipTarget | { type: 'user'; userId: string }
  acquisition: CharacterBuildAcquisition
  playActor?: ContentPlayActor
}

/** Campaign character-creation rules and spellcasting progression from a resolved patch. */
export function resolveCampaignBuildRules(patch: RulesetPatchRead, rulesetId: SystemRulesetId) {
  return resolveCampaignBuildRulesFromPatch(
    patch,
    resolveCampaignSpellcastingProgression(
      rulesetId,
      patch.characterCreation.progression.spellcasting,
    ),
  )
}

/** Assembles a campaign build context from loaded patch + catalog data. */
export function resolveCampaignBuildContext(
  input: CampaignBuildContextSource,
): CampaignBuildContext | null {
  const spellcastingProgression = resolveCampaignSpellcastingProgression(
    input.rulesetId,
    input.patch.characterCreation.progression.spellcasting,
  )

  return resolveCampaignBuildContextFromContracts({
    ...input,
    spellcastingProgression,
  })
}
