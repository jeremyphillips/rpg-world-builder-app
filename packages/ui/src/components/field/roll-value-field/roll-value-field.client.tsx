'use client'

import * as React from 'react'

import { DIE_FACES } from '@rpg/contracts/primitives'

import { cn } from '../../../lib/utils'
import { Field, useFieldRootContext, type FieldSize } from '../anatomy/field.client'
import type { FieldWidth } from '../anatomy/field-control.variants'
import { fieldWidthVariants } from '../anatomy/field-control.variants'
import type { FieldLabelVisibility } from '../../../form/form-heading.lib'
import { FormFieldLabel } from '../../../form/presentation/form-field-label.client'
import {
  ADD_DICE_LABEL,
  DiceFormulaControls,
} from '../dice-formula-field/dice-formula-field-controls.client'
import type { DiceFormulaPatch } from '../dice-formula-field/dice-formula-field.lib'
import { wrapFieldAnatomyChrome } from '../anatomy/field-chrome-shell'
import { FieldLayout } from '../anatomy/field-layout'
import { resolveFieldAnatomyWidth, type FieldChrome } from '../anatomy/field-chrome.variants'
import { fieldAnatomyStackVariants, type FieldHintPosition } from '../anatomy/field.variants'
import { FieldPresenceProvider } from '../../../form/renderers/presence/field-presence-context.client'
import { useFieldPresenceFrame } from '../../../form/renderers/presence/use-field-presence-frame.client'
import {
  FieldPresenceFrameEffects,
  useFieldPresenceState,
} from '../../../form/renderers/presence/use-field-presence-state.client'
import { buildFieldPresenceRegions } from '../../../form/renderers/presence/build-field-presence-regions'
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
  controlSize?: FieldSize
  width?: FieldWidth
  chrome?: FieldChrome
  labelVisibility?: FieldLabelVisibility
  faces?: readonly number[]
  countMin?: number
  countMax?: number
  modifierMin?: number
  modifierMax?: number
  defaults?: Partial<RollValueFieldDefaults>
}

function RollValueControlGroup({
  id,
  width,
  children,
}: {
  id: string
  width: FieldWidth
  children: React.ReactNode
}) {
  const { describedBy, hasError } = useFieldRootContext('RollValueField')
  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={describedBy}
      aria-invalid={hasError || undefined}
      className={cn(fieldWidthVariants({ width }))}
    >
      {children}
    </div>
  )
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
  controlSize,
  width = 'full',
  chrome,
  labelVisibility = 'visible',
  faces = DIE_FACES,
  countMin = 1,
  countMax = 99,
  modifierMin = 0,
  modifierMax = 99,
  defaults,
}: RollValueFieldProps) {
  const frame = useFieldPresenceFrame()
  const presence = useFieldPresenceState(frame)
  const resetManualOpen = React.useCallback(() => {
    presence.closeManual()
  }, [presence.closeManual])
  const onRemoved = React.useCallback(() => {
    presence.closeManual()
    presence.holdClosed()
  }, [presence.closeManual, presence.holdClosed])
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
  const inlineLabelId = `${id}-inline-label`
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

  const controlScale = controlSize ?? size
  const showControls = !presence.active || presence.open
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
      size={controlScale}
      resolved={resolved}
      faces={faces}
      disabled={disabled}
      hasError={Boolean(error)}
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

  const ownedLabel = (
    <FormFieldLabel
      id={`${id}-label`}
      htmlFor={showControls ? (showDiceFields ? `${id}-count` : `${id}-operator`) : undefined}
      label={label}
      info={info}
      required={required}
    />
  )
  const regions = buildFieldPresenceRegions({
    label: ownedLabel,
    control: (
      <RollValueControlGroup id={id} width={width}>
        {controls}
      </RollValueControlGroup>
    ),
    presence,
    controlId: id,
    presentationSize: size,
    actionSize: size,
  })
  const showMessage = !presence.active || presence.open || Boolean(presence.chrome?.labeled)
  const control =
    regions.sourcePreview || regions.summary ? (
      <div className={fieldAnatomyStackVariants({ size })}>
        {regions.sourcePreview}
        {regions.control}
        {regions.summary}
      </div>
    ) : (
      regions.control
    )

  return (
    <FieldPresenceProvider value={undefined}>
      {frame ? (
        <FieldPresenceFrameEffects
          frame={frame}
          confirmRef={presence.confirmRef}
          onResetManualOpen={resetManualOpen}
          onRemoved={onRemoved}
        />
      ) : null}
      {wrapFieldAnatomyChrome({
        chrome,
        size,
        children: (
          <Field.Root
            id={id}
            error={showMessage ? error : undefined}
            hint={showMessage ? hint : undefined}
            hintPosition={hintPosition}
            required={required}
            size={size}
            controlSize={controlScale}
            width={rootWidth}
            labelVisibility={labelVisibility}
            anatomy
          >
            <FieldLayout
              wrapControl={false}
              label={regions.label}
              control={control}
              size={size}
              showMessageRegion={showMessage}
            />
          </Field.Root>
        ),
      })}
    </FieldPresenceProvider>
  )
}
