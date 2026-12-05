import { useEffect, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import type { CharacterBuilderDraft, CharacterBuilderDraftIdentity } from '@rpg/contracts'

import type { IdentityFormValues } from '../../../../lib/steps/identity-form-fields'
import {
  areIdentityDraftsEqual,
  emptyNarrativeFormValues,
  identityDraftToFormValues,
  identityFormValuesToDraft,
} from '../../../../lib/steps/identity-form-values'

type IdentityDraftSyncProps = {
  draftIdentity: CharacterBuilderDraftIdentity
  applyFieldPatch: (patch: Partial<CharacterBuilderDraft>, touchCurrentStep?: boolean) => void
}

/** Keeps identity form state and the persisted builder draft in sync (both directions). */
export function IdentityDraftSync({ draftIdentity, applyFieldPatch }: IdentityDraftSyncProps) {
  const { control, reset } = useFormContext<IdentityFormValues>()
  const gender = useWatch({ control, name: 'gender' })
  const name = useWatch({ control, name: 'name' })
  const narrative = useWatch({ control, name: 'narrative' })
  const alignment = useWatch({ control, name: 'alignment' })
  const media = useWatch({ control, name: 'media' })
  const applyFieldPatchRef = useRef(applyFieldPatch)
  const priorDraftRef = useRef(draftIdentity)

  useEffect(() => {
    applyFieldPatchRef.current = applyFieldPatch
  })

  useEffect(() => {
    const previousDraft = priorDraftRef.current
    const draftChanged = !areIdentityDraftsEqual(previousDraft, draftIdentity)
    const formIdentity = identityFormValuesToDraft({
      gender,
      name: name ?? '',
      narrative: narrative ?? emptyNarrativeFormValues(),
      alignment,
      media,
    })

    if (draftChanged) {
      priorDraftRef.current = draftIdentity
      if (!areIdentityDraftsEqual(draftIdentity, formIdentity)) {
        reset(identityDraftToFormValues(draftIdentity))
      }
      return
    }

    if (!areIdentityDraftsEqual(draftIdentity, formIdentity)) {
      applyFieldPatchRef.current({ identity: formIdentity })
    }
  }, [alignment, draftIdentity, gender, media, name, narrative, reset])

  return null
}
