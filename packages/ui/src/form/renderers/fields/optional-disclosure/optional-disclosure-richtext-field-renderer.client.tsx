'use client'

import { useEffect, useRef, useState } from 'react'
import type { ControllerRenderProps } from 'react-hook-form'
import { useFormState } from 'react-hook-form'

import { normalizeRichTextHtml } from '../../../../components/ui/rich-text-html'
import { OptionalFieldDisclosure } from '../../../../components/ui/optional-field-disclosure.client'
import type { FieldHintPosition } from '../../../../components/ui/field.variants'
import type { FieldSize } from '../../../../components/ui/field.client'
import { LazyRichTextControlAdapter } from '../../control-adapters/lazy-richtext-control-adapter.client'
import {
  optionalDisclosureLeafActions,
  optionalDisclosureShellProps,
} from '../../../config/optional-disclosure-actions.lib'
import { optionalDisclosureLeafFieldConfig } from '../../../config/optional-disclosure-config.lib'
import type { OptionalDisclosureConfig, RichTextFieldConfig } from '../../../field-config'
import { LazyFieldSuspense } from '../../lazy-field.client'
import { OptionalDisclosureControlSurface } from '../../optional-disclosure/optional-disclosure-control-surface.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import { useOptionalDisclosureLeafClear } from '../../optional-disclosure/optional-disclosure-leaf-presence.client'

function richTextHtml(value: unknown): string {
  return normalizeRichTextHtml(typeof value === 'string' ? value : undefined)
}

function valueAtPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (current == null || typeof current !== 'object') return undefined
    return (current as Record<string, unknown>)[segment]
  }, source)
}

type OptionalDisclosureRichTextFieldRendererProps = {
  config: RichTextFieldConfig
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

/** Collapses empty rich text. Clearing the editor does not close it; reset does. */
export function OptionalDisclosureRichTextFieldRenderer({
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
}: OptionalDisclosureRichTextFieldRendererProps) {
  const { value, onChange, onBlur, name } = field
  const expandWhenPopulated = disclosure.expandWhenPopulated !== false
  const [open, setOpen] = useState(() => expandWhenPopulated && richTextHtml(value).length > 0)
  const { defaultValues } = useFormState({ name })
  const defaultsRef = useRef<unknown>(undefined)

  useEffect(() => {
    if (defaultsRef.current === undefined && defaultValues !== undefined) {
      defaultsRef.current = defaultValues
      return
    }
    if (defaultsRef.current === defaultValues) return
    defaultsRef.current = defaultValues
    const next = richTextHtml(valueAtPath(defaultValues, name))
    setOpen(expandWhenPopulated && next.length > 0)
  }, [defaultValues, expandWhenPopulated, name])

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
    onAfterClear: () => setOpen(false),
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
        onOpenChange={setOpen}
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
          <LazyFieldSuspense>
            <LazyRichTextControlAdapter
              id={id}
              label={config.label}
              presentationSize={presentationSize}
              controlSize={controlSize}
              linkable={config.linkable}
              codeBlocks={config.codeBlocks}
              tables={config.tables}
              internalLinkOptions={config.internalLinkOptions}
              contentTypeOptions={config.contentTypeOptions}
              disabled={config.disabled}
              invalid={feedback.controlInvalid}
              describedBy={feedback.controlDescribedBy}
              value={typeof value === 'string' ? value : ''}
              onChange={onChange}
              onBlur={onBlur}
            />
          </LazyFieldSuspense>
        </OptionalDisclosureControlSurface>
      </OptionalFieldDisclosure>
      {confirmDialog}
    </>
  )
}
