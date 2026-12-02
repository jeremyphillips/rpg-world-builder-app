import {
  SENSE_CREATURE_TRAIT_TEMPLATE_ENTRIES,
  type RegisteredSenseTemplateId,
} from './sense-templates'

/** Browse-only grouping for acquisition menus; does not declare host eligibility. */
export type CreatureTraitAcquisitionNavigationGroup = {
  id: string
  label: string
  members: readonly RegisteredSenseTemplateId[]
}

const senseNavigationMemberIds = Object.keys(
  SENSE_CREATURE_TRAIT_TEMPLATE_ENTRIES,
) as RegisteredSenseTemplateId[]

export const SENSES_ACQUISITION_NAVIGATION_GROUP = {
  id: 'senses',
  label: 'Senses',
  members: senseNavigationMemberIds,
} as const satisfies CreatureTraitAcquisitionNavigationGroup
