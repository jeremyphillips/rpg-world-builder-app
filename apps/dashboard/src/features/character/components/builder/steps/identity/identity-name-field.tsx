/* eslint-disable react-hooks/refs -- React Hook Form forwards the controller ref to the control input. */
import { useController, useFormContext } from 'react-hook-form'

import type { CharacterBuildContext, CharacterBuilderDraft } from '@rpg/contracts'
import { TextFieldTrailingActionControl } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'

import { useSpeciesNameTrailingAction } from '../../../../hooks/use-species-name-trailing-action'
import type { IdentityFormValues } from '../../../../lib/steps/identity-form-fields'

export type IdentityNameFieldProps = {
  buildContext: CharacterBuildContext
  draft: CharacterBuilderDraft
}

export function IdentityNameField({ buildContext, draft }: IdentityNameFieldProps) {
  const form = useFormContext<IdentityFormValues>()
  const controlProps = useFieldControlProps()
  const speciesId = draft.species.speciesId ?? ''
  const { trailingAction } = useSpeciesNameTrailingAction({
    speciesId,
    buildContext,
    form,
  })
  const { field } = useController({ name: 'name', control: form.control })
  const actionErrorId = trailingAction.error ? `${controlProps.id}-action-error` : undefined
  const actionDisabled =
    trailingAction.disabled || trailingAction.pending || Boolean(controlProps.disabled)

  return (
    <TextFieldTrailingActionControl
      ref={field.ref}
      id={controlProps.id}
      size={controlProps.controlSize}
      inputInvalid={Boolean(controlProps['aria-invalid'])}
      disabled={controlProps.disabled}
      fieldDescribedBy={controlProps['aria-describedby']}
      required={Boolean(controlProps.required)}
      trailingAction={trailingAction}
      actionDisabled={actionDisabled}
      actionErrorId={actionErrorId}
      inputProps={{
        placeholder: 'Enter a name',
        value: field.value ?? '',
        onChange: field.onChange,
        onBlur: field.onBlur,
        'aria-required': controlProps['aria-required'],
      }}
    />
  )
}
