'use client'

import { useEffect, useRef, useState } from 'react'
import type { ControllerRenderProps } from 'react-hook-form'
import { useController, useFormState } from 'react-hook-form'

import { normalizeRichTextHtml } from '../../../../components/ui/rich-text-html'
import { FieldReadOnlyValueField } from '../../../../components/ui/field-read-only-value.client'
import { OptionalFieldDisclosure } from '../../../../components/ui/optional-field-disclosure.client'
import type { ResolvedFieldRender } from '../../field-resolved-render.types'
import { buildFieldShellProps } from '../../field-shell-props.lib'
import { SelectControlAdapter } from '../../control-adapters/select-control-adapter.client'
import { resolveFieldCopyContext } from '../../../config/field-copy-context.lib'
import { TextControlAdapter } from '../../control-adapters/text-control-adapter.client'
import { OptionalDisclosureControlSurface } from '../../optional-disclosure/optional-disclosure-control-surface.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import {
  useOptionalDisclosureLeafClear,
  useOptionalDisclosureManualOpen,
} from '../../optional-disclosure/optional-disclosure-leaf-presence.client'
import { TextareaField } from '../../../../components/ui/textarea-field'
import { TextSuggestionsField } from '../../../../components/ui/text-suggestions-field.client'
import type { FieldHintPosition } from '../../../../components/ui/field.variants'
import type { FieldSize } from '../../../../components/ui/field.client'
import { useDependsOnValues } from '../../../config/form-depends-on.client'
import { useFieldErrorPresentation } from '../../../context/array-item-presentation.context'
import type {
  OptionalDisclosureConfig,
  RichTextFieldConfig,
  TextFieldConfig,
  SelectFieldConfig,
  TextareaFieldConfig,
  TextSuggestionsFieldConfig,
} from '../../../field-config'
import { LazyFieldSuspense } from '../../lazy-field.client'
import { LazyRichTextField } from '../lazy-rich-text-field.client'
import { fieldDefaultValue } from '../../../field-config'
import {
  optionalDisclosureLeafActions,
  optionalDisclosureShellProps,
} from '../../../config/optional-disclosure-actions.lib'
import { optionalDisclosureLeafFieldConfig } from '../../../config/optional-disclosure-config.lib'
import { useConfirmBeforeClear } from '../../../config/use-confirm-before-clear.client'
import { normalizedSelectFieldValue } from '../select/select-field-renderer.lib'
import { useSelectFieldRendererState } from '../select/use-select-field-renderer-state.client'

function richTextHtml(value: unknown): string {
  return normalizeRichTextHtml(typeof value === 'string' ? value : undefined)
}

function valueAtPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (current == null || typeof current !== 'object') return undefined
    return (current as Record<string, unknown>)[segment]
  }, source)
}

type OptionalDisclosureTextareaRendererProps = {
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
}: OptionalDisclosureTextareaRendererProps) {
  const { ref: registerRef, value, onChange, onBlur } = field
  const [manualOpen, setManualOpen] = useState(false)
  const hasValue = Boolean(String(value ?? '').trim())
  const expandWhenPopulated = disclosure.expandWhenPopulated !== false
  const open = manualOpen || (expandWhenPopulated && hasValue)

  const clearValue = () => {
    onChange('')
    setManualOpen(false)
  }
  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: disclosure.confirmBeforeClear,
    clearingFields: [config],
    onClear: clearValue,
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
      >
        <TextareaField
          {...buildFieldShellProps(
            {
              config: optionalDisclosureLeafFieldConfig(config),
              id,
              hint,
              hintPosition,
              presentationSize,
              controlSize,
            },
            { error, invalid, describedBy },
            { sizes: 'both', label: 'visible' },
          )}
          placeholder={config.placeholder}
          rows={config.rows}
          disabled={config.disabled}
          ref={registerRef}
          value={value ?? ''}
          onChange={onChange}
          onBlur={onBlur}
        />
      </OptionalFieldDisclosure>
      {confirmDialog}
    </>
  )
}

type OptionalDisclosureTextRendererProps = {
  config: TextFieldConfig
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

/** Collapses an empty single-line field. Opening an empty value does not write form state. */
export function OptionalDisclosureTextFieldRenderer({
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
}: OptionalDisclosureTextRendererProps) {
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
        hint={feedback.disclosureHint}
        error={feedback.disclosureError}
      >
        <OptionalDisclosureControlSurface
          width={leafConfig.width}
          chrome={leafConfig.chrome}
          presentationSize={presentationSize}
        >
          <TextControlAdapter
            id={id}
            label={config.label}
            aria-label={config.label}
            presentationSize={presentationSize}
            controlSize={controlSize}
            placeholder={config.placeholder}
            disabled={config.disabled}
            invalid={feedback.controlInvalid}
            describedBy={feedback.controlDescribedBy}
            ref={registerRef}
            value={typeof value === 'string' ? value : ''}
            onChange={onChange}
            onBlur={onBlur}
          />
        </OptionalDisclosureControlSurface>
      </OptionalFieldDisclosure>
      {confirmDialog}
    </>
  )
}

export type OptionalDisclosureSelectFieldRendererProps = {
  config: SelectFieldConfig
  disclosure: OptionalDisclosureConfig
  resolved: ResolvedFieldRender
}

function selectFieldHasValue(value: unknown): boolean {
  return value != null && value !== ''
}

/** Optional-disclosure wrapper for schema-driven select fields. */
export function OptionalDisclosureSelectFieldRenderer({
  config,
  disclosure,
  resolved,
}: OptionalDisclosureSelectFieldRendererProps) {
  const state = useSelectFieldRendererState({
    config,
    presentationSize: resolved.presentationSize,
    controlSize: resolved.controlSize,
    hint: resolved.hint,
    hintPosition: resolved.hintPosition,
    fullName: resolved.fullName,
    namePrefix: resolved.namePrefix,
  })
  const hasValue = selectFieldHasValue(state.field.value)
  const { open, setManualOpen } = useOptionalDisclosureManualOpen({ disclosure, hasValue })
  const leafConfig = optionalDisclosureLeafFieldConfig(state.renderConfig)
  const copyContext = resolveFieldCopyContext(state.renderConfig)
  const feedback = resolveOptionalDisclosureOpenControlFeedback({
    open,
    controlId: resolved.id,
    error: state.validation.error,
    invalid: state.validation.invalid,
    hint: state.hint,
    hintPosition: state.hintPosition,
    describedBy: state.validation.describedBy,
  })
  const { attemptClear, confirmDialog } = useOptionalDisclosureLeafClear({
    disclosure,
    clearingFields: [config],
    onClearValue: () => state.field.onChange(''),
    onAfterClear: () => setManualOpen(false),
  })
  const readOnlyShellConfig = { ...state.renderConfig, width: 'full' as const }
  const readOnlyChrome = {
    ...buildFieldShellProps(
      {
        config: readOnlyShellConfig,
        id: resolved.id,
        hint: state.hint,
        hintPosition: state.hintPosition,
        presentationSize: state.presentationSize,
        controlSize: state.controlSize,
      },
      state.validation,
      { sizes: 'both', label: 'visible' },
    ),
    digits: state.renderConfig.digits,
    sizingLabel: state.renderConfig.sizingLabel,
    sizingLabels: state.renderConfig.sizingLabels,
    labelPosition: state.renderConfig.labelPosition,
  }

  if (state.isReadOnly) {
    return (
      <FieldReadOnlyValueField
        displayValue={state.displayValue}
        {...readOnlyChrome}
        {...state.validation}
      />
    )
  }

  return (
    <>
      <OptionalFieldDisclosure
        controlId={resolved.id}
        fieldLabel={state.renderConfig.label}
        {...optionalDisclosureShellProps(
          optionalDisclosureLeafActions({ label: config.label, optionalDisclosure: disclosure }),
        )}
        open={open}
        onOpenChange={setManualOpen}
        onRemove={attemptClear}
        size={state.presentationSize}
        controlSize={state.controlSize}
        labeled={disclosure.labeled}
        hint={feedback.disclosureHint}
        error={feedback.disclosureError}
      >
        <OptionalDisclosureControlSurface
          width={leafConfig.width}
          chrome={leafConfig.chrome}
          presentationSize={state.presentationSize}
        >
          <SelectControlAdapter
            id={resolved.id}
            label={state.renderConfig.label}
            controlSize={state.controlSize}
            options={state.resolvedOptions}
            name={state.field.name}
            disabled={state.renderConfig.disabled}
            value={normalizedSelectFieldValue(state.field.value)}
            placeholder={state.renderConfig.placeholder}
            noun={copyContext.noun}
            digits={state.renderConfig.digits}
            sizingLabel={state.renderConfig.sizingLabel}
            sizingLabels={state.renderConfig.sizingLabels}
            labelPosition={state.renderConfig.labelPosition}
            onValueChange={state.field.onChange}
            onBlur={state.field.onBlur}
            invalid={feedback.controlInvalid}
            describedBy={feedback.controlDescribedBy}
            participatesInFieldRoot={false}
          />
        </OptionalDisclosureControlSurface>
      </OptionalFieldDisclosure>
      {confirmDialog}
    </>
  )
}

export type OptionalDisclosureTextSuggestionsFieldRendererProps = {
  config: TextSuggestionsFieldConfig
  disclosure: OptionalDisclosureConfig
  suggestions: readonly string[]
  resolved: ResolvedFieldRender
}

/** Optional-disclosure wrapper for schema-driven text-suggestions fields. */
export function OptionalDisclosureTextSuggestionsFieldRenderer({
  config,
  disclosure,
  suggestions,
  resolved,
}: OptionalDisclosureTextSuggestionsFieldRendererProps) {
  const suggestionValues = useDependsOnValues(config.suggestions.dependsOn, resolved.namePrefix)
  const suggestionValuesKey = JSON.stringify(suggestionValues)

  const { field } = useController({
    name: resolved.fullName,
    defaultValue: fieldDefaultValue(resolved.authored),
  })
  const validation = useFieldErrorPresentation(undefined, resolved.fullName)

  const [manualOpen, setManualOpen] = useState(false)
  const [dependencyCollapsed, setDependencyCollapsed] = useState(false)
  const hasValue = Boolean(String(field.value ?? '').trim())
  const expandWhenPopulated = disclosure.expandWhenPopulated !== false
  const open = !dependencyCollapsed && (manualOpen || (expandWhenPopulated && hasValue))

  useEffect(() => {
    // Reset disclosure when suggestion drivers change; must stay synchronous so
    // Form valueSync effects in the same commit clear dependent values first.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- disclosure reset is intentionally ordered with FormValueSyncEffects in the parent commit
    setManualOpen(false)
    setDependencyCollapsed(true)
  }, [suggestionValuesKey])

  useEffect(() => {
    if (hasValue) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- expand populated optional fields when value sync repopulates the control
      setDependencyCollapsed(false)
    }
  }, [hasValue])

  const handleOpenChange = (nextOpen: boolean) => {
    setManualOpen(nextOpen)
    if (nextOpen) {
      setDependencyCollapsed(false)
    }
  }

  const clearValue = () => {
    field.onChange('')
    setManualOpen(false)
    setDependencyCollapsed(false)
  }
  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: disclosure.confirmBeforeClear,
    clearingFields: [config],
    onClear: clearValue,
  })

  return (
    <>
      <OptionalFieldDisclosure
        controlId={resolved.id}
        fieldLabel={config.label}
        {...optionalDisclosureShellProps(
          optionalDisclosureLeafActions({ label: config.label, optionalDisclosure: disclosure }),
        )}
        open={open}
        onOpenChange={handleOpenChange}
        onRemove={attemptClear}
        size={resolved.presentationSize}
        controlSize={resolved.controlSize}
        labeled={disclosure.labeled}
      >
        <TextSuggestionsField
          {...buildFieldShellProps(
            {
              config: optionalDisclosureLeafFieldConfig(config),
              id: resolved.id,
              hint: resolved.hint,
              hintPosition: resolved.hintPosition,
              presentationSize: resolved.presentationSize,
              controlSize: resolved.controlSize,
            },
            validation,
            { sizes: 'both', label: 'visible' },
          )}
          suggestions={suggestions}
          placeholder={config.placeholder}
          value={field.value ?? fieldDefaultValue(config)}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
          {...validation}
        />
      </OptionalFieldDisclosure>
      {confirmDialog}
    </>
  )
}

type OptionalDisclosureRichTextRendererProps = {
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
}: OptionalDisclosureRichTextRendererProps) {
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

  const clearValue = () => {
    onChange('')
    setOpen(false)
  }
  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: disclosure.confirmBeforeClear,
    clearingFields: [config],
    onClear: clearValue,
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
      >
        <LazyFieldSuspense>
          <LazyRichTextField
            {...buildFieldShellProps(
              {
                config: optionalDisclosureLeafFieldConfig(config),
                id,
                hint,
                hintPosition,
                presentationSize,
                controlSize,
              },
              { error, invalid, describedBy },
              { sizes: 'both', label: 'visible' },
            )}
            linkable={config.linkable}
            codeBlocks={config.codeBlocks}
            tables={config.tables}
            internalLinkOptions={config.internalLinkOptions}
            contentTypeOptions={config.contentTypeOptions}
            disabled={config.disabled}
            value={typeof value === 'string' ? value : ''}
            onChange={onChange}
            onBlur={onBlur}
          />
        </LazyFieldSuspense>
      </OptionalFieldDisclosure>
      {confirmDialog}
    </>
  )
}
