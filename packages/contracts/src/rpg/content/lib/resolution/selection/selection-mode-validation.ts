import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../../lib/add-custom-refinement-issue'
import { resolutionValidationMessages } from '../validation-messages'
import type { ResolutionSelectionMode } from '../../../../vocab/resolution'

type ResolutionModeField = 'target' | 'origin' | 'areaOfEffect'

export type ResolutionModeValidationInput = {
  selectionMode: ResolutionSelectionMode
  target?: unknown
  origin?: unknown
  areaOfEffect?: unknown
}

type ModeFieldRule = {
  field: ResolutionModeField
  message: (mode: ResolutionSelectionMode) => string
}

const MODE_FIELD_RULES: Record<
  ResolutionSelectionMode,
  { required?: ModeFieldRule[]; forbidden?: ModeFieldRule[] }
> = {
  targets: {
    required: [
      {
        field: 'target',
        message: () => resolutionValidationMessages.targetRequiredForTargetsMode(),
      },
    ],
    forbidden: [
      {
        field: 'origin',
        message: (mode) => resolutionValidationMessages.originForbiddenForMode({ mode }),
      },
      {
        field: 'areaOfEffect',
        message: (mode) => resolutionValidationMessages.areaForbiddenForMode({ mode }),
      },
    ],
  },
  point: {
    required: [
      {
        field: 'origin',
        message: () => resolutionValidationMessages.originRequiredForPointMode(),
      },
    ],
    forbidden: [
      {
        field: 'target',
        message: (mode) => resolutionValidationMessages.targetForbiddenForMode({ mode }),
      },
    ],
  },
  self: {
    forbidden: [
      {
        field: 'target',
        message: (mode) => resolutionValidationMessages.targetForbiddenForMode({ mode }),
      },
      {
        field: 'origin',
        message: (mode) => resolutionValidationMessages.originForbiddenForMode({ mode }),
      },
    ],
  },
  none: {
    forbidden: [
      {
        field: 'target',
        message: (mode) => resolutionValidationMessages.targetForbiddenForMode({ mode }),
      },
      {
        field: 'origin',
        message: (mode) => resolutionValidationMessages.originForbiddenForMode({ mode }),
      },
      {
        field: 'areaOfEffect',
        message: (mode) => resolutionValidationMessages.areaForbiddenForMode({ mode }),
      },
    ],
  },
}

function hasModeField(
  resolution: ResolutionModeValidationInput,
  field: ResolutionModeField,
): boolean {
  return Boolean(resolution[field])
}

export function validateResolutionModeFields(
  resolution: ResolutionModeValidationInput,
  ctx: z.RefinementCtx,
): void {
  const rules = MODE_FIELD_RULES[resolution.selectionMode]

  for (const rule of rules.required ?? []) {
    if (hasModeField(resolution, rule.field)) continue
    addCustomRefinementIssue(ctx, rule.message(resolution.selectionMode), [rule.field])
  }

  for (const rule of rules.forbidden ?? []) {
    if (!hasModeField(resolution, rule.field)) continue
    addCustomRefinementIssue(ctx, rule.message(resolution.selectionMode), [rule.field])
  }
}
