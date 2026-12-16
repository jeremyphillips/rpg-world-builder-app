import type { AbilityPreviewContextAdapter } from '@rpg/contracts'
import { SelectField } from '@rpg/ui'
import {
  resolveFieldErrorMessage,
  resolveNestedFieldErrorMessage,
  useFieldControlSize,
} from '@rpg/ui/form'
import { useFormContext } from 'react-hook-form'

import type { AbilitySourcePreviewRole } from '@/lib/forms/project-ability-preview'

import type { AbilityReferenceSelectGroupLayout } from './ability-reference-select-options'
import { useAbilityReferenceSelect } from './use-ability-reference-select'
import type { AbilityReferencePolicy } from '../compose-envelope-save-authoring-fields'

export type AbilityReferenceSelectFieldProps = {
  name: string
  proficientName?: string
  role: AbilitySourcePreviewRole | 'spell-save-dc' | 'spell-attack'
  layout: AbilityReferenceSelectGroupLayout
  context: AbilityPreviewContextAdapter
  currentActionId?: string
  referencePolicy?: AbilityReferencePolicy
  label?: string
  placeholder?: string
  required?: boolean
  width?: 'auto' | 'full' | '1/2' | '1/3' | '2/3'
  hint?: string
  onBlocked?: (message: string) => void
  sourceActionId?: string
  beforeValueChange?: (next: string, current: unknown) => boolean
}

/** Legacy field shell — migrates to {@link AbilityReferenceSelectControl} under control slots. */
export function AbilityReferenceSelectField({
  name,
  proficientName,
  role,
  layout,
  context,
  currentActionId = '',
  referencePolicy = 'ability-and-shared-casting',
  label = 'Ability',
  placeholder = 'Choose',
  required = true,
  width = 'full',
  hint: hintOverride,
  onBlocked,
  sourceActionId,
  beforeValueChange,
}: AbilityReferenceSelectFieldProps) {
  const controlSize = useFieldControlSize()
  const { formState } = useFormContext()
  const { value, options, hint, onValueChange } = useAbilityReferenceSelect({
    name,
    proficientName,
    role,
    layout,
    context,
    currentActionId,
    referencePolicy,
    hintOverride,
    onBlocked,
    sourceActionId,
    beforeValueChange,
  })

  const fieldId = `${name.replaceAll('.', '-')}-ability-reference`
  const error = resolveFieldErrorMessage(resolveNestedFieldErrorMessage(formState.errors, name))

  return (
    <SelectField
      id={fieldId}
      name={name}
      label={label}
      required={required}
      placeholder={placeholder}
      hint={hintOverride ?? hint}
      options={options}
      value={value}
      size={controlSize}
      width={width}
      error={error}
      invalid={Boolean(error)}
      onValueChange={onValueChange}
    />
  )
}
