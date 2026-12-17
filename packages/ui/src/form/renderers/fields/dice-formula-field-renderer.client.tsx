'use client'

import { useController } from 'react-hook-form'

import { DiceFormulaField } from '../../../components/field/dice-formula-field/dice-formula-field.client'
import { buildFieldShellProps } from '../field-shell-props.lib'
import type { DiceFormulaValue } from '../../../components/field/dice-formula-field/dice-formula-field.lib'
import type { FieldHintPosition } from '../../../components/field/anatomy/field.variants'
import type { DiceFormulaFieldConfig } from '../../field-config'
import type { FieldSize } from '../../../components/field/anatomy/field.client'

export interface DiceFormulaFieldRendererProps {
  config: DiceFormulaFieldConfig
  field: {
    value: unknown
    onChange: (value: DiceFormulaValue) => void
    onBlur: () => void
  }
  id: string
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
  presentationSize: FieldSize
  controlSize: FieldSize
  namePrefix?: string
}

/** Binds optional sibling currency field when `currencyUnit` is configured. */
export function DiceFormulaFieldRenderer({
  config,
  field,
  id,
  error,
  hint,
  hintPosition,
  presentationSize,
  controlSize,
  namePrefix,
}: DiceFormulaFieldRendererProps) {
  const currencyConfig = config.currencyUnit
  const currencyName =
    currencyConfig && namePrefix ? `${namePrefix}.${currencyConfig.name ?? 'currency'}` : undefined

  const { field: currencyField } = useController({
    name: currencyName ?? `${config.name}.__currency`,
    disabled: !currencyName,
  })

  const currencyUnit =
    currencyConfig && currencyName
      ? {
          value: String(currencyField.value ?? currencyConfig.defaultValue),
          options: currencyConfig.options,
          onChange: currencyField.onChange,
        }
      : undefined

  return (
    <DiceFormulaField
      {...buildFieldShellProps(
        {
          config,
          id,
          hint,
          hintPosition,
          presentationSize,
          controlSize,
        },
        { error },
        { sizes: 'both', label: 'visible' },
      )}
      labelPosition={config.labelPosition}
      modifierMode={config.modifierMode}
      faces={config.faces}
      countMin={config.countMin}
      countMax={config.countMax}
      modifierMin={config.modifierMin}
      modifierMax={config.modifierMax}
      modifierOperators={config.modifierOperators}
      modifierAmountLabel={config.modifierAmountLabel}
      currencyUnit={currencyUnit}
      value={(field.value as DiceFormulaValue | undefined) ?? undefined}
      onChange={field.onChange}
      onBlur={field.onBlur}
    />
  )
}
