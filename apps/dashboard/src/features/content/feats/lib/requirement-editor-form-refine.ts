import {
  ABILITY_SCORE_MAX,
  ABILITY_SCORE_MIN,
  abilitySchema,
  addCustomRefinementIssue,
  campaignLevelSchema,
  fieldValidationMessages,
  levelValidationMessages,
  MAX_CHARACTER_LEVEL,
} from '@rpg/contracts'
import type { RefinementCtx } from 'zod'

import { MINIMUM_SCORE_FIELD_LABEL, MIN_LEVEL_FIELD_LABEL } from './requirement-editor-constants'
import {
  prerequisiteEditorSchema,
  type PrerequisiteEditorValue,
  type RequirementLeafForm,
} from './requirement-editor-form-schema'
import { isRequirementLeafForm } from './requirement-editor-form-values'
import { requirementEditorValidationMessages } from './requirement-editor-form-messages'

function isMissingNumericOperand(value: unknown): boolean {
  return value === '' || value === undefined || value === null
}

function resolveMinLevelValidationMessage(level: unknown, maxLevel: number): string | null {
  if (isMissingNumericOperand(level)) {
    return requirementEditorValidationMessages.minLevelRequired()
  }

  const numeric = typeof level === 'number' ? level : Number(level)
  if (Number.isNaN(numeric)) {
    return fieldValidationMessages.invalidNumber()
  }

  const parsed = campaignLevelSchema(maxLevel).safeParse(numeric)
  if (parsed.success) {
    return null
  }

  const issue = parsed.error.issues[0]
  if (issue?.code === 'too_small') {
    return fieldValidationMessages.minNumber({ label: MIN_LEVEL_FIELD_LABEL, min: 1 })
  }
  if (issue?.code === 'too_big') {
    if (maxLevel !== MAX_CHARACTER_LEVEL) {
      return levelValidationMessages.overCampaignMax({ maxLevel })
    }
    return fieldValidationMessages.maxNumber({ label: MIN_LEVEL_FIELD_LABEL, max: maxLevel })
  }
  return fieldValidationMessages.integer({ label: MIN_LEVEL_FIELD_LABEL })
}

function resolveAbilityMinimumValidationMessage(minimum: unknown): string | null {
  if (isMissingNumericOperand(minimum)) {
    return fieldValidationMessages.requiredText({ label: MINIMUM_SCORE_FIELD_LABEL })
  }

  const numeric = typeof minimum === 'number' ? minimum : Number(minimum)
  if (Number.isNaN(numeric)) {
    return fieldValidationMessages.invalidNumber()
  }
  if (!Number.isInteger(numeric)) {
    return fieldValidationMessages.integer({ label: MINIMUM_SCORE_FIELD_LABEL })
  }
  if (numeric < ABILITY_SCORE_MIN || numeric > ABILITY_SCORE_MAX) {
    return requirementEditorValidationMessages.abilityMinimumRange({
      min: ABILITY_SCORE_MIN,
      max: ABILITY_SCORE_MAX,
    })
  }
  return null
}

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
    case 'minLevel': {
      const levelMessage = resolveMinLevelValidationMessage(leaf.level, maxLevel)
      if (levelMessage) {
        addCustomIssue(ctx, [...path, 'level'], levelMessage)
      }
      return
    }
    case 'abilityMinimum':
      if (!abilitySchema.safeParse(leaf.ability).success) {
        addCustomIssue(
          ctx,
          [...path, 'ability'],
          requirementEditorValidationMessages.abilityRequired(),
        )
      }
      {
        const minimumMessage = resolveAbilityMinimumValidationMessage(leaf.minimum)
        if (minimumMessage) {
          addCustomIssue(ctx, [...path, 'minimum'], minimumMessage)
        }
      }
      return
    case 'spellcasting':
      return
    case 'feature':
      if (!leaf.featureId?.trim()) {
        addCustomIssue(
          ctx,
          [...path, 'featureId'],
          fieldValidationMessages.requiredText({ label: 'Feature' }),
        )
      }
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
