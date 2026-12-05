import type {
  CharacterBuildCatalogIndex,
  CharacterBuildContext,
  BuilderGraphChange,
  CharacterBuilderDraft,
  CharacterBuildPreview,
  CharacterBuildResolution,
  ChoiceSet,
  EquipmentPickerFocusIntent,
} from '@rpg/contracts'
import type {
  CharacterBuilderStepId,
  CharacterBuildValidationIssue,
} from '@rpg/contracts/rpg/character-builder'
import { AbilitiesStep } from '../../steps/abilities/abilities-step'
import { ClassStep } from '../../steps/class/class-step'
import { IdentityStep } from '../../steps/identity/identity-step'
import { ProficienciesStep } from '../../steps/proficiencies/proficiencies-step'
import { EquipmentStep } from '../../steps/equipment/equipment-step'
import { ReviewStep } from '../../steps/review/review-step'
import { SpeciesStep } from '../../steps/species/species-step'
import { SpellsStep } from '../../steps/spells/spells-step'
import { ConnectionsStep } from '../../steps/connections/connections-step'
import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'

export type CharacterBuilderStepContentProps = {
  stepId: CharacterBuilderStepId
  context: CharacterBuildContext
  spellsById: CharacterBuildCatalogIndex['spells']
  draft: CharacterBuilderDraft
  preview: CharacterBuildPreview | null
  resolution: CharacterBuildResolution
  resolvedChoiceSets: readonly ChoiceSet[]
  validationIssues: CharacterBuildValidationIssue[]
  validationAlertHeading: string
  onDraftChange: (patch: Partial<CharacterBuilderDraft>) => void
  onGraphChange: (change: BuilderGraphChange) => void
  onStepComplete: (patch?: Partial<CharacterBuilderDraft>) => void
  onFormContinueValidationFailed: (patch: Partial<CharacterBuilderDraft>) => void
  onNavigateToStep: CharacterBuilderNavigateToStep
  equipmentPickerFocus?: EquipmentPickerFocusIntent
  onEquipmentPickerFocusConsumed?: () => void
}

export function CharacterBuilderStepContent({
  stepId,
  context,
  spellsById,
  draft,
  preview,
  resolution,
  resolvedChoiceSets,
  validationIssues,
  validationAlertHeading,
  onDraftChange,
  onGraphChange,
  onStepComplete,
  onFormContinueValidationFailed,
  onNavigateToStep,
  equipmentPickerFocus,
  onEquipmentPickerFocusConsumed,
}: CharacterBuilderStepContentProps) {
  switch (stepId) {
    case 'identity':
      return (
        <IdentityStep
          context={context}
          draft={draft}
          validationIssues={validationIssues}
          onDraftChange={onDraftChange}
          onStepComplete={onStepComplete}
          onFormContinueValidationFailed={onFormContinueValidationFailed}
        />
      )
    case 'connections':
      return (
        <ConnectionsStep
          context={context}
          draft={draft}
          validationIssues={validationIssues}
          onDraftChange={onDraftChange}
        />
      )
    case 'species':
      return (
        <SpeciesStep
          context={context}
          spellsById={spellsById}
          draft={draft}
          resolvedChoiceSets={resolvedChoiceSets}
          validationIssues={validationIssues}
          onGraphChange={onGraphChange}
        />
      )
    case 'class':
      return (
        <ClassStep
          context={context}
          draft={draft}
          validationIssues={validationIssues}
          onGraphChange={onGraphChange}
        />
      )
    case 'abilities':
      return (
        <AbilitiesStep
          context={context}
          draft={draft}
          validationIssues={validationIssues}
          onDraftChange={onDraftChange}
          onStepComplete={onStepComplete}
          onFormContinueValidationFailed={onFormContinueValidationFailed}
        />
      )
    case 'review':
      return (
        <ReviewStep
          context={context}
          draft={draft}
          preview={preview}
          resolution={resolution}
          validationIssues={validationIssues}
          validationHeading={validationAlertHeading}
          onNavigateToStep={onNavigateToStep}
        />
      )
    case 'proficiencies':
      return (
        <ProficienciesStep
          context={context}
          draft={draft}
          resolution={resolution}
          validationIssues={validationIssues}
          onDraftChange={onDraftChange}
          onNavigateToStep={onNavigateToStep}
        />
      )
    case 'equipment':
      return (
        <EquipmentStep
          context={context}
          draft={draft}
          resolvedChoiceSets={resolvedChoiceSets}
          validationIssues={validationIssues}
          onDraftChange={onDraftChange}
          onNavigateToStep={onNavigateToStep}
          equipmentPickerFocus={equipmentPickerFocus}
          onEquipmentPickerFocusConsumed={onEquipmentPickerFocusConsumed}
        />
      )
    case 'spells':
      return (
        <SpellsStep
          context={context}
          draft={draft}
          preview={preview}
          resolvedChoiceSets={resolvedChoiceSets}
          validationIssues={validationIssues}
          onDraftChange={onDraftChange}
          onNavigateToStep={onNavigateToStep}
        />
      )
    default:
      return null
  }
}
