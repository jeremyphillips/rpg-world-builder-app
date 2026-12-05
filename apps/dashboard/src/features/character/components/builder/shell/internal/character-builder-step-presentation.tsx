import type { ReactNode } from 'react'

import type { CharacterBuilderStepId } from '@rpg/contracts/rpg/character-builder'

import { AbilitiesStep } from '../../steps/abilities/abilities-step'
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
  Component: (props: CharacterBuilderStepContentProps) => ReactNode
  continue: 'form' | 'direct'
}

export const CHARACTER_BUILDER_STEP_PRESENTATION: Record<
  CharacterBuilderStepId,
  CharacterBuilderStepPresentation
> = {
  identity: {
    Component: (props) => (
      <IdentityStep
        context={props.context}
        draft={props.draft}
        validationIssues={props.validationIssues}
        applyFieldPatch={props.applyFieldPatch}
        onStepComplete={props.onStepComplete}
        onFormContinueValidationFailed={props.onFormContinueValidationFailed}
      />
    ),
    continue: 'form',
  },
  connections: {
    Component: (props) => (
      <ConnectionsStep
        context={props.context}
        draft={props.draft}
        validationIssues={props.validationIssues}
        applyFieldPatch={props.applyFieldPatch}
      />
    ),
    continue: 'direct',
  },
  species: {
    Component: (props) => (
      <SpeciesStep
        context={props.context}
        spellsById={props.spellsById}
        draft={props.draft}
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        onGraphChange={props.onGraphChange}
      />
    ),
    continue: 'direct',
  },
  class: {
    Component: (props) => (
      <ClassStep
        context={props.context}
        draft={props.draft}
        validationIssues={props.validationIssues}
        onGraphChange={props.onGraphChange}
      />
    ),
    continue: 'direct',
  },
  abilities: {
    Component: (props) => (
      <AbilitiesStep
        context={props.context}
        draft={props.draft}
        validationIssues={props.validationIssues}
        applyFieldPatch={props.applyFieldPatch}
        onStepComplete={props.onStepComplete}
        onFormContinueValidationFailed={props.onFormContinueValidationFailed}
      />
    ),
    continue: 'form',
  },
  review: {
    Component: (props) => (
      <ReviewStep
        context={props.context}
        draft={props.draft}
        preview={props.preview}
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        validationHeading={props.validationAlertHeading}
        onNavigateToStep={props.onNavigateToStep}
      />
    ),
    continue: 'direct',
  },
  proficiencies: {
    Component: (props) => (
      <ProficienciesStep
        context={props.context}
        draft={props.draft}
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        applyChoiceSelection={props.applyChoiceSelection}
        onNavigateToStep={props.onNavigateToStep}
      />
    ),
    continue: 'direct',
  },
  equipment: {
    Component: (props) => (
      <EquipmentStep
        context={props.context}
        draft={props.draft}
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
    Component: (props) => (
      <SpellsStep
        context={props.context}
        draft={props.draft}
        resolution={props.resolution}
        validationIssues={props.validationIssues}
        applyChoiceSelection={props.applyChoiceSelection}
        onNavigateToStep={props.onNavigateToStep}
      />
    ),
    continue: 'direct',
  },
} satisfies Record<CharacterBuilderStepId, CharacterBuilderStepPresentation>
