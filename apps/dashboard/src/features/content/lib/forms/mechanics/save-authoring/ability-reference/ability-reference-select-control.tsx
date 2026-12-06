import {
  FieldHintText,
  FieldMessageRegion,
  Select,
  SelectTrigger,
  SelectValue,
  useFieldRootContext,
} from '@rpg/ui'
import { useFieldControlProps, useFieldPresentationSize } from '@rpg/ui/form'

import type { AbilityPreviewContextAdapter } from '@rpg/contracts'

import type { AbilitySourcePreviewRole } from '@/lib/forms/project-ability-preview'

import {
  findAbilityReferenceOptionLabel,
  renderAbilityReferenceSelectContent,
} from './ability-reference-select-options-render'
import type { AbilityReferenceSelectGroupLayout } from './ability-reference-select-options'
import { useAbilityReferenceSelect } from './use-ability-reference-select'
import type { AbilityReferencePolicy } from '../compose-envelope-save-authoring-fields'

export type AbilityReferenceSelectControlProps = {
  name: string
  proficientName?: string
  role: AbilitySourcePreviewRole | 'spell-save-dc' | 'spell-attack'
  layout: AbilityReferenceSelectGroupLayout
  context: AbilityPreviewContextAdapter
  currentActionId?: string
  referencePolicy?: AbilityReferencePolicy
  placeholder?: string
  hint?: string
  onBlocked?: (message: string) => void
  sourceActionId?: string
  beforeValueChange?: (next: string, current: unknown) => boolean
}

/** Ability reference select for control-composition slots — shell owns field chrome. */
export function AbilityReferenceSelectControl({
  name,
  proficientName,
  role,
  layout,
  context,
  currentActionId,
  referencePolicy,
  placeholder = 'Choose',
  hint: hintOverride,
  onBlocked,
  sourceActionId,
  beforeValueChange,
}: AbilityReferenceSelectControlProps) {
  const controlProps = useFieldControlProps()
  const presentationSize = useFieldPresentationSize()
  const { hintId, hasError } = useFieldRootContext('AbilityReferenceSelectControl')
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
  const resolvedHint = hintOverride ?? hint
  const selectedLabel = value ? findAbilityReferenceOptionLabel(options, value) : undefined
  const slotHintId = resolvedHint ? `${controlProps.id}-slot-hint` : undefined
  const describedBy = [
    controlProps['aria-describedby'],
    slotHintId && !hasError ? slotHintId : undefined,
  ]
    .filter(Boolean)
    .join(' ')

  const select = (
    <Select
      value={value || undefined}
      disabled={controlProps.disabled}
      onValueChange={onValueChange}
    >
      <SelectTrigger
        id={controlProps.id}
        size={controlProps.controlSize}
        aria-describedby={describedBy || undefined}
        aria-invalid={controlProps['aria-invalid']}
        aria-required={controlProps['aria-required']}
        required={controlProps.required}
        disabled={controlProps.disabled}
      >
        <SelectValue placeholder={placeholder}>{selectedLabel}</SelectValue>
      </SelectTrigger>
      {renderAbilityReferenceSelectContent(options)}
    </Select>
  )

  if (!resolvedHint) {
    return select
  }

  return (
    <>
      {select}
      <FieldMessageRegion size={presentationSize}>
        <FieldHintText
          id={slotHintId ?? hintId}
          size={presentationSize}
          className="min-w-0 max-w-full break-words"
        >
          {resolvedHint}
        </FieldHintText>
      </FieldMessageRegion>
    </>
  )
}
