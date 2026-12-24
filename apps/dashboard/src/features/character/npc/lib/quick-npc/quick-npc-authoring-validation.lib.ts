import {
  isClassProgressionApplicable,
  resolvePlayableBuilderContent,
  resolveCharacterLevelConstraints,
  type CharacterBuildContext,
} from '@rpg/contracts'

import type { QuickNpcCreateFormOrganization } from './quick-npc-create-context'
import type { QuickNpcSetupValues } from './quick-npc-form-fields'
import {
  isQuickNpcMembershipTitleSetupComplete,
  isQuickNpcOrganizationMemberSetup,
  quickNpcSetupSchema,
} from './quick-npc-form-fields'

export const QUICK_NPC_AUTHORING_SETUP_INVALID_MESSAGE =
  'Setup choices changed or are no longer available. Return to setup to continue.' as const

export function normalizeQuickNpcSetupForValidation(
  setup: QuickNpcSetupValues,
  organization?: QuickNpcCreateFormOrganization,
): QuickNpcSetupValues {
  if (!isQuickNpcOrganizationMemberSetup(setup)) return setup
  if (setup.npcTemplateId?.trim()) return setup

  const membershipTitle = setup.membershipTitle?.trim()
  if (!membershipTitle || !organization?.members?.titles?.length) return setup

  const matchedTitle = organization.members.titles.find(
    (title) => title.id === membershipTitle || title.label === membershipTitle,
  )
  const templateId = matchedTitle?.npcRecommendation?.templateId
  if (!templateId) return setup

  return { ...setup, npcTemplateId: templateId }
}

/**
 * Re-validates Setup-owned fields at authoring submit time. Setup failures should
 * return the user to the Setup phase — not surface on authoring tabs.
 */
export function isQuickNpcSetupStillValid(
  setup: QuickNpcSetupValues,
  context: CharacterBuildContext,
  options?: { organization?: QuickNpcCreateFormOrganization },
): boolean {
  const normalized = normalizeQuickNpcSetupForValidation(setup, options?.organization)

  if (
    isQuickNpcOrganizationMemberSetup(normalized) &&
    !isQuickNpcMembershipTitleSetupComplete(normalized.membershipTitle)
  ) {
    return false
  }

  const { minLevel, maxLevel } = resolveCharacterLevelConstraints({
    characterKind: context.characterKind,
    rulesScope: context.rulesScope,
    characterCreationRules: context.characterCreationRules,
  })
  const parsed = quickNpcSetupSchema(maxLevel, minLevel).safeParse(normalized)
  if (!parsed.success) return false

  const available = resolvePlayableBuilderContent(context)
  const speciesAvailable = available.species.some((entry) => entry.id === normalized.speciesId)
  if (!speciesAvailable) return false

  if (!isClassProgressionApplicable(normalized.level)) {
    return true
  }

  return available.classes.some((entry) => entry.id === normalized.classId)
}
