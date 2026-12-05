import { describe, expect, it } from 'vitest'

import {
  createOrganizationDraftInputSchema,
  createOrganizationInputSchema,
  organizationBodyDraftSchema,
  organizationBodySchema,
  organizationDraftStoredSchema,
  organizationReferenceResolutionSchema,
  organizationSchema,
  updateOrganizationDraftInputSchema,
  updateOrganizationInputSchema,
} from '../organization'

const timestamps = {
  createdAt: '2026-07-28T12:00:00.000Z',
  updatedAt: '2026-07-28T12:00:00.000Z',
}

describe('organization body contracts', () => {
  it('requires organizationDomain for publish-complete bodies', () => {
    expect(
      organizationBodySchema.parse({
        name: 'The Lantern Guild',
        organizationDomain: 'occupational',
      }),
    ).toEqual({
      name: 'The Lantern Guild',
      organizationDomain: 'occupational',
      functions: [],
      practices: [],
      members: {
        classAffinityIds: [],
        speciesAffinityIds: [],
        titles: [{ id: 'omt_schema-default', label: 'Member', priority: 10 }],
      },
      connections: { locations: [] },
    })

    expect(organizationBodySchema.safeParse({ name: 'The Lantern Guild' }).success).toBe(false)
  })

  it('allows an optional reusable form independently of domain', () => {
    expect(
      organizationBodySchema.parse({
        name: 'Crown of Lankhmar',
        organizationDomain: 'government',
        organizationForm: 'association',
      }),
    ).toMatchObject({
      organizationDomain: 'government',
      organizationForm: 'association',
    })
  })

  it('allows drafts to carry form while domain remains incomplete', () => {
    expect(
      organizationBodyDraftSchema.safeParse({
        name: 'Draft Association',
        organizationForm: 'association',
      }).success,
    ).toBe(true)
  })

  it('allows drafts without organizationDomain and normalizes blank names', () => {
    expect(organizationBodyDraftSchema.parse({ name: '  ' })).toEqual({
      name: 'Untitled Organization',
      functions: [],
      practices: [],
      members: {
        classAffinityIds: [],
        speciesAffinityIds: [],
        titles: [{ id: 'omt_schema-default', label: 'Member', priority: 10 }],
      },
      connections: { locations: [] },
    })
  })

  it('strips legacy activities from organization bodies', () => {
    const parsed = organizationBodySchema.parse({
      name: 'Legacy Guild',
      organizationDomain: 'occupational',
      activities: ['trade'],
      functions: ['trade'],
    })

    expect(parsed).not.toHaveProperty('activities')
    expect(parsed.functions).toEqual(['trade'])
  })

  it('accepts ordered functions and practices independently and rejects duplicates', () => {
    expect(
      organizationBodySchema.parse({
        name: 'Ember Works',
        organizationDomain: 'commercial',
        functions: ['production'],
        practices: ['blacksmithing', 'brewing'],
      }),
    ).toMatchObject({
      functions: ['production'],
      practices: ['blacksmithing', 'brewing'],
    })

    expect(
      organizationBodySchema.safeParse({
        name: 'Duplicate Works',
        organizationDomain: 'commercial',
        practices: ['brewing', 'brewing'],
      }).success,
    ).toBe(false)

    expect(
      organizationBodySchema.safeParse({
        name: 'Duplicate Functions',
        organizationDomain: 'commercial',
        functions: ['trade', 'trade'],
      }).success,
    ).toBe(false)

    expect(
      organizationBodySchema.safeParse({
        name: 'Duplicate Affinities',
        organizationDomain: 'commercial',
        members: { classAffinityIds: ['class-a', 'class-a'], speciesAffinityIds: [] },
      }).success,
    ).toBe(false)
  })
})

describe('organization stored contracts', () => {
  const meta = {
    id: 'organization-1',
    slug: 'lantern-guild',
    rulesetId: 'srd-cc-5.2.1',
    catalogLayer: 'homebrew' as const,
    campaignId: 'campaign-1',
    ...timestamps,
  }

  it('parses published and draft records with their respective completeness rules', () => {
    expect(
      organizationSchema.parse({
        ...meta,
        status: 'published',
        name: 'The Lantern Guild',
        organizationDomain: 'occupational',
      }).organizationDomain,
    ).toBe('occupational')

    expect(
      organizationDraftStoredSchema.parse({
        ...meta,
        status: 'draft',
        name: '',
      }),
    ).toMatchObject({
      name: 'Untitled Organization',
      status: 'draft',
    })
  })
})

describe('organization reference resolution', () => {
  it('preserves a missing saved reference', () => {
    expect(
      organizationReferenceResolutionSchema.parse({
        organizationId: 'organization-missing',
        organization: null,
      }),
    ).toEqual({ organizationId: 'organization-missing', organization: null })
  })

  it('carries an optional membership title', () => {
    expect(
      organizationReferenceResolutionSchema.parse({
        organizationId: 'organization-1',
        title: 'Guildmaster',
        organization: null,
      }),
    ).toEqual({
      organizationId: 'organization-1',
      title: 'Guildmaster',
      organization: null,
    })
  })
})

describe('organization authoring inputs', () => {
  it('requires a domain for publish create but not draft create', () => {
    expect(
      createOrganizationInputSchema.safeParse({
        slug: 'lantern-guild',
        name: 'The Lantern Guild',
      }).success,
    ).toBe(false)

    expect(
      createOrganizationInputSchema.safeParse({
        slug: 'lantern-guild',
        name: 'The Lantern Guild',
        organizationDomain: 'occupational',
      }).success,
    ).toBe(true)

    expect(
      createOrganizationDraftInputSchema.parse({
        slug: 'untitled-organization',
        name: '',
      }).name,
    ).toBe('Untitled Organization')
  })

  it('supports partial publish and draft updates without connections or members defaults', () => {
    expect(updateOrganizationInputSchema.parse({ organizationDomain: 'academic' })).toEqual({
      organizationDomain: 'academic',
    })
    expect(updateOrganizationDraftInputSchema.parse({ description: '<p>Notes</p>' })).toEqual({
      description: '<p>Notes</p>',
    })
  })

  it('strips connections and titles from classification PATCH parse output', () => {
    expect(
      updateOrganizationInputSchema.parse({
        organizationDomain: 'academic',
        connections: { locations: [{ id: 'conn-1', locationId: 'loc-1', kind: 'headquarters' }] },
        members: {
          classAffinityIds: ['class-fighter'],
          titles: [{ id: 'omt_a', label: 'Custom', priority: 10 }],
        },
      }),
    ).toEqual({
      organizationDomain: 'academic',
      members: {
        classAffinityIds: ['class-fighter'],
        titles: [{ id: 'omt_a', label: 'Custom', priority: 10 }],
      },
    })

    expect(
      updateOrganizationDraftInputSchema.parse({
        description: '<p>Notes</p>',
        connections: { locations: [{ id: 'conn-1', locationId: 'loc-1', kind: 'headquarters' }] },
      }),
    ).toEqual({ description: '<p>Notes</p>' })
  })

  it('accepts domain and form as independent partial-update fields', () => {
    expect(
      updateOrganizationInputSchema.safeParse({
        organizationDomain: 'military',
        organizationForm: 'association',
      }).success,
    ).toBe(true)
  })

  it('defaults nested members on stored bodies', () => {
    expect(
      organizationBodySchema.parse({
        name: 'Lantern Guild',
        organizationDomain: 'occupational',
      }).members,
    ).toEqual({
      classAffinityIds: [],
      speciesAffinityIds: [],
      titles: [{ id: 'omt_schema-default', label: 'Member', priority: 10 }],
    })
  })

  it('accepts create input with explicit members.titles', () => {
    expect(
      createOrganizationInputSchema.safeParse({
        slug: 'lantern-guild',
        name: 'The Lantern Guild',
        organizationDomain: 'occupational',
        members: {
          titles: [{ id: 'omt_a', label: 'Custom', priority: 10 }],
        },
      }).success,
    ).toBe(true)
  })

  it('accepts partial members affinity updates without titles', () => {
    expect(
      updateOrganizationInputSchema.parse({
        members: { classAffinityIds: ['class-fighter'] },
      }),
    ).toMatchObject({ members: { classAffinityIds: ['class-fighter'] } })
    expect(
      updateOrganizationInputSchema.parse({ members: { classAffinityIds: ['class-fighter'] } })
        .members,
    ).not.toHaveProperty('titles')
  })

  it('does not accept legacy flat membershipTitles on stored bodies', () => {
    const parsed = organizationBodySchema.parse({
      name: 'Legacy Guild',
      organizationDomain: 'occupational',
      membershipTitles: [{ id: 'omt_legacy', label: 'Boss', priority: 50 }],
    })
    expect(parsed).not.toHaveProperty('membershipTitles')
    expect(parsed.members.titles).toEqual([
      { id: 'omt_schema-default', label: 'Member', priority: 10 },
    ])
  })
})
