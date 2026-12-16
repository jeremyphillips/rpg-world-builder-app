'use client'

import type { ReactElement } from 'react'

import { Checkbox } from '../../../components/choice/checkbox.client'
import { FormField } from '../../../components/field/anatomy/form-field'
import type { FieldControlRegionParticipation } from '../../../components/field/anatomy/field-region-participation.lib'
import { splitOptionalDisclosureSummary } from '../../../components/field/anatomy/optional-disclosure-inherited.lib'
import { OptionalDisclosureInheritedLine } from '../../../components/field/anatomy/optional-disclosure-inherited-line.client'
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

  const shellProps = { ...shell, id, label: config.label, size: presentationSize, controlSize }

  if (copyOnlyOpen) {
    const copyParticipation = resolveCopyOnlyOpenParticipation({
      summary: presence.chrome?.summary,
      controlId: id,
      presentationSize,
    })
    if (copyParticipation.kind === 'copyOnly') {
      return (
        <FormField {...shellProps} wrapControl={false} controlParticipation={copyParticipation} />
      )
    }
    return (
      <FormField {...shellProps} wrapControl={false} controlParticipation={{ kind: 'absent' }} />
    )
  }

  if (!presence.open) {
    return (
      <FormField {...shellProps} wrapControl={false} controlParticipation={{ kind: 'absent' }} />
    )
  }

  return (
    <FormField
      {...shellProps}
      wrapControl
      controlParticipation={{ kind: 'interactive', band: 'single-line' }}
    >
      <Checkbox
        id={id}
        checked={field.value === true}
        disabled={config.disabled}
        aria-describedby={shell.describedBy}
        aria-invalid={shell.invalid}
        onBlur={field.onBlur}
        onCheckedChange={(checked) => field.onChange(checked === true)}
      />
    </FormField>
  )
}
