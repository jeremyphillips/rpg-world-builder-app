/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { emptyContentMediaSchema, type SystemRulesetId } from '@rpg/contracts'
import { Form } from '@rpg/ui/form'
import type { FieldValues, UseFormReturn } from 'react-hook-form'

import { QueryClientProvider } from '@tanstack/react-query'
import { resolveMediaContentAvailability } from '@/features/media/lib/resolve-media-content-availability.lib'
import type { MediaManagerProps } from '@/features/media/lib/media-manager.types'
import { makeTestQueryClient } from '@/test/render'

import { CampaignAccessFormProvider } from '../../../campaign-access/campaign-access-form-context'
import { makeContentFormCtx } from '../../../fixtures/content-form-ctx'
import { speciesFormDef } from '../../../../species/lib/species-form-def'
import {
  buildContentMediaIdentityContext,
  ContentFormHeader,
} from './content-form-shell-layout.lib'

const mediaManagerMock = vi.hoisted(() => ({
  props: undefined as MediaManagerProps | undefined,
}))

vi.mock('@/features/media/components/media-manager/media-manager', () => ({
  MediaManager: (props: MediaManagerProps) => {
    mediaManagerMock.props = props
    return <div data-testid="media-manager-stub" />
  },
}))

const formSchema = z.object({
  name: z.string(),
  slug: z.string().optional(),
  media: z.unknown(),
})

function SpeciesHeaderHarness({
  entitySlug,
  entityRulesetId,
}: {
  entitySlug?: string
  entityRulesetId?: SystemRulesetId
}) {
  const ctx = makeContentFormCtx({
    entitySlug,
    entityRulesetId,
    rulesetId: 'srd-cc-5.2.1',
  })

  return (
    <QueryClientProvider client={makeTestQueryClient()}>
      <CampaignAccessFormProvider>
        <Form
          schema={formSchema}
          fields={[]}
          defaultValues={{
            name: 'Tiefling',
            slug: entitySlug ?? '',
            media: emptyContentMediaSchema,
          }}
          onSubmit={() => undefined}
          header={(form) => (
            <ContentFormHeader
              def={speciesFormDef}
              ctx={ctx}
              form={form as unknown as UseFormReturn<FieldValues>}
              campaignId="camp-1"
              entityCatalogLayer="system"
              mediaDomain="species"
              formMode="edit"
            />
          )}
        />
      </CampaignAccessFormProvider>
    </QueryClientProvider>
  )
}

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

describe('ContentFormHeader media identity', () => {
  beforeEach(() => {
    mediaManagerMock.props = undefined
  })

  it('transitions mounted media context from incomplete to complete when slug and ruleset arrive', () => {
    const { rerender } = render(<SpeciesHeaderHarness />)

    expect(screen.getByTestId('media-manager-stub')).toBeInTheDocument()
    expect(
      resolveMediaContentAvailability({
        media: emptyContentMediaSchema,
        domain: 'species',
        contentContext: mediaManagerMock.props?.contentContext,
      }).contextStatus,
    ).toBe('incomplete')

    rerender(<SpeciesHeaderHarness entitySlug="goliath" entityRulesetId="srd-cc-5.2.1" />)

    expect(mediaManagerMock.props?.contentContext).toMatchObject({
      slug: 'goliath',
      rulesetId: 'srd-cc-5.2.1',
      catalogLayer: 'system',
    })
    expect(
      resolveMediaContentAvailability({
        media: emptyContentMediaSchema,
        domain: 'species',
        contentContext: mediaManagerMock.props?.contentContext,
      }).contextStatus,
    ).toBe('complete')
  })
})
