'use client'

import * as React from 'react'
import type { ControllerRenderProps } from 'react-hook-form'

import { ChipsField } from '../../components/field/chips-field/chips-field.client'
import { RadioCardField } from '../../components/field/radio-group-field/radio-card-field'
import { RadioGroupField } from '../../components/field/radio-group-field/radio-group-field'
import { SegmentedControlField } from '../../components/field/segmented-control-field/segmented-control-field.client'
import { SwitchField } from '../../components/field/switch-field/switch-field'
import { MarkdownField } from '../../components/field/markdown-field/markdown-field.client'
import type { FieldHintPosition } from '../../components/field/anatomy/field.variants'
import type { FieldSize } from '../../components/field/anatomy/field.client'
import type { JsonFieldProps } from '../../components/field/json-field/json-field.client'
import type { FileFieldProps } from '../../components/field/file-field/file-field.client'
import type { FieldValidationProps } from '../../components/field/anatomy/field-validation-props'
import {
  fieldDefaultValue,
  type ChipsFieldConfig,
  type FieldConfig,
  type FieldType,
  type FileFieldRemotePreview,
} from '../field-config'
import type { FieldLabelVisibility } from '../form-heading.lib'
import { SingleCheckboxFieldRenderer } from './fields/single-checkbox-field-renderer.client'
import { DiceFormulaFieldRenderer } from './fields/dice-formula-field-renderer.client'
import type { EditableGridFieldRendererProps } from './fields/editable-grid-field-renderer.client'
import { LazyFieldSuspense, lazyFieldComponent } from './lazy-field.client'
import { buildFieldShellProps, type FieldShellOptions } from './field-shell-props.lib'
import { useChoiceFieldCardinalityBinding } from './use-choice-field-cardinality.client'
import { useChoiceFieldRecommendation } from './fields/use-choice-field-recommendation.client'
import type { StandardRegistryType } from './field-renderer-families.lib'
import { renderTextField } from './fields/text-field-registry-renderer.client'
import { renderNumberField } from './fields/number-stepper-field-registry-renderer.client'
import { renderTextareaField } from './fields/textarea-field-registry-renderer.client'
import { renderRichTextField } from './fields/richtext-field-registry-renderer.client'
import { ComboboxFieldRegistryRenderer } from './fields/combobox/combobox-field-registry-renderer.client'
import { SelectFieldRegistryRenderer } from './fields/select/select-field-registry-renderer.client'
import { renderTextSuggestionsField } from './fields/text-suggestions-field-registry-renderer.client'
import { renderBooleanField } from './fields/boolean-field-registry-renderer.client'
import type { FieldRegistration } from './presence/field-presence.types'
import type {
  BooleanControlProjection,
  ComboboxControlProjection,
  NumberControlProjection,
  RichTextControlProjection,
  SelectControlProjection,
  TextareaControlProjection,
  TextControlProjection,
  TextSuggestionsControlProjection,
} from './presence/standard-control-projections'
import {
  comboboxRegistrationValue,
  numberDisclosureEnabled,
  numberRegistrationValue,
  booleanRegistrationValue,
  projectBooleanControl,
  projectComboboxControl,
  projectNumberControl,
  projectRichTextControl,
  projectTextareaControl,
  projectSelectControl,
  projectTextControl,
  projectTextSuggestionsControl,
  richTextRegistrationValue,
  selectRegistrationValue,
  textRegistrationValue,
  textSuggestionsRevisionDependsOn,
} from './presence/standard-control-projections'

const LazyJsonField = lazyFieldComponent<JsonFieldProps>(
  () => import('../../components/field/json-field/json-field.client'),
  'JsonField',
)
const LazyFileField = lazyFieldComponent<FileFieldProps>(
  () => import('../../components/field/file-field/file-field.client'),
  'FileField',
)
const LazyEditableGridFieldRenderer = lazyFieldComponent<EditableGridFieldRendererProps>(
  () => import('./fields/editable-grid-field-renderer.client'),
  'EditableGridFieldRenderer',
)

type ChipsFieldRenderArgs = RenderArgs<'chips'>

function ChipsFieldCardinalityAdapter({
  config,
  field,
  ...args
}: ChipsFieldRenderArgs & {
  config: ChipsFieldConfig
}) {
  const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
  const emptyValue = fieldDefaultValue(config) as string | string[] | undefined
  const choiceField = useChoiceFieldCardinalityBinding(
    config.multiple,
    field,
    emptyValue,
    config.omitImplicitDefault,
  )
  const { recommendation, options: recommendationOptions } = useChoiceFieldRecommendation(config, {
    options: config.options ?? [],
    value: choiceField.value as string | string[] | undefined,
    disabled: config.disabled,
    namePrefix: args.namePrefix,
  })
  const shell = shellFor({ config, field, ...args }, validation, bothSizes)
  const { labelActions, ...shellWithoutLabelActions } = shell

  return (
    <ChipsField
      {...shellWithoutLabelActions}
      labelActions={labelActions}
      introText={config.introText}
      recommendation={recommendation}
      options={recommendationOptions}
      multiple={config.multiple}
      max={config.max}
      chipSize={config.chipSize}
      collectiveSelection={config.collectiveSelection}
      value={choiceField.value}
      onChange={choiceField.onChange}
      onBlur={choiceField.onBlur}
    />
  )
}

export interface RenderArgs<K extends FieldType> {
  config: Extract<FieldConfig, { type: K }>
  presentationSize: FieldSize
  controlSize: FieldSize
  field: ControllerRenderProps
  id: string
  hint?: string
  hintPosition?: FieldHintPosition
  hintIcon?: 'info'
  labelVisibility: FieldLabelVisibility
  error?: string
  invalid?: boolean
  describedBy?: string
  remotePreview?: FileFieldRemotePreview
  namePrefix?: string
}

type RegistryControlProjection =
  | TextControlProjection
  | TextareaControlProjection
  | NumberControlProjection
  | BooleanControlProjection
  | RichTextControlProjection
  | ComboboxControlProjection
  | SelectControlProjection
  | TextSuggestionsControlProjection

export type RegistryFieldRegistration = FieldRegistration<RegistryControlProjection>

export function isFieldRegistration(entry: unknown): entry is RegistryFieldRegistration {
  if (entry == null || typeof entry !== 'object') return false
  return 'value' in entry && 'projectControl' in entry && 'render' in entry
}

function shellFor<K extends FieldType>(
  args: RenderArgs<K>,
  validation: FieldValidationProps,
  options: FieldShellOptions,
) {
  return buildFieldShellProps(
    {
      config: args.config,
      id: args.id,
      hint: args.hint,
      hintPosition: args.hintPosition,
      presentationSize: args.presentationSize,
      controlSize: args.controlSize,
    },
    validation,
    options,
  )
}

const bothSizes: FieldShellOptions = { sizes: 'both', label: 'visible' }

/**
 * Typed adapter registry. A new standard field type fails this map until an entry exists.
 */
export const fieldRenderers: {
  [K in StandardRegistryType]:
    | RegistryFieldRegistration
    | ((args: RenderArgs<K>) => React.ReactElement)
} = {
  text: {
    value: textRegistrationValue,
    projectControl: projectTextControl,
    render: renderTextField,
    commitPhase: 'blur',
  } as RegistryFieldRegistration,
  number: {
    value: numberRegistrationValue,
    projectControl: projectNumberControl,
    render: renderNumberField,
    disclosureEnabled: numberDisclosureEnabled,
    commitPhase: 'blur',
  } as RegistryFieldRegistration,
  textarea: {
    value: textRegistrationValue,
    projectControl: projectTextareaControl,
    render: renderTextareaField,
    commitPhase: 'blur',
  } as RegistryFieldRegistration,
  segmentedControl: ({ config, field, ...args }) => {
    const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
    return (
      <SegmentedControlField
        {...shellFor({ config, field, ...args }, validation, bothSizes)}
        options={config.options}
        fullWidth={config.fullWidth}
        value={field.value != null && field.value !== '' ? String(field.value) : ''}
        onValueChange={field.onChange}
        onBlur={field.onBlur}
      />
    )
  },
  radio: ({ config, field, ...args }) => {
    const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
    return (
      <RadioGroupField
        {...shellFor({ config, field, ...args }, validation, bothSizes)}
        options={config.options}
        orientation={config.orientation}
        value={field.value ?? ''}
        onValueChange={field.onChange}
        onBlur={field.onBlur}
      />
    )
  },
  radioCard: ({ config, field, ...args }) => {
    const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
    return (
      <RadioCardField
        {...shellFor({ config, field, ...args }, validation, bothSizes)}
        options={config.options}
        value={field.value ?? ''}
        onValueChange={field.onChange}
        onBlur={field.onBlur}
      />
    )
  },
  checkbox: (args) => <SingleCheckboxFieldRenderer {...args} />,
  boolean: {
    value: booleanRegistrationValue,
    projectControl: projectBooleanControl,
    render: renderBooleanField,
    commitPhase: 'change',
  } as RegistryFieldRegistration,
  switch: ({ config, field, ...args }) => {
    const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
    const shell = shellFor({ config, field, ...args }, validation, bothSizes)
    const { labelActions: _labelActions, ...switchShell } = shell
    return (
      <SwitchField
        {...switchShell}
        labelPosition={config.labelPosition}
        checked={field.value ?? false}
        onCheckedChange={field.onChange}
        onBlur={field.onBlur}
      />
    )
  },
  json: ({ config, field, ...args }) => {
    const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
    return (
      <LazyFieldSuspense>
        <LazyJsonField
          {...shellFor({ config, field, ...args }, validation, bothSizes)}
          placeholder={config.placeholder}
          example={config.example}
          value={field.value ?? ''}
          onChange={field.onChange}
          onBlur={field.onBlur}
        />
      </LazyFieldSuspense>
    )
  },
  richtext: {
    value: richTextRegistrationValue,
    projectControl: projectRichTextControl,
    render: renderRichTextField,
    commitPhase: 'blur',
  } as RegistryFieldRegistration,
  markdown: ({ config, field, ...args }) => {
    const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
    return (
      <MarkdownField
        {...shellFor({ config, field, ...args }, validation, bothSizes)}
        rows={config.rows}
        placeholder={config.placeholder}
        value={field.value ?? ''}
        onChange={field.onChange}
        onBlur={field.onBlur}
      />
    )
  },
  file: ({ config, field, remotePreview, ...args }) => {
    const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
    return (
      <LazyFieldSuspense>
        <LazyFileField
          {...shellFor({ config, field, remotePreview, ...args }, validation, {
            sizes: 'presentation',
            label: 'visible',
          })}
          accept={config.accept}
          multiple={config.multiple}
          maxFiles={config.maxFiles}
          maxSize={config.maxSize}
          value={field.value ?? []}
          onChange={field.onChange}
          existingImageUrl={remotePreview?.existingImageUrl}
          existingImageLabel={remotePreview?.existingImageLabel}
          onClearExisting={remotePreview?.onClearExisting}
        />
      </LazyFieldSuspense>
    )
  },
  chips: (args) => <ChipsFieldCardinalityAdapter {...args} />,
  combobox: {
    value: comboboxRegistrationValue,
    projectControl: projectComboboxControl,
    render: ComboboxFieldRegistryRenderer,
    commitPhase: 'change',
  } as RegistryFieldRegistration,
  select: {
    value: selectRegistrationValue,
    projectControl: projectSelectControl,
    render: SelectFieldRegistryRenderer,
    commitPhase: 'change',
  } as RegistryFieldRegistration,
  textSuggestions: {
    value: textRegistrationValue,
    projectControl: projectTextSuggestionsControl,
    revisionDependsOn: textSuggestionsRevisionDependsOn,
    render: renderTextSuggestionsField,
    commitPhase: 'blur',
  } as RegistryFieldRegistration,
  editableGrid: ({ config, field, namePrefix, ...args }) => (
    <LazyFieldSuspense>
      <LazyEditableGridFieldRenderer
        config={config}
        field={field}
        id={args.id}
        error={args.error}
        namePrefix={namePrefix}
      />
    </LazyFieldSuspense>
  ),
  diceFormula: ({ config, field, namePrefix, ...args }) => (
    <DiceFormulaFieldRenderer
      config={config}
      field={field}
      id={args.id}
      hint={args.hint}
      hintPosition={args.hintPosition}
      presentationSize={args.presentationSize}
      controlSize={args.controlSize}
      error={args.error}
      namePrefix={namePrefix}
    />
  ),
}
