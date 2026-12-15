'use client'

import type { ReactElement } from 'react'

import { Checkbox } from '../../../components/ui/checkbox.client'
import { FormField } from '../../../components/ui/form-field'
import type { FieldControlRegionParticipation } from '../../../components/ui/field-region-participation.lib'
import { splitOptionalDisclosureSummary } from '../../../components/ui/optional-disclosure-inherited.lib'
import { OptionalDisclosureInheritedLine } from '../../../components/ui/optional-disclosure-inherited-line.client'
import type { BooleanFieldConfig } from '../../field-config'
import type { RegisteredFieldChrome } from '../presence/field-presence.types'
import { useFieldPresenceFrame } from '../presence/use-field-presence-frame.client'
import { useFieldPresenceState } from '../presence/use-field-presence-state.client'

function resolveCopyOnlyOpenParticipation(input: {
  summary?: string
  controlId: string
  presentationSize: RegisteredFieldChrome['presentationSize']
}): FieldControlRegionParticipation {
  if (!input.summary) return { kind: 'absent' }
  return {
    kind: 'copyOnly',
    node: (
      <OptionalDisclosureInheritedLine
        id={`${input.controlId}-summary`}
        size={input.presentationSize}
        {...splitOptionalDisclosureSummary(input.summary)}
      />
    ),
  }
}

export function renderBooleanOptionalDisclosureField(
  props: { config: BooleanFieldConfig } & RegisteredFieldChrome,
): ReactElement | null {
  const disclosure = props.config.optionalDisclosure
  if (!disclosure) return null

  return <BooleanOptionalDisclosureField {...props} disclosure={disclosure} />
}

function BooleanOptionalDisclosureField({
  config,
  shell,
  field,
  id,
  presentationSize,
  controlSize,
  disclosure,
}: {
  config: BooleanFieldConfig
  disclosure: NonNullable<BooleanFieldConfig['optionalDisclosure']>
} & RegisteredFieldChrome): ReactElement {
  const frame = useFieldPresenceFrame()
  const presence = useFieldPresenceState(frame)
  const copyOnlyOpen =
    presence.active && presence.open && disclosure.openParticipation === 'copyOnly'

  const controlParticipation = copyOnlyOpen
    ? resolveCopyOnlyOpenParticipation({
        summary: presence.chrome?.summary,
        controlId: id,
        presentationSize,
      })
    : undefined

  const control =
    copyOnlyOpen || !presence.open ? (
      <span className="sr-only" aria-hidden />
    ) : (
      <Checkbox
        id={id}
        checked={field.value === true}
        disabled={config.disabled}
        aria-describedby={shell.describedBy}
        aria-invalid={shell.invalid}
        onBlur={field.onBlur}
        onCheckedChange={(checked) => field.onChange(checked === true)}
      />
    )

  return (
    <FormField
      {...shell}
      id={id}
      label={config.label}
      size={presentationSize}
      controlSize={controlSize}
      wrapControl={!copyOnlyOpen && presence.open}
      controlParticipation={controlParticipation}
    >
      {control}
    </FormField>
  )
}
