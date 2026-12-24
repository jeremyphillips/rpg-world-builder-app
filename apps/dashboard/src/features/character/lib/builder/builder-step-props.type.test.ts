import { describe, expectTypeOf, it } from 'vitest'

import type { EquipmentStepProps } from '../../components/builder/steps/equipment/equipment-step.types'
import type { IdentityStepProps } from '../../components/builder/steps/identity/identity-step'
import type { ReviewStepProps } from '../../components/builder/steps/review/review-step'
import type { SpeciesStepProps } from '../../components/builder/steps/species/species-step'
import type { ClassStepProps } from '../../components/builder/steps/class/class-step'
import type { ProficienciesStepProps } from '../../hooks/use-proficiencies-step.types'
import type { SpellsStepProps } from '../../hooks/use-spells-step.types'

import type { BuilderStepBaseProps, BuilderStepResolvedProps } from './builder-step-props.types'

type ResolvedStepExtraKeys<T extends BuilderStepResolvedProps> = Exclude<
  keyof T,
  keyof BuilderStepResolvedProps
>

describe('builder step props contracts', () => {
  it('keeps resolution-backed step surfaces free of parallel read props', () => {
    expectTypeOf<ResolvedStepExtraKeys<SpeciesStepProps>>().toEqualTypeOf<
      | 'applyGraphChange'
      | 'graphChangeProposalOpen'
      | 'graphChangeFeedback'
      | 'onDismissGraphChangeFeedback'
      | 'onCatalogRefetch'
      | 'onNavigateToStep'
    >()
    expectTypeOf<ResolvedStepExtraKeys<ReviewStepProps>>().toEqualTypeOf<
      'onNavigateToStep' | 'validationHeading'
    >()
    expectTypeOf<ResolvedStepExtraKeys<EquipmentStepProps>>().toEqualTypeOf<
      | 'applyChoiceSelection'
      | 'applyEquipmentAction'
      | 'equipmentPickerFocus'
      | 'onEquipmentPickerFocusConsumed'
      | 'onNavigateToStep'
    >()
    expectTypeOf<ResolvedStepExtraKeys<ProficienciesStepProps>>().toEqualTypeOf<
      'applyChoiceSelection' | 'onNavigateToStep'
    >()
    expectTypeOf<ResolvedStepExtraKeys<SpellsStepProps>>().toEqualTypeOf<
      'applyChoiceSelection' | 'onNavigateToStep'
    >()
    expectTypeOf<ResolvedStepExtraKeys<ClassStepProps>>().toEqualTypeOf<
      | 'applyGraphChange'
      | 'graphChangeProposalOpen'
      | 'graphChangeFeedback'
      | 'onDismissGraphChangeFeedback'
      | 'onCatalogRefetch'
      | 'onNavigateToStep'
      | 'onStepComplete'
    >()
  })

  it('keeps non-resolution steps on base reads only', () => {
    expectTypeOf<Exclude<keyof IdentityStepProps, keyof BuilderStepBaseProps>>().toEqualTypeOf<
      'applyFieldPatch' | 'onStepComplete' | 'onFormContinueValidationFailed'
    >()
  })
})
