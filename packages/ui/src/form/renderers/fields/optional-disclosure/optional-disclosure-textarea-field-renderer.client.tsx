'use client'

import { useEffect, useRef } from 'react'
import type { ControllerRenderProps } from 'react-hook-form'
import { useFormState } from 'react-hook-form'

import { OptionalFieldDisclosure } from '../../../../components/ui/optional-field-disclosure.client'
import type { FieldHintPosition } from '../../../../components/ui/field.variants'
import type { FieldSize } from '../../../../components/ui/field.client'
import { TextareaControlAdapter } from '../../control-adapters/textarea-control-adapter.client'
import {
  optionalDisclosureLeafActions,
  optionalDisclosureShellProps,
} from '../../../config/optional-disclosure-actions.lib'
import { optionalDisclosureLeafFieldConfig } from '../../../config/optional-disclosure-config.lib'
import type { OptionalDisclosureConfig, TextareaFieldConfig } from '../../../field-config'
import { OptionalDisclosureControlSurface } from '../../optional-disclosure/optional-disclosure-control-surface.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import {
  useOptionalDisclosureLeafClear,
  useOptionalDisclosureManualOpen,
} from '../../optional-disclosure/optional-disclosure-leaf-presence.client'

type OptionalDisclosureTextareaFieldRendererProps = {
  config: TextareaFieldConfig
  disclosure: OptionalDisclosureConfig
  field: ControllerRenderProps
  id: string
  error?: string
  invalid?: boolean
  describedBy?: string
  hint?: string
  hintPosition?: FieldHintPosition
  presentationSize: FieldSize
  controlSize: FieldSize
}

export function OptionalDisclosureTextareaFieldRenderer({
  config,
  disclosure,
  field,
  id,
  error,
  invalid,
  describedBy,
  hint,
  hintPosition,
  presentationSize,
  controlSize,
}: OptionalDisclosureTextareaFieldRendererProps) {
  const { ref: registerRef, value, onChange, onBlur, name } = field
  const hasValue = Boolean(String(value ?? '').trim())
  const { open, setManualOpen } = useOptionalDisclosureManualOpen({ disclosure, hasValue })
  const { defaultValues } = useFormState({ name })
  const defaultsRef = useRef<unknown>(undefined)

  useEffect(() => {
    if (defaultsRef.current === undefined && defaultValues !== undefined) {
      defaultsRef.current = defaultValues
      return
    }
    if (defaultsRef.current === defaultValues) return
    defaultsRef.current = defaultValues
    setManualOpen(false)
  }, [defaultValues, setManualOpen])

  const feedback = resolveOptionalDisclosureOpenControlFeedback({
    open,
    controlId: id,
    error,
    invalid,
    hint,
    hintPosition,
    describedBy,
  })
  const leafConfig = optionalDisclosureLeafFieldConfig(config)
  const { attemptClear, confirmDialog } = useOptionalDisclosureLeafClear({
    disclosure,
    clearingFields: [config],
    onClearValue: () => onChange(''),
    onAfterClear: () => setManualOpen(false),
  })

  return (
    <>
      <OptionalFieldDisclosure
        controlId={id}
        fieldLabel={config.label}
        {...optionalDisclosureShellProps(
          optionalDisclosureLeafActions({ label: config.label, optionalDisclosure: disclosure }),
        )}
        open={open}
        onOpenChange={setManualOpen}
        onRemove={attemptClear}
        size={presentationSize}
        controlSize={controlSize}
        labeled={disclosure.labeled}
        hint={open ? (feedback.disclosureHint ?? feedback.controlHint) : feedback.disclosureHint}
        error={feedback.disclosureError}
      >
        <OptionalDisclosureControlSurface
          width={leafConfig.width}
          chrome={leafConfig.chrome}
          presentationSize={presentationSize}
        >
          <TextareaControlAdapter
            id={id}
            aria-label={config.label}
            presentationSize={presentationSize}
            controlSize={controlSize}
            placeholder={config.placeholder}
            rows={config.rows}
            disabled={config.disabled}
            invalid={feedback.controlInvalid}
            describedBy={feedback.controlDescribedBy}
            ref={registerRef}
            value={value ?? ''}
            onChange={onChange}
            onBlur={onBlur}
          />
        </OptionalDisclosureControlSurface>
      </OptionalFieldDisclosure>
      {confirmDialog}
    </>
  )
}
