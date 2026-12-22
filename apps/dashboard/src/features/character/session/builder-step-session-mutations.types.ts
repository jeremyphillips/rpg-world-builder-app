import type {
  applyEquipmentStepAction,
  BuilderGraphChange,
  CharacterBuilderDraft,
  EquipmentAcquisitionBuilderContext,
  EquipmentBudgetSummary,
  EquipmentStepActionResult,
} from '@rpg/contracts'

import type { BuilderSessionGraphResult } from './apply-builder-session-edit.lib'

export type BuilderEquipmentStepAction = Parameters<typeof applyEquipmentStepAction>[0]['action']

export type BuilderEquipmentActionOptions = {
  budget?: EquipmentBudgetSummary
  acquisitionContext?: EquipmentAcquisitionBuilderContext
}

/** Typed draft mutations steps receive from the builder shell (no generic partial dumps). */
export type BuilderStepSessionMutations = {
  applyFieldPatch: (patch: Partial<CharacterBuilderDraft>, touchCurrentStep?: boolean) => void
  applyChoiceSelection: (choiceSetId: string, selection: readonly string[]) => void
  applyGraphChange: (change: BuilderGraphChange) => BuilderSessionGraphResult
  applyEquipmentAction: (
    action: BuilderEquipmentStepAction,
    options?: BuilderEquipmentActionOptions,
    /** When set, the orchestrator commits only if the store draft is still this reference. */
    draftAtAction?: CharacterBuilderDraft,
  ) => EquipmentStepActionResult
}
