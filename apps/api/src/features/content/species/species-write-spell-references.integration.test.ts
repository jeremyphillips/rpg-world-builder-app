import { describe, expect, it } from 'vitest'

import { getSpeciesBySlug } from '@rpg/catalog/species'

import { makeTestCampaign } from '../../../test/fixtures/campaigns'
import { useIntegrationDb } from '../../../test/setup/integration-db'
import { HttpError } from '../../../lib/http-error'
import type { ContentWriteContext } from '../lib/content-write-config'
import { speciesValidateBeforeWrite } from './species-write-hooks'

useIntegrationDb()

describe('species write spell references', () => {
  it('rejects publish writes with unknown heritage spell ids', async () => {
    const campaign = await makeTestCampaign()
    const tiefling = getSpeciesBySlug('srd-cc-5.2.1', 'tiefling')
    expect(tiefling?.heritage).toBeDefined()
    if (!tiefling?.heritage) throw new Error('expected tiefling heritage seed')

    const body = {
      creatureType: tiefling.creatureType,
      sizes: tiefling.sizes,
      movement: tiefling.movement,
      heritage: {
        ...tiefling.heritage,
        options: tiefling.heritage.options.map((option, index) => {
          if (index !== 0 || option.kind !== 'custom') return option
          return {
            ...option,
            grantGroups: option.grantGroups?.map((group, groupIndex) => ({
              ...group,
              grants: group.grants?.map((grant, grantIndex) =>
                index === 0 && groupIndex === 0 && grantIndex === 0 && grant.kind === 'spells'
                  ? { ...grant, spellIds: ['srd-cc-5.2.1:bogus-spell-reference'] }
                  : grant,
              ),
            })),
          }
        }),
      },
    }

    const writeCtx: ContentWriteContext = {
      campaignId: campaign.id,
      rulesetId: 'srd-cc-5.2.1',
      mode: 'create',
      validationIntent: 'publish',
      input: body,
      normalized: body,
      effectiveBody: body,
    }

    try {
      await speciesValidateBeforeWrite(writeCtx)
      throw new Error('expected validation_error')
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError)
      const httpError = error as HttpError
      expect(httpError.code).toBe('validation_error')
      expect(httpError.details).toEqual({
        issues: [
          expect.objectContaining({
            code: 'unknown_spell',
            path: expect.stringMatching(
              /heritage\.options\.\d+\.grantGroups\.\d+\.grants\.\d+\.spellIds/,
            ),
          }),
        ],
      })
    }
  })
})
