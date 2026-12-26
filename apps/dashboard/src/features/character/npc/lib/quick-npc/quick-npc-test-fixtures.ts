import { makeClassStored } from '@/test/fixtures/factories/additional/class-stored'

import { populatedBuilderCatalog } from '../../../lib/fixtures/character-builder-fixtures'
import type {
  QuickNpcCreateContext,
  QuickNpcCreateFormOrganization,
} from './quick-npc-create-context'
import type {
  QuickNpcOrganizationMemberSetupValues,
  QuickNpcSetupValues,
  QuickNpcStandaloneSetupValues,
} from './quick-npc-form-fields'

/** Minimal fighter class for Quick NPC lib tests — no feat-grant features that block finalization. */
export const quickNpcMinimalFighterClass = makeClassStored({
  slug: 'quick-fighter',
  name: 'Quick Fighter',
  primaryAbilities: ['str'],
  features: [],
  characterCreation: {
    proficiencies: {
      skills: {
        choices: [{ id: 'class-skills', choose: 1, from: ['athletics'] }],
      },
    },
  },
})

export const quickNpcBuilderCatalogFixture = {
  ...populatedBuilderCatalog,
  classes: [quickNpcMinimalFighterClass],
}

export const quickNpcTestOrganization = {
  id: 'organization-lantern-guild',
  name: 'Lantern Guild',
  organizationDomain: 'occupational' as const,
  members: {
    classAffinityIds: [] as string[],
    speciesAffinityIds: [] as string[],
    titles: [
      {
        id: 'omt_guildmaster',
        label: 'Guildmaster',
        description: 'Head of the guild.',
        priority: 50 as const,
        npcRecommendation: { templateId: 'criminal' as const, level: 5 },
      },
    ],
  },
}

export function quickNpcOrganizationMemberCreateContext(
  organization: QuickNpcCreateFormOrganization = quickNpcTestOrganization,
): Extract<QuickNpcCreateContext, { kind: 'organization-member' }> {
  return { kind: 'organization-member', organization }
}

export function quickNpcStandaloneCreateContext(): Extract<
  QuickNpcCreateContext,
  { kind: 'standalone' }
> {
  return { kind: 'standalone' }
}

export function quickNpcMemberSetupValues(
  overrides: Partial<QuickNpcOrganizationMemberSetupValues> = {},
): QuickNpcOrganizationMemberSetupValues {
  return {
    contextKind: 'organization-member',
    speciesId: '',
    membershipTitle: undefined,
    classId: '',
    level: 0,
    ...overrides,
  }
}

export function quickNpcStandaloneSetupValues(
  overrides: Partial<QuickNpcStandaloneSetupValues> = {},
): QuickNpcStandaloneSetupValues {
  return {
    contextKind: 'standalone',
    speciesId: '',
    classId: '',
    level: 0,
    ...overrides,
  }
}

export function quickNpcMemberSetupWithChosenTitle(
  overrides: Partial<Omit<QuickNpcOrganizationMemberSetupValues, 'membershipTitle'>> = {},
): QuickNpcSetupValues {
  return quickNpcMemberSetupValues({
    membershipTitle: 'omt_guildmaster',
    ...overrides,
  })
}
