import {
  ABILITY_SCORE_MAX,
  ABILITY_SCORE_MIN,
  abilitySchema,
  addCustomRefinementIssue,
  campaignLevelSchema,
  MAX_CHARACTER_LEVEL,
} from '@rpg/contracts'
import type { RefinementCtx } from 'zod'

import {
  prerequisiteEditorSchema,
  type PrerequisiteEditorValue,
  type RequirementLeafForm,
} from './requirement-editor-form-schema'
import { isRequirementLeafForm } from './requirement-editor-form-values'
import { requirementEditorValidationMessages } from './requirement-editor-form-messages'

function addCustomIssue(ctx: RefinementCtx, path: (string | number)[], message: string): void {
  addCustomRefinementIssue(ctx, message, path)
}

function validateLeaf(
  leaf: RequirementLeafForm,
  groupIndex: number,
  leafIndex: number,
  ctx: RefinementCtx,
  maxLevel: number = MAX_CHARACTER_LEVEL,
): void {
  const path = ['groups', groupIndex, 'requirements', leafIndex]

  if (!isRequirementLeafForm(leaf)) {
    addCustomIssue(
      ctx,
      [...path, 'type'],
      requirementEditorValidationMessages.conditionTypeRequired(),
    )
    return
  }

  switch (leaf.type) {
    case 'minLevel':
      if (!campaignLevelSchema(maxLevel).safeParse(leaf.level).success) {
        addCustomIssue(
          ctx,
          [...path, 'level'],
          requirementEditorValidationMessages.minLevelRequired(),
        )
      }
      return
    case 'abilityMinimum':
      if (!abilitySchema.safeParse(leaf.ability).success) {
        addCustomIssue(
          ctx,
          [...path, 'ability'],
          requirementEditorValidationMessages.abilityRequired(),
        )
      }
      if (leaf.minimum < ABILITY_SCORE_MIN || leaf.minimum > ABILITY_SCORE_MAX) {
        addCustomIssue(
          ctx,
          [...path, 'minimum'],
          requirementEditorValidationMessages.abilityMinimumRange({
            min: ABILITY_SCORE_MIN,
            max: ABILITY_SCORE_MAX,
          }),
        )
      }
      return
    case 'spellcasting':
      return
  }
}

/** Zod superRefine hook for prerequisite editor groups and leaf rows. */
export function refineRequirementEditor(
  value: PrerequisiteEditorValue,
  ctx: RefinementCtx,
  maxLevel: number = MAX_CHARACTER_LEVEL,
): void {
  value.groups.forEach((group, groupIndex) => {
    if (group.requirements.length === 0) {
      addCustomIssue(
        ctx,
        ['groups', groupIndex, 'requirements'],
        requirementEditorValidationMessages.requirementRequired(),
      )
    }

    group.requirements.forEach((leaf, leafIndex) => {
      validateLeaf(leaf, groupIndex, leafIndex, ctx, maxLevel)
    })
  })
}

/** Validates prerequisite editor groups and leaf rows after structural parse. */
export function createPrerequisiteEditorSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return prerequisiteEditorSchema.superRefine((value, ctx) => {
    refineRequirementEditor(value, ctx, maxLevel)
  })
}
