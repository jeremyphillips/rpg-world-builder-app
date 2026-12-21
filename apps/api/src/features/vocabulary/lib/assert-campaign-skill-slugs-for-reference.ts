import { collectCatalogReferenceIssues, type SkillProficiency } from '@rpg/contracts'

const monsterRecommendationSkillReferencePolicy = {
  subject: 'skill',
  checks: {
    unknown: ['publish'],
    unresolvedOverlayTarget: ['publish'],
    notReferenceable: ['publish'],
    notCampaignEligible: ['publish'],
    catalogUnavailable: ['publish'],
  },
} as const

const monsterRecommendationSkillReferenceMessages = {
  unknown: 'Unknown skill.',
  unresolvedOverlayTarget: 'This skill exists in the catalog but its overlay could not be applied.',
  notReferenceable: 'Publish this skill before using it on a monster.',
  notCampaignEligible: 'This skill is not available in this campaign.',
  catalogUnavailable: 'Skills could not be loaded. Try again before publishing.',
} as const

import { HttpError } from '../../../lib/http-error'
import { attachCampaignAccessForTargetType } from '../../content/lib/content-campaign-access.service'
import {
  catalogOverlayFailureSlugs,
  resolveCatalogForCampaignWithOverlayContext,
} from '../../content/content.service'
import { skillProficiencyRegistration } from '../../content/skill-proficiencies/skill-proficiencies.config'

/** Rejects skill slugs missing or not referenceable in the campaign skill catalog. */
export async function assertMonsterRecommendationSkillRefsInCampaign(
  campaignId: string,
  skillRefs: readonly string[],
): Promise<void> {
  if (skillRefs.length === 0) {
    return
  }

  const { records, overlayFailures } = await resolveCatalogForCampaignWithOverlayContext(
    skillProficiencyRegistration.read,
    campaignId,
  )
  const withCampaignAccess = await attachCampaignAccessForTargetType(
    campaignId,
    'skill-proficiencies',
    records,
  )
  const skillBySlug = new Map<string, SkillProficiency>(
    withCampaignAccess.map((row) => [row.slug, row]),
  )

  const refs = skillRefs.map((slug, index) => ({
    path: `monsterRecommendations.skillRefs.${index}`,
    key: slug,
  }))

  const issues = collectCatalogReferenceIssues({
    policy: monsterRecommendationSkillReferencePolicy,
    intent: 'publish',
    catalogStatus: 'ready',
    refs,
    resolve: (key) => skillBySlug.get(key),
    unavailablePlacement: {
      kind: 'aggregate',
      path: 'monsterRecommendations.skillRefs',
    },
    messages: monsterRecommendationSkillReferenceMessages,
    unresolvedOverlayTargetKeys: catalogOverlayFailureSlugs(overlayFailures),
  })

  if (issues.length === 0) {
    return
  }

  throw new HttpError(
    400,
    'validation_error',
    'Monster recommendation skill references are invalid.',
    {
      issues,
    },
  )
}
