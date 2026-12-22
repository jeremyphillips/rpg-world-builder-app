import { Fragment, useCallback, useEffect, useMemo, useRef, type KeyboardEvent } from 'react'
import {
  useController,
  useFieldArray,
  useFormContext,
  useFormState,
  useWatch,
  type ControllerRenderProps,
  type FieldValues,
} from 'react-hook-form'
import {
  ActionButton,
  Badge,
  CollapsibleListItem,
  CollectionAddControl,
  Field,
  FieldGroup,
  Input,
  RadioGroupField,
  resolveArrayAddButtonSize,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Text,
  fieldInlineSentenceClasses,
  fieldLabelVariants,
  fieldWidthVariants,
  inlineSentenceSelectTriggerWidthClasses,
  type FieldSize,
} from '@rpg/ui'
import {
  ArrayItemActionsRail,
  FormSectionProvider,
  useFieldErrorPresentation,
  useFieldPresentationSize,
  resolveFieldErrorMessage,
  resolveFirstFieldErrorMessage,
  resolveNestedFieldErrorMessage,
  useProgressiveFieldBinding,
  type FieldConfig,
} from '@rpg/ui/form'
import { ABILITY_SCORE_MAX, ABILITY_SCORE_MIN, MAX_CHARACTER_LEVEL } from '@rpg/contracts'

import {
  ABILITY_FIELD_LABEL,
  ABILITY_MINIMUM_OF_CONNECTOR,
  ABILITY_PLACEHOLDER,
  ADD_CONDITION_LABEL,
  ADD_CONDITION_SET_LABEL,
  REQUIREMENT_FIELD_ARRAY_KEY,
  CONDITION_SETS_HEADING,
  CONDITION_TYPE_LABEL,
  CONDITION_TYPE_PLACEHOLDER,
  CONDITION_TYPE_SELECT_SIZING_LABELS,
  EMPTY_CONDITION_SETS_HINT,
  LOGIC_CONNECTOR_LABELS,
  MATCH_RULE_LABEL,
  MATCH_RULE_OPTIONS,
  MINIMUM_SCORE_FIELD_LABEL,
  MIN_LEVEL_FIELD_LABEL,
  REQUIREMENT_ABILITY_OPTIONS,
  REQUIREMENT_ABILITY_SELECT_SIZING_LABELS,
  REQUIREMENT_LEAF_TYPE_OPTIONS,
  SENTENCE_OPERATOR_LABELS,
  SPELLCASTING_SENTENCE_LABEL,
  conditionSetAriaLabel,
  removeConditionLabel,
  removeConditionSetLabel,
} from '../lib/requirement-editor-constants'
import {
  formatRequirementConditionSetSummary,
  formatRequirementConditionSetTitle,
} from '../lib/requirement-editor-form'
import {
  newRequirementDraftLeaf,
  newRequirementGroup,
  newRequirementGroupId,
  newRequirementLeaf,
  newRequirementLeafId,
  type RequirementGroupForm,
  type RequirementLeafForm,
  type RequirementLeafType,
  type RequirementLeafTypedForm,
} from '../lib/requirement-editor-form-schema'

export interface RequirementEditorProps {
  /** Parent form field path, e.g. `prerequisiteEditor`. */
  name: string
  /** Campaign max character level for min-level prerequisites. */
  maxCharacterLevel?: number
}

/** Flat field stack keeps sentence operands on one baseline inside the inline row. */
const SENTENCE_FIELD_STACK = 'space-y-0'
const SENTENCE_OPERATOR_CLASS = 'text-style-supporting'

const CONDITION_SET_TITLE_CLASSES = 'text-style-label'
const CONDITION_SET_SUMMARY_CLASSES = 'leading-snug text-style-caption'

function useRequirementFieldValidation(fieldPath: string, fieldStateMessage?: string) {
  const { errors } = useFormState()
  const message = resolveFirstFieldErrorMessage(
    fieldStateMessage,
    resolveNestedFieldErrorMessage(errors, fieldPath),
  )
  const resolved = resolveFieldErrorMessage(message)
  const presentation = useFieldErrorPresentation(message, fieldPath)

  if (resolved) {
    return { ...presentation, error: resolved, invalid: true as const }
  }

  return presentation
}

function parseNumberInput(raw: string): number | '' {
  if (raw === '') return ''
  const parsed = Number(raw)
  return Number.isNaN(parsed) ? '' : parsed
}

function useOperandEscapeRestore<TFieldValues extends FieldValues>(
  field: ControllerRenderProps<TFieldValues>,
  progressiveField: ControllerRenderProps<TFieldValues>,
) {
  const committedRef = useRef(field.value)
  const skipBlurCommitRef = useRef(false)

  return {
    onFocus: () => {
      committedRef.current = field.value
    },
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      skipBlurCommitRef.current = true
      progressiveField.onChange(committedRef.current)
      event.currentTarget.blur()
    },
    onBlur: () => {
      if (skipBlurCommitRef.current) {
        skipBlurCommitRef.current = false
        field.onBlur()
        return
      }
      progressiveField.onBlur()
    },
  }
}

function useRequirementProgressiveNumberField<TFieldValues extends FieldValues>(
  fieldPath: string,
  fieldName: string,
  label: string,
  field: ControllerRenderProps<TFieldValues>,
) {
  const renderConfig = useMemo(
    () =>
      ({
        type: 'number',
        name: fieldName,
        label,
      }) satisfies FieldConfig,
    [fieldName, label],
  )

  return useProgressiveFieldBinding({
    field,
    renderConfig,
    fullName: fieldPath,
    boundPaths: [fieldPath],
  })
}

function sentenceSelectValue(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  return String(value)
}

function replaceLeafType(
  current: RequirementLeafForm,
  nextType: RequirementLeafType,
): RequirementLeafTypedForm {
  if ('type' in current && current.type === nextType) return current
  return { ...newRequirementLeaf(nextType), id: current.id }
}

function LogicConnectorChip({
  operator,
  align = 'center',
}: {
  operator: keyof typeof LOGIC_CONNECTOR_LABELS
  align?: 'center' | 'start'
}) {
  return (
    <div className={`flex py-1 ${align === 'start' ? 'justify-start' : 'justify-center'}`}>
      <Badge appearance="outline" tone="neutral" aria-hidden="true">
        {LOGIC_CONNECTOR_LABELS[operator]}
      </Badge>
    </div>
  )
}

interface MinLevelSegmentsProps {
  idPrefix: string
  leafPath: string
  maxCharacterLevel: number
  size: FieldSize
}

function MinLevelSegments({ idPrefix, leafPath, maxCharacterLevel, size }: MinLevelSegmentsProps) {
  const levelPath = `${leafPath}.level`
  const { field: levelField, fieldState: levelFieldState } = useController({
    name: levelPath,
  })
  const levelValidation = useRequirementFieldValidation(levelPath, levelFieldState.error?.message)
  const progressiveLevelField = useRequirementProgressiveNumberField(
    levelPath,
    'level',
    MIN_LEVEL_FIELD_LABEL,
    levelField,
  )
  const levelOperandHandlers = useOperandEscapeRestore(levelField, progressiveLevelField)

  return (
    <>
      <span className={SENTENCE_OPERATOR_CLASS} aria-hidden="true">
        {SENTENCE_OPERATOR_LABELS.minLevel}
      </span>
      <Field.Root
        id={`${idPrefix}-level`}
        width="xs"
        size={size}
        required
        className={SENTENCE_FIELD_STACK}
        error={levelValidation.error}
      >
        <Field.Label className="sr-only">{MIN_LEVEL_FIELD_LABEL}</Field.Label>
        <Field.Control>
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={maxCharacterLevel}
            size={size}
            className={fieldWidthVariants({ width: 'xs' })}
            value={levelField.value ?? ''}
            onChange={(event) =>
              progressiveLevelField.onChange(parseNumberInput(event.target.value))
            }
            onFocus={levelOperandHandlers.onFocus}
            onKeyDown={levelOperandHandlers.onKeyDown}
            onBlur={levelOperandHandlers.onBlur}
            aria-invalid={levelValidation.invalid || undefined}
            aria-describedby={levelValidation.describedBy}
          />
        </Field.Control>
        <Field.Error />
      </Field.Root>
    </>
  )
}

interface AbilityMinimumSegmentsProps {
  idPrefix: string
  leafPath: string
  size: FieldSize
}

function AbilityMinimumSegments({ idPrefix, leafPath, size }: AbilityMinimumSegmentsProps) {
  const abilityPath = `${leafPath}.ability`
  const minimumPath = `${leafPath}.minimum`
  const { field: abilityField, fieldState: abilityFieldState } = useController({
    name: abilityPath,
  })
  const { field: minimumField, fieldState: minimumFieldState } = useController({
    name: minimumPath,
  })
  const abilityValidation = useRequirementFieldValidation(
    abilityPath,
    abilityFieldState.error?.message,
  )
  const minimumValidation = useRequirementFieldValidation(
    minimumPath,
    minimumFieldState.error?.message,
  )
  const progressiveMinimumField = useRequirementProgressiveNumberField(
    minimumPath,
    'minimum',
    MINIMUM_SCORE_FIELD_LABEL,
    minimumField,
  )
  const minimumOperandHandlers = useOperandEscapeRestore(minimumField, progressiveMinimumField)

  return (
    <>
      <span className={SENTENCE_OPERATOR_CLASS} aria-hidden="true">
        {ABILITY_MINIMUM_OF_CONNECTOR}
      </span>
      <Field.Root
        id={`${idPrefix}-ability`}
        width="auto"
        size={size}
        required
        className={SENTENCE_FIELD_STACK}
        error={abilityValidation.error}
      >
        <Field.Label className="sr-only">{ABILITY_FIELD_LABEL}</Field.Label>
        <Select
          value={sentenceSelectValue(abilityField.value)}
          onValueChange={abilityField.onChange}
          name={abilityField.name}
        >
          <Field.Control>
            <SelectTrigger
              size={size}
              onBlur={abilityField.onBlur}
              sizingLabels={REQUIREMENT_ABILITY_SELECT_SIZING_LABELS}
              className={inlineSentenceSelectTriggerWidthClasses('auto')}
            >
              <SelectValue placeholder={ABILITY_PLACEHOLDER} />
            </SelectTrigger>
          </Field.Control>
          <SelectContent>
            {REQUIREMENT_ABILITY_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Field.Error />
      </Field.Root>
      <span className={SENTENCE_OPERATOR_CLASS} aria-hidden="true">
        {SENTENCE_OPERATOR_LABELS.abilityMinimum}
      </span>
      <Field.Root
        id={`${idPrefix}-minimum`}
        width="xs"
        size={size}
        required
        className={SENTENCE_FIELD_STACK}
        error={minimumValidation.error}
      >
        <Field.Label className="sr-only">{MINIMUM_SCORE_FIELD_LABEL}</Field.Label>
        <Field.Control>
          <Input
            type="number"
            inputMode="numeric"
            min={ABILITY_SCORE_MIN}
            max={ABILITY_SCORE_MAX}
            size={size}
            className={fieldWidthVariants({ width: 'xs' })}
            value={minimumField.value ?? ''}
            onChange={(event) =>
              progressiveMinimumField.onChange(parseNumberInput(event.target.value))
            }
            onFocus={minimumOperandHandlers.onFocus}
            onKeyDown={minimumOperandHandlers.onKeyDown}
            onBlur={minimumOperandHandlers.onBlur}
            aria-invalid={minimumValidation.invalid || undefined}
            aria-describedby={minimumValidation.describedBy}
          />
        </Field.Control>
        <Field.Error />
      </Field.Root>
    </>
  )
}

interface ConditionSentenceRowProps {
  idPrefix: string
  leafPath: string
  setIndex: number
  conditionIndex: number
  canRemove: boolean
  maxCharacterLevel: number
  size: FieldSize
  onRemove: () => void
}

function ConditionSentenceRow({
  idPrefix,
  leafPath,
  setIndex,
  conditionIndex,
  canRemove,
  maxCharacterLevel,
  size,
  onRemove,
}: ConditionSentenceRowProps) {
  const { setValue, getValues } = useFormContext()
  const typePath = `${leafPath}.type`
  const idPath = `${leafPath}.id`
  useController({ name: idPath })
  const { field: typeField, fieldState: typeFieldState } = useController({
    name: typePath,
  })
  const typeValidation = useRequirementFieldValidation(typePath, typeFieldState.error?.message)
  const leafType = typeField.value as RequirementLeafType | undefined

  useEffect(() => {
    const currentId = getValues(idPath)
    if (typeof currentId !== 'string' || currentId.length === 0) {
      setValue(idPath, newRequirementLeafId(), { shouldDirty: false, shouldValidate: false })
    }
  }, [getValues, idPath, setValue])

  const handleTypeChange = useCallback(
    (nextType: string) => {
      const current = getValues(leafPath) as RequirementLeafForm
      setValue(leafPath, replaceLeafType(current, nextType as RequirementLeafType), {
        shouldDirty: true,
        shouldValidate: true,
      })
    },
    [getValues, leafPath, setValue],
  )

  const typeControlId = `${idPrefix}-type`

  return (
    <div className="space-y-3">
      <label
        id={`${typeControlId}-label`}
        htmlFor={typeControlId}
        data-field-presentation-size={size}
        className={fieldLabelVariants()}
        data-required
      >
        {CONDITION_TYPE_LABEL}
      </label>

      <div className={fieldInlineSentenceClasses}>
        <Field.Root
          id={typeControlId}
          width="auto"
          size={size}
          required
          className={SENTENCE_FIELD_STACK}
          error={typeValidation.error}
        >
          <Field.Label className="sr-only">{CONDITION_TYPE_LABEL}</Field.Label>
          <Select value={leafType} onValueChange={handleTypeChange} name={typeField.name}>
            <Field.Control>
              <SelectTrigger
                size={size}
                onBlur={typeField.onBlur}
                aria-labelledby={`${typeControlId}-label`}
                sizingLabels={CONDITION_TYPE_SELECT_SIZING_LABELS}
                className={inlineSentenceSelectTriggerWidthClasses('auto')}
              >
                <SelectValue placeholder={CONDITION_TYPE_PLACEHOLDER} />
              </SelectTrigger>
            </Field.Control>
            <SelectContent>
              {REQUIREMENT_LEAF_TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Field.Error />
        </Field.Root>

        {leafType === 'minLevel' ? (
          <MinLevelSegments
            idPrefix={idPrefix}
            leafPath={leafPath}
            maxCharacterLevel={maxCharacterLevel}
            size={size}
          />
        ) : null}
        {leafType === 'abilityMinimum' ? (
          <AbilityMinimumSegments idPrefix={idPrefix} leafPath={leafPath} size={size} />
        ) : null}
        {leafType === 'spellcasting' ? (
          <span className={SENTENCE_OPERATOR_CLASS}>{SPELLCASTING_SENTENCE_LABEL}</span>
        ) : null}

        {canRemove ? (
          <ActionButton
            action="remove"
            variant="ghost"
            size="icon-md"
            className="shrink-0"
            aria-label={removeConditionLabel(setIndex, conditionIndex)}
            onClick={onRemove}
          />
        ) : null}
      </div>
    </div>
  )
}

interface ConditionSetEditorProps {
  idPrefix: string
  setPath: string
  setIndex: number
  fieldKey: string
  maxCharacterLevel: number
  size: FieldSize
  addConditionSize: ReturnType<typeof resolveArrayAddButtonSize>
  onRemove: () => void
}

function ConditionSetEditor({
  idPrefix,
  setPath,
  setIndex,
  fieldKey,
  maxCharacterLevel,
  size,
  addConditionSize,
  onRemove,
}: ConditionSetEditorProps) {
  const { setValue, getValues } = useFormContext()
  const group = useWatch({ name: setPath }) as RequirementGroupForm | undefined
  const requirementsPath = `${setPath}.requirements`
  const idPath = `${setPath}.id`
  useController({ name: idPath })
  const { fields, append, remove } = useFieldArray({
    name: requirementsPath,
    keyName: REQUIREMENT_FIELD_ARRAY_KEY,
  })
  const kindPath = `${setPath}.kind`
  const { field: kindField, fieldState: kindFieldState } = useController({
    name: kindPath,
    defaultValue: 'all',
  })
  const kindValidation = useRequirementFieldValidation(kindPath, kindFieldState.error?.message)
  const groupKind = kindField.value as 'all' | 'any' | undefined

  useEffect(() => {
    const currentId = getValues(idPath)
    if (typeof currentId !== 'string' || currentId.length === 0) {
      setValue(idPath, newRequirementGroupId(), { shouldDirty: false, shouldValidate: false })
    }
  }, [getValues, idPath, setValue])

  useEffect(() => {
    const storedKind = getValues(`${setPath}.kind`)
    if (storedKind !== 'all' && storedKind !== 'any') {
      setValue(`${setPath}.kind`, 'all', { shouldDirty: false, shouldValidate: false })
    }
  }, [getValues, setPath, setValue])

  const normalizedGroup = group ?? { id: fieldKey, kind: 'all' as const, requirements: [] }
  const title = formatRequirementConditionSetTitle(normalizedGroup, setIndex)
  const summary = formatRequirementConditionSetSummary(normalizedGroup, maxCharacterLevel)

  return (
    <CollapsibleListItem
      itemId={`${idPrefix}-${fieldKey}`}
      toolbarAriaLabel={conditionSetAriaLabel(setIndex)}
      collapsible
      defaultCollapsed={false}
      header={<span className={CONDITION_SET_TITLE_CLASSES}>{title}</span>}
      summary={summary ? <p className={CONDITION_SET_SUMMARY_CLASSES}>{summary}</p> : undefined}
      actions={
        <ArrayItemActionsRail
          removeAriaLabel={removeConditionSetLabel(setIndex)}
          canRemove
          onRemove={onRemove}
        />
      }
      body={
        <FormSectionProvider density="compact">
          <div className="space-y-4">
            <RadioGroupField
              id={`${idPrefix}-match-rule`}
              name={kindField.name}
              label={MATCH_RULE_LABEL}
              options={[...MATCH_RULE_OPTIONS]}
              value={kindField.value}
              onValueChange={kindField.onChange}
              onBlur={kindField.onBlur}
              error={kindValidation.error}
              size={size}
            />

            <div className="space-y-2">
              {fields.map((field, conditionIndex) => (
                <Fragment key={field[REQUIREMENT_FIELD_ARRAY_KEY]}>
                  {conditionIndex > 0 ? (
                    <LogicConnectorChip
                      operator={groupKind === 'any' ? 'OR' : 'AND'}
                      align="start"
                    />
                  ) : null}
                  <ConditionSentenceRow
                    idPrefix={`${idPrefix}-condition-${conditionIndex}`}
                    leafPath={`${setPath}.requirements.${conditionIndex}`}
                    setIndex={setIndex}
                    conditionIndex={conditionIndex}
                    canRemove={fields.length > 1}
                    maxCharacterLevel={maxCharacterLevel}
                    size={size}
                    onRemove={() => remove(conditionIndex)}
                  />
                </Fragment>
              ))}
            </div>

            <CollectionAddControl
              label={ADD_CONDITION_LABEL}
              enabled
              variant="text"
              size={addConditionSize}
              showIcon
              className="self-start"
              onClick={() => append(newRequirementDraftLeaf())}
            />
          </div>
        </FormSectionProvider>
      }
    />
  )
}

/**
 * Sentence-builder editor for feat (and future content) prerequisites.
 * Binds to `prerequisiteEditor.groups` on the parent form via nested field arrays.
 */
export function RequirementEditor({
  name,
  maxCharacterLevel = MAX_CHARACTER_LEVEL,
}: RequirementEditorProps) {
  const presentationSize = useFieldPresentationSize()
  const addButtonSize = resolveArrayAddButtonSize(presentationSize, undefined, 'inline', 'text')
  const size = presentationSize
  const groupsPath = `${name}.groups`
  const { fields, append, remove } = useFieldArray({
    name: groupsPath,
    keyName: REQUIREMENT_FIELD_ARRAY_KEY,
  })

  return (
    <FieldGroup
      legend={CONDITION_SETS_HEADING}
      headingScale="field"
      legendAction={
        <CollectionAddControl
          label={ADD_CONDITION_SET_LABEL}
          enabled
          variant="text"
          size={addButtonSize}
          showIcon
          onClick={() => append(newRequirementGroup())}
        />
      }
    >
      {fields.length === 0 ? (
        <Text variant="supporting">{EMPTY_CONDITION_SETS_HINT}</Text>
      ) : (
        <div className="space-y-2">
          {fields.map((field, setIndex) => (
            <Fragment key={field[REQUIREMENT_FIELD_ARRAY_KEY]}>
              {setIndex > 0 ? <LogicConnectorChip operator="AND" /> : null}
              <ConditionSetEditor
                idPrefix={`requirement-editor-set-${setIndex}`}
                setPath={`${groupsPath}.${setIndex}`}
                setIndex={setIndex}
                fieldKey={String(field[REQUIREMENT_FIELD_ARRAY_KEY])}
                maxCharacterLevel={maxCharacterLevel}
                size={size}
                addConditionSize={addButtonSize}
                onRemove={() => remove(setIndex)}
              />
            </Fragment>
          ))}
        </div>
      )}
    </FieldGroup>
  )
}
