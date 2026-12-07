'use client'

import * as React from 'react'

import { DIE_FACES } from '@rpg/contracts/primitives'

import { cn } from '../../lib/utils'
import { Field, type FieldSize } from './field.client'
import type { FieldWidth } from './field-control.variants'
import { fieldWidthVariants } from './field-control.variants'
import type { FieldLabelVisibility } from '../../form/form-heading.lib'
import { FormFieldLabel } from '../../form/presentation/form-field-label.client'
import { ADD_DICE_LABEL, DiceFormulaControls } from './dice-formula-field-controls.client'
import type { DiceFormulaPatch } from './dice-formula-field.lib'
import { FieldLayout } from './field-layout'
import { resolveFieldDescribedBy } from './field-validation-props'
import {
  pickFieldChromeProps,
  resolveFieldAnatomyWidth,
  type FieldChrome,
} from './field-chrome.variants'
import type { FieldHintPosition } from './field.variants'
import { OptionalFieldDisclosure } from './optional-field-disclosure.client'
import type { FormFieldLeafPresenceParticipation } from '../../form/renderers/presence/form-field-leaf-presence.types'
import {
  applyRollValueFieldPatch,
  defaultRollValueDice,
  defaultRollValueModifier,
  resolveRollValueFieldDefaults,
  rollValuePartsToDiceFormula,
  ROLL_VALUE_MODIFIER_OPERATORS,
  shouldShowRollValueDiceFields,
  shouldShowRollValueModifierFields,
  type RollFlatOperator,
  type RollValueFieldDefaults,
  type RollValueFieldParts,
} from './roll-value-field.lib'

const ROLL_VALUE_CONTROL_LABELS = {
  count: 'Number of dice',
  faces: 'Die size',
  operator: 'Modifier sign',
  modifierAmount: 'Flat modifier value',
} as const

export interface RollValueFieldProps {
  id: string
  label: string
  parts: RollValueFieldParts
  onPartsChange: (patch: ReturnType<typeof applyRollValueFieldPatch>) => void
  onBlur?: () => void
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: React.ReactNode
  required?: boolean
  disabled?: boolean
  size?: FieldSize
  width?: FieldWidth
  chrome?: FieldChrome
  labelVisibility?: FieldLabelVisibility
  faces?: readonly number[]
  countMin?: number
  countMax?: number
  modifierMin?: number
  modifierMax?: number
  defaults?: Partial<RollValueFieldDefaults>
  /** Open optional-disclosure control a11y overrides. */
  controlDescribedBy?: string
  controlInvalid?: boolean
  leafPresence?: Omit<FormFieldLeafPresenceParticipation, 'control'> & {
    control?: FormFieldLeafPresenceParticipation['control']
  }
}

/** Contract-shaped roll editor: optional dice core and optional signed flat modifier. */
export function RollValueField({
  id,
  label,
  parts,
  onPartsChange,
  onBlur,
  error,
  hint,
  hintPosition = 'below-label',
  info,
  required = false,
  disabled = false,
  size = 'md',
  width = 'full',
  chrome,
  labelVisibility = 'visible',
  faces = DIE_FACES,
  countMin = 1,
  countMax = 99,
  modifierMin = 0,
  modifierMax = 99,
  defaults,
  controlDescribedBy,
  controlInvalid,
  leafPresence,
}: RollValueFieldProps) {
  const fieldDefaults = React.useMemo(
    () => resolveRollValueFieldDefaults(defaults, faces),
    [defaults, faces],
  )
  const resolved = React.useMemo(
    () => rollValuePartsToDiceFormula(parts, fieldDefaults),
    [fieldDefaults, parts],
  )
  const showDiceFields = required || shouldShowRollValueDiceFields(parts)
  const showModifierFields = shouldShowRollValueModifierFields(parts)
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const inlineLabelId = `${id}-inline-label`
  const hasError = controlInvalid ?? Boolean(error)
  const describedBy =
    controlDescribedBy ??
    resolveFieldDescribedBy(error, undefined, hint, undefined, errorId, hintId, hintPosition)
  const rootWidth = resolveFieldAnatomyWidth(width, chrome)

  const applyPatch = React.useCallback(
    (patch: DiceFormulaPatch) => {
      if (patch.clearModifier) {
        onPartsChange({ clearFlat: true })
        return
      }

      if (patch.modifier !== undefined) {
        onPartsChange({
          flatOperator: patch.modifier.operator as RollFlatOperator,
          flatAmount: patch.modifier.amount,
        })
        return
      }

      onPartsChange(applyRollValueFieldPatch(parts, patch, fieldDefaults))
    },
    [fieldDefaults, onPartsChange, parts],
  )

  const handleAddDice = React.useCallback(() => {
    onPartsChange(defaultRollValueDice(fieldDefaults))
  }, [fieldDefaults, onPartsChange])

  const diceAtoms =
    showDiceFields && (required || shouldShowRollValueDiceFields(parts))
      ? {
          count: typeof parts.diceCount === 'number' ? parts.diceCount : null,
          faces: typeof parts.diceFaces === 'number' ? parts.diceFaces : null,
          countPlaceholder: String(fieldDefaults.count),
          facesPlaceholder: `d${fieldDefaults.faces}`,
        }
      : undefined

  const controls = (
    <DiceFormulaControls
      id={id}
      size={size}
      resolved={resolved}
      faces={faces}
      disabled={disabled}
      hasError={hasError}
      modifierMode="optional"
      showModifierFields={showModifierFields}
      showDiceFields={showDiceFields}
      diceAtoms={diceAtoms}
      countMin={countMin}
      countMax={countMax}
      modifierMin={modifierMin}
      modifierMax={modifierMax}
      modifierOperators={ROLL_VALUE_MODIFIER_OPERATORS}
      controlLabels={ROLL_VALUE_CONTROL_LABELS}
      facesNotation
      onAddDice={required ? undefined : handleAddDice}
      addDiceLabel={ADD_DICE_LABEL}
      labelPosition="above"
      inlineLabelId={inlineLabelId}
      onBlur={onBlur}
      onUpdate={(patch) => {
        if (
          !showModifierFields &&
          patch.modifier !== undefined &&
          patch.count === undefined &&
          patch.faces === undefined &&
          !patch.clearModifier
        ) {
          onPartsChange(defaultRollValueModifier())
          return
        }

        applyPatch(patch)
      }}
    />
  )

  const controlNode = (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={describedBy}
      aria-invalid={hasError || undefined}
      className={cn(fieldWidthVariants({ width }))}
    >
      {controls}
    </div>
  )

  if (leafPresence) {
    const { presence, disclosure, disclosureActions, feedback } = leafPresence
    const control = leafPresence.control ?? controlNode
    const open = presence.open
    return (
      <>
        <Field.Root
          id={id}
          error={open ? (feedback.controlError ? undefined : error) : error}
          invalid={feedback.controlInvalid || Boolean(error)}
          describedBy={open ? (feedback.controlDescribedBy ?? undefined) : undefined}
          hint={open ? feedback.controlHint : hint}
          hintPosition={open && feedback.controlHint ? 'below-label' : hintPosition}
          required={required}
          width={rootWidth}
          size={size}
          labelVisibility={labelVisibility}
          {...pickFieldChromeProps({ chrome })}
          anatomy
        >
          <OptionalFieldDisclosure
            participateInParentFieldLayout
            controlId={id}
            fieldLabel={label}
            open={open}
            onOpenChange={presence.handleOpenChange}
            onRemove={presence.attemptRemove}
            size={size}
            labeled={disclosure.labeled}
            summary={presence.summary ?? presence.collapsedSummary}
            sourcePreview={presence.sourcePreview}
            addDisabled={presence.addDisabled}
            hint={
              open ? (feedback.disclosureHint ?? feedback.controlHint) : feedback.disclosureHint
            }
            error={feedback.disclosureError}
            {...disclosureActions}
          >
            {open ? control : null}
          </OptionalFieldDisclosure>
        </Field.Root>
        {presence.confirmDialog}
      </>
    )
  }

  return (
    <Field.Root
      id={id}
      error={error}
      hint={hint}
      hintPosition={hintPosition}
      required={required}
      size={size}
      width={rootWidth}
      labelVisibility={labelVisibility}
      anatomy
    >
      <FieldLayout
        wrapControl={false}
        label={
          <FormFieldLabel
            id={`${id}-label`}
            htmlFor={showDiceFields ? `${id}-count` : `${id}-operator`}
            label={label}
            info={info}
            required={required}
          />
        }
        control={controlNode}
        chrome={chrome}
        size={size}
      />
    </Field.Root>
  )
}
