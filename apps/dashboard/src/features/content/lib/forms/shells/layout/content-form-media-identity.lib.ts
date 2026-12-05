import {
  contentTypeSubject,
  type CatalogLayer,
  type ContentTypeKey,
  type SystemRulesetId,
} from '@rpg/contracts'
import type { ContentMediaDomain } from '@rpg/contracts'
import type { MediaManagerContentContext } from '@/features/media'

/** Campaign-scoped media identity for edit headers and mounted readiness tests. */
export function buildContentMediaIdentityContext(input: {
  domain: ContentMediaDomain
  catalogLayer?: CatalogLayer
  contentType: ContentTypeKey
  slug?: string
  entityRulesetId?: SystemRulesetId
  campaignRulesetId?: SystemRulesetId
}): MediaManagerContentContext | undefined {
  if (input.catalogLayer === undefined) return undefined

  const rulesetId = input.entityRulesetId ?? input.campaignRulesetId
  const campaignImageSetId = input.campaignRulesetId ?? input.entityRulesetId

  return {
    domain: input.domain,
    catalogLayer: input.catalogLayer,
    subject: contentTypeSubject(input.contentType),
    slug: input.slug?.trim() ? input.slug : undefined,
    rulesetId,
    campaignImageSetId,
  }
}
