import type { ReactNode } from 'react'

import type { CharacterBuilderStepId } from '@rpg/contracts/rpg/character-builder'

import { AbilitiesStep } from '../../steps/abilities/abilities-step'
import { FeatsStep } from '../../steps/feats/feats-step'
import { ClassStep } from '../../steps/class/class-step'
import { ConnectionsStep } from '../../steps/connections/connections-step'
import { EquipmentStep } from '../../steps/equipment/equipment-step'
import { IdentityStep } from '../../steps/identity/identity-step'
import { ProficienciesStep } from '../../steps/proficiencies/proficiencies-step'
import { ReviewStep } from '../../steps/review/review-step'
import { SpeciesStep } from '../../steps/species/species-step'
import { SpellsStep } from '../../steps/spells/spells-step'
import type { CharacterBuilderStepContentProps } from './step-content'

export type CharacterBuilderStepPresentation = {
  /** Adapts the dispatcher bag into the step’s declared props (compile-checked at the call site). */
  render: (props: CharacterBuilderStepContentProps) => ReactNode
  continue: 'form' | 'direct'
}

export const CHARACTER_BUILDER_STEP_PRESENTATION: Record<
  CharacterBuilderStepId,
  CharacterBuilderStepPresentation
> = {
  identity: {
    render: (props) => (
      <IdentityStep
        context={props.resolution.context}
        draft={props.resolution.draft}
        validationIssues={props.validationIssues}
        applyFieldPatch={props.applyFieldPatch}
        onStepComplete={(patch) => props.onStepComplete(patch)}
        onFormContinueValidationFailed={props.onFormContinueValidationFailed}
      />
    ),
    continue: 'form',
  },
  connections: {
    render: (props) => (
      <ConnectionsStep
        context={props.resolution.context}
        draft={props.resolution.draft}
        validationIssues={props.validationIssues}
        applyFieldPatch={props.applyFieldPatch}
      />
    ),
    continue: 'direct',
  },
  species: {
    render: (props) => (
      <SpeciesStep
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        applyGraphChange={props.applyGraphChange}
        graphChangeProposalOpen={props.graphChangeProposalOpen}
        graphChangeFeedback={props.graphChangeFeedback}
        onDismissGraphChangeFeedback={props.onDismissGraphChangeFeedback}
        onCatalogRefetch={props.onCatalogRefetch}
        onNavigateToStep={props.onNavigateToStep}
      />
    ),
    continue: 'direct',
  },
  class: {
    render: (props) => (
      <ClassStep
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        applyGraphChange={props.applyGraphChange}
        graphChangeProposalOpen={props.graphChangeProposalOpen}
        graphChangeFeedback={props.graphChangeFeedback}
        onDismissGraphChangeFeedback={props.onDismissGraphChangeFeedback}
        onCatalogRefetch={props.onCatalogRefetch}
        onStepComplete={props.onStepComplete}
        onNavigateToStep={props.onNavigateToStep}
      />
    ),
    continue: 'direct',
  },
  abilities: {
    render: (props) => (
      <AbilitiesStep
        context={props.resolution.context}
        draft={props.resolution.draft}
        validationIssues={props.validationIssues}
        applyFieldPatch={props.applyFieldPatch}
        onStepComplete={(patch) => props.onStepComplete(patch)}
        onFormContinueValidationFailed={props.onFormContinueValidationFailed}
      />
    ),
    continue: 'form',
  },
  feats: {
    render: (props) => (
      <FeatsStep
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        applyGraphChange={props.applyGraphChange}
        onNavigateToStep={props.onNavigateToStep}
        onStepComplete={props.onStepComplete}
        featsOccurrenceKey={props.featsOccurrenceKey}
        onFeatsOccurrenceFocusConsumed={props.onFeatsOccurrenceFocusConsumed}
      />
    ),
    continue: 'form',
  },
  review: {
    render: (props) => (
      <ReviewStep
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        validationHeading={props.validationAlertHeading}
        onNavigateToStep={props.onNavigateToStep}
      />
    ),
    continue: 'direct',
  },
  proficiencies: {
    render: (props) => (
      <ProficienciesStep
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        applyChoiceSelection={props.applyChoiceSelection}
        onNavigateToStep={props.onNavigateToStep}
      />
    ),
    continue: 'direct',
  },
  equipment: {
    render: (props) => (
      <EquipmentStep
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        applyChoiceSelection={props.applyChoiceSelection}
        applyEquipmentAction={props.applyEquipmentAction}
        onNavigateToStep={props.onNavigateToStep}
        equipmentPickerFocus={props.equipmentPickerFocus}
        onEquipmentPickerFocusConsumed={props.onEquipmentPickerFocusConsumed}
      />
    ),
    continue: 'direct',
  },
  spells: {
    render: (props) => (
      <SpellsStep
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        applyChoiceSelection={props.applyChoiceSelection}
        onNavigateToStep={props.onNavigateToStep}
      />
    ),
    continue: 'direct',
  },
} satisfies Record<CharacterBuilderStepId, CharacterBuilderStepPresentation>
