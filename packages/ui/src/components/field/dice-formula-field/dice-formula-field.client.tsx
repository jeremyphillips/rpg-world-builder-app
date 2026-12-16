'use client'

import * as React from 'react'

import { DIE_FACES } from '@rpg/contracts/primitives'

import { wrapFieldAnatomyChrome } from '../anatomy/field-chrome-shell'
import { FieldLayout } from '../anatomy/field-layout'
import { resolveFieldAnatomyWidth, type FieldChrome } from '../anatomy/field-chrome.variants'
import { Field, type FieldSize } from '../anatomy/field.client'
import type { FieldWidth } from '../anatomy/field-control.variants'
import type { FieldLabelVisibility } from '../../../form/form-heading.lib'
import { FormFieldLabel } from '../../../form/presentation/form-field-label.client'
import { DiceFormulaControls } from './dice-formula-field-controls.client'
import { DiceFormulaInlineField } from './dice-formula-field-inline.client'
import {
  applyDiceFormulaPatch,
  DICE_FORMULA_OPERATORS,
  emitDiceFormulaChange,
  type DiceFormulaCurrencyUnitOption,
  type DiceFormulaLabelPosition,
  type DiceFormulaModifierMode,
  type DiceFormulaPatch,
  type DiceFormulaTailOperator,
  type DiceFormulaValue,
  resolveDiceFormulaValue,
  shouldShowModifierFields,
} from './dice-formula-field.lib'
import type { FieldHintPosition } from '../anatomy/field.variants'

export interface DiceFormulaFieldProps {
  id: string
  label: string
  value?: DiceFormulaValue
  onChange?: (value: DiceFormulaValue) => void
  onBlur?: () => void
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: React.ReactNode
  required?: boolean
  disabled?: boolean
  /** Field presentation. Standalone default is `md`. */
  size?: FieldSize
  /** Segment geometry. Falls back to `size`. */
  controlSize?: FieldSize
  width?: FieldWidth
  chrome?: FieldChrome
  labelVisibility?: FieldLabelVisibility
  labelPosition?: DiceFormulaLabelPosition
  modifierMode?: DiceFormulaModifierMode
  faces?: readonly number[]
  countMin?: number
  countMax?: number
  modifierMin?: number
  modifierMax?: number
  modifierOperators?: readonly DiceFormulaTailOperator[]
  modifierAmountLabel?: string
  currencyUnit?: {
    value: string
    options: readonly DiceFormulaCurrencyUnitOption[]
    onChange: (value: string) => void
  }
}

/** Composite XdY [±N] roll editor with optional or required flat modifiers. */
export function DiceFormulaField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  hintPosition = 'below-label',
  info,
  required = false,
  disabled = false,
  size = 'md',
  controlSize,
  width = 'full',
  chrome,
  labelVisibility = 'visible',
  labelPosition = 'above',
  modifierMode = 'optional',
  faces = DIE_FACES,
  countMin = 1,
  countMax = 99,
  modifierMin = 0,
  modifierMax = 99,
  modifierOperators = DICE_FORMULA_OPERATORS,
  modifierAmountLabel = 'Modifier',
  currencyUnit,
}: DiceFormulaFieldProps) {
  const resolved = resolveDiceFormulaValue(value, modifierMode, faces, modifierOperators)
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const inlineLabelId = `${id}-inline-label`
  const hasError = Boolean(error)
  const describedBy =
    hasError && hint && hintPosition === 'below-label'
      ? `${hintId} ${errorId}`
      : hasError
        ? errorId
        : hint
          ? hintId
          : undefined
  const showModifierFields = shouldShowModifierFields(modifierMode, resolved)
  const rootWidth = resolveFieldAnatomyWidth(width, chrome)

  const update = React.useCallback(
    (patch: DiceFormulaPatch) => {
      const next = applyDiceFormulaPatch(resolved, patch, modifierMode, modifierOperators)
      emitDiceFormulaChange(next, modifierMode, onChange)
    },
    [modifierMode, modifierOperators, onChange, resolved],
  )

  const segmentSize = controlSize ?? size
  const controls = (
    <DiceFormulaControls
      id={id}
      size={segmentSize}
      resolved={resolved}
      faces={faces}
      disabled={disabled}
      hasError={hasError}
      modifierMode={modifierMode}
      showModifierFields={showModifierFields}
      countMin={countMin}
      countMax={countMax}
      modifierMin={modifierMin}
      modifierMax={modifierMax}
      modifierOperators={modifierOperators}
      modifierAmountLabel={modifierAmountLabel}
      currencyUnit={currencyUnit}
      labelPosition={labelPosition}
      inlineLabelId={inlineLabelId}
      onBlur={onBlur}
      onUpdate={update}
    />
  )

  if (labelPosition === 'inline') {
    return (
      <DiceFormulaInlineField
        id={id}
        label={label}
        error={error}
        hint={hint}
        hintPosition={hintPosition}
        info={info}
        required={required}
        size={size}
        width={rootWidth}
        chrome={chrome}
        labelVisibility={labelVisibility}
        inlineLabelId={inlineLabelId}
        hintId={hintId}
        errorId={errorId}
        describedBy={describedBy}
        hasError={hasError}
        controls={controls}
        onBlur={onBlur}
      />
    )
  }

  return wrapFieldAnatomyChrome({
    chrome,
    size,
    children: (
      <Field.Root
        id={id}
        error={error}
        hint={hint}
        hintPosition={hintPosition}
        required={required}
        size={size}
        controlSize={controlSize}
        width={rootWidth}
        labelVisibility={labelVisibility}
        anatomy
      >
        <FieldLayout
          wrapControl={false}
          label={
            <FormFieldLabel
              id={`${id}-label`}
              htmlFor={`${id}-count`}
              label={label}
              info={info}
              required={required}
            />
          }
          control={
            <div
              role="group"
              aria-labelledby={`${id}-label`}
              aria-describedby={describedBy}
              aria-invalid={hasError || undefined}
            >
              {controls}
            </div>
          }
          size={size}
        />
      </Field.Root>
    ),
  })
}
