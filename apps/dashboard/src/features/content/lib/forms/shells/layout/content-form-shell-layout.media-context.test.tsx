import { describe, expect, it } from 'vitest'

import { emptyContentMediaSchema } from '@rpg/contracts'

import { resolveMediaContentAvailability } from '@/features/media/lib/resolve-media-content-availability.lib'

import { buildContentMediaIdentityContext } from './content-form-shell-layout.lib'

describe('buildContentMediaIdentityContext', () => {
  it('stays incomplete for system content until slug and ruleset identity are present', () => {
    const pending = buildContentMediaIdentityContext({
      domain: 'species',
      catalogLayer: 'system',
      contentType: 'species',
    })

    expect(pending).toMatchObject({
      catalogLayer: 'system',
      slug: undefined,
      rulesetId: undefined,
      campaignImageSetId: undefined,
    })
    expect(
      resolveMediaContentAvailability({
        media: emptyContentMediaSchema,
        domain: 'species',
        contentContext: pending,
      }).contextStatus,
    ).toBe('incomplete')

    const complete = buildContentMediaIdentityContext({
      domain: 'species',
      catalogLayer: 'system',
      contentType: 'species',
      slug: 'goliath',
      entityRulesetId: 'srd-cc-5.2.1',
      campaignRulesetId: 'srd-cc-5.2.1',
    })

    expect(complete).toMatchObject({
      slug: 'goliath',
      rulesetId: 'srd-cc-5.2.1',
      campaignImageSetId: 'srd-cc-5.2.1',
    })
    expect(
      resolveMediaContentAvailability({
        media: emptyContentMediaSchema,
        domain: 'species',
        contentContext: complete,
      }).contextStatus,
    ).toBe('complete')
  })

  it('uses campaign ruleset as image set fallback when entity ruleset is absent', () => {
    const context = buildContentMediaIdentityContext({
      domain: 'species',
      catalogLayer: 'system',
      contentType: 'species',
      slug: 'goliath',
      campaignRulesetId: 'srd-cc-5.2.1',
    })

    expect(context?.rulesetId).toBe('srd-cc-5.2.1')
    expect(context?.campaignImageSetId).toBe('srd-cc-5.2.1')
  })
})
