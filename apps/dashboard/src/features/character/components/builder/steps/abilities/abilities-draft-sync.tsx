import { useEffect, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import {
  resolveAbilityGenerationMethod,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuilderDraftAbilities,
} from '@rpg/contracts'

import type { AbilitiesFormValues } from '../../../../lib/steps/abilities-form-fields'
import {
  abilitiesDraftToFormValues,
  abilitiesFormValuesToDraft,
  areAbilitiesDraftsEqual,
} from '../../../../lib/steps/abilities-form-values'
import { AbilitiesScoreFieldRegistry } from './abilities-score-field-registry'

type AbilitiesDraftSyncProps = {
  context: CharacterBuildContext
  draftAbilities: CharacterBuilderDraftAbilities
  applyFieldPatch: (patch: Partial<CharacterBuilderDraft>, touchCurrentStep?: boolean) => void
}

/**
 * Keeps abilities form state and the persisted builder draft in sync (both directions).
 * Method is context-derived but stored on the draft for validation and finalization.
 */
export function AbilitiesDraftSync({
  context,
  draftAbilities,
  applyFieldPatch,
}: AbilitiesDraftSyncProps) {
  const { control, getValues, reset } = useFormContext<AbilitiesFormValues>()
  const watchedValues = useWatch({ control }) as AbilitiesFormValues | undefined
  const applyFieldPatchRef = useRef(applyFieldPatch)
  const priorDraftRef = useRef(draftAbilities)
  const draftAbilitiesRef = useRef(draftAbilities)
  const resolvedMethod = resolveAbilityGenerationMethod(
    context.characterCreationRules.abilityGeneration,
  )

  useEffect(() => {
    applyFieldPatchRef.current = applyFieldPatch
    draftAbilitiesRef.current = draftAbilities
  })

  useEffect(() => {
    const previousDraft = priorDraftRef.current
    const draftChanged = !areAbilitiesDraftsEqual(previousDraft, draftAbilities)
    const formValues = watchedValues ?? getValues()
    const formAbilities = abilitiesFormValuesToDraft(formValues, resolvedMethod)

    if (draftChanged) {
      priorDraftRef.current = draftAbilities
      if (!areAbilitiesDraftsEqual(draftAbilities, formAbilities)) {
        reset(abilitiesDraftToFormValues(draftAbilities))
      }
      return
    }

    if (!areAbilitiesDraftsEqual(draftAbilities, formAbilities)) {
      applyFieldPatchRef.current({ abilities: formAbilities })
    }
  }, [draftAbilities, getValues, reset, resolvedMethod, watchedValues])

  useEffect(() => {
    return () => {
      const formAbilities = abilitiesFormValuesToDraft(getValues(), resolvedMethod)
      if (areAbilitiesDraftsEqual(draftAbilitiesRef.current, formAbilities)) return
      applyFieldPatchRef.current({ abilities: formAbilities })
    }
  }, [getValues, resolvedMethod])

  return <AbilitiesScoreFieldRegistry />
}
