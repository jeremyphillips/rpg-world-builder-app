import {
  resolveStandaloneBuildContext,
  type CharacterBuildContext,
  type SystemRulesetId,
} from '@rpg/contracts'
import { resolveIndexedCampaignSpellcastingProgressionConfig } from '@rpg/catalog/spellcasting-progressions'

import { getStandaloneRulesetPatchRead } from '../../ruleset/ruleset.service'
import { loadRulesetCharacterBuildCatalog } from './load-ruleset-character-build-catalog.lib'

export function resolveStandalonePcBuildContext(rulesetId: SystemRulesetId): CharacterBuildContext {
  const patch = getStandaloneRulesetPatchRead(rulesetId)
  const spellcastingProgression = resolveIndexedCampaignSpellcastingProgressionConfig(
    rulesetId,
    patch.characterCreation.progression.spellcasting,
  )

  return resolveStandaloneBuildContext({
    rulesetId,
    catalog: loadRulesetCharacterBuildCatalog(rulesetId),
    patch,
    spellcastingProgression,
  })
}
