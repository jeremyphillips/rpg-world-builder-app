import type { RulesetPatchRead } from '../../../campaign/patches/ruleset'
import type { ResolvedSpellcastingProgressionConfig } from '../../../campaign/rules/spellcasting-progression'
import type { ContentPlayActor } from '../../content-access/content-play-actor'
import type { CharacterOwnershipTarget } from '../../character-acquisition/ownership'
import type { SystemRulesetId } from '../../../primitives/ruleset'
import type { CharacterBuildAcquisition } from '../../../character-builder/acquisition'
import { DEFAULT_ABILITY_GENERATION_RULES } from '../ability/ability-generation'
import type {
  CampaignBuildContext,
  CampaignNpcBuildContext,
  CampaignPcBuildContext,
  CharacterBuildCatalog,
  StandaloneBuildContext,
} from '../context'

type CampaignBuildContextSource = {
  campaignId: string
  rulesetId: SystemRulesetId
  catalog: CharacterBuildCatalog
  patch: RulesetPatchRead
  spellcastingProgression: ResolvedSpellcastingProgressionConfig
  characterKind: CampaignBuildContext['characterKind']
  ownershipTarget: CharacterOwnershipTarget | { type: 'user'; userId: string }
  acquisition: CharacterBuildAcquisition
  playActor?: ContentPlayActor
}

function resolveCampaignPcPlayActor(
  playActor: ContentPlayActor | undefined,
): CampaignPcBuildContext['playActor'] {
  if (playActor?.kind === 'pc' || playActor?.kind === 'new_pc') {
    return playActor
  }
  return { kind: 'new_pc' }
}

/** Campaign character-creation rules and spellcasting progression from a resolved patch. */
export function resolveCampaignBuildRules(
  patch: RulesetPatchRead,
  spellcastingProgression: ResolvedSpellcastingProgressionConfig,
) {
  return {
    characterCreationRules: {
      ...patch.characterCreation,
      abilityGeneration: {
        ...DEFAULT_ABILITY_GENERATION_RULES,
        standardArray: [...patch.characterCreation.standardArray],
      },
      armorClass: patch.mechanics.armorClass,
    },
    spellcastingProgression,
  }
}

export function resolveStandaloneBuildContext(input: {
  rulesetId: SystemRulesetId
  catalog: CharacterBuildCatalog
  patch: RulesetPatchRead
  spellcastingProgression: ResolvedSpellcastingProgressionConfig
}): StandaloneBuildContext {
  const rules = resolveCampaignBuildRules(input.patch, input.spellcastingProgression)

  return {
    characterKind: 'pc',
    rulesScope: { type: 'ruleset', rulesetId: input.rulesetId },
    ownershipTarget: { type: 'user' },
    rulesetId: input.rulesetId,
    catalog: input.catalog,
    characterCreationRules: rules.characterCreationRules,
    spellcastingProgression: rules.spellcastingProgression,
    permissions: { canCreateCharacter: true },
    playActor: { kind: 'new_pc' },
  }
}

/** Assembles a campaign build context from loaded patch + catalog data. */
export function resolveCampaignBuildContext(
  input: CampaignBuildContextSource,
): CampaignBuildContext | null {
  const {
    campaignId,
    rulesetId,
    catalog,
    patch,
    spellcastingProgression,
    characterKind,
    ownershipTarget,
    acquisition,
    playActor,
  } = input

  const rulesScope = { type: 'campaign' as const, campaignId, rulesetId }
  const rules = resolveCampaignBuildRules(patch, spellcastingProgression)
  const shared = {
    rulesScope,
    rulesetId,
    catalog,
    characterCreationRules: rules.characterCreationRules,
    spellcastingProgression: rules.spellcastingProgression,
    permissions: { canCreateCharacter: true },
  }

  if (characterKind === 'npc' && acquisition.kind === 'campaign_npc') {
    const npcContext: CampaignNpcBuildContext = {
      ...shared,
      characterKind: 'npc',
      ownershipTarget: { type: 'campaign', campaignId },
      acquisition,
      playActor: playActor?.kind === 'npc' ? playActor : { kind: 'npc' },
    }
    return npcContext
  }

  if (
    characterKind === 'pc' &&
    acquisition.kind === 'campaign_pc_onboarding' &&
    ownershipTarget.type === 'user' &&
    'userId' in ownershipTarget
  ) {
    const pcContext: CampaignPcBuildContext = {
      ...shared,
      characterKind: 'pc',
      ownershipTarget,
      acquisition,
      playActor: resolveCampaignPcPlayActor(playActor),
    }
    return pcContext
  }

  return null
}
