'use client'

import { useCallback, useMemo } from 'react'

import { useController, useFormContext } from 'react-hook-form'

import { DIE_FACES } from '@rpg/contracts/primitives'

import { RollValueField } from '../../../components/field/roll-value-field/roll-value-field.client'
import { buildFieldShellProps } from '../field-shell-props.lib'
import type { FieldHintPosition } from '../../../components/field/anatomy/field.variants'
import type { RollValueFieldPatchResult } from '../../../components/field/roll-value-field/roll-value-field.lib'
import type { RollValueFieldConfig } from '../../field-config'
import { useDependsOnValues } from '../../config/form-depends-on.client'
import { optionalDisclosureDependsOnPaths } from '../../config/optional-disclosure-config.lib'
import { useSchemaFieldSizing } from '../../context/form-section.context'
import { useFieldIssue } from '../../hooks/use-field-issue.client'
import { FieldPresenceProvider } from '../presence/field-presence-context.client'
import { resolveLeafPresenceFrame } from '../presence/resolve-leaf-presence-frame'
import {
  projectRollValueControl,
  rollValueRegistrationValue,
} from '../presence/standard-control-projections'
import { useValueCommands } from '../presence/use-value-commands.client'

export interface RollValueFieldRendererProps {
  config: RollValueFieldConfig
  fullName: string
  id: string
  namePrefix?: string
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
}

function isFlatOperator(value: unknown): value is '+' | '-' {
  return value === '+' || value === '-'
}

type RollFormRecord = {
  dice?: { count?: number; faces?: number }
  flatOperator?: '+' | '-'
  flatAmount?: number
}

function partsFromRollValue(value: unknown): {
  diceCount?: number
  diceFaces?: number
  flatOperator?: '+' | '-'
  flatAmount?: number
} {
  if (!value || typeof value !== 'object') return {}
  const roll = value as RollFormRecord
  return {
    diceCount: typeof roll.dice?.count === 'number' ? roll.dice.count : undefined,
    diceFaces: typeof roll.dice?.faces === 'number' ? roll.dice.faces : undefined,
    flatOperator: isFlatOperator(roll.flatOperator) ? roll.flatOperator : undefined,
    flatAmount: typeof roll.flatAmount === 'number' ? roll.flatAmount : undefined,
  }
}

function syncRollAtomRegistration(
  registration: { onChange: (event: { target: { name: string; value: unknown } }) => void },
  path: string,
  value: unknown,
): void {
  registration.onChange({ target: { name: path, value } })
}

function applyPatchToRoll(
  patch: RollValueFieldPatchResult,
  current: RollFormRecord | undefined,
): RollFormRecord | undefined {
  const base = current ?? {}
  const next: RollFormRecord = {
    ...base,
    dice: base.dice ? { ...base.dice } : undefined,
  }

  if (patch.clearFlat) {
    delete next.flatOperator
    delete next.flatAmount
  }
  if (patch.diceCount !== undefined) {
    next.dice = { ...next.dice, count: patch.diceCount }
  }
  if (patch.diceFaces !== undefined) {
    next.dice = { ...next.dice, faces: patch.diceFaces }
  }
  if (patch.flatOperator !== undefined) next.flatOperator = patch.flatOperator
  if (patch.flatAmount !== undefined) next.flatAmount = patch.flatAmount

  const hasDice = typeof next.dice?.count === 'number' || typeof next.dice?.faces === 'number'
  const hasFlat = isFlatOperator(next.flatOperator) || typeof next.flatAmount === 'number'

  if (!hasDice && !hasFlat) return undefined

  if (!hasDice) delete next.dice
  return next
}

/**
 * Required and optional rolls share one root registration. Mounting does not
 * register nested dice atoms or write placeholder count and faces into state.
 * Optional disclosure uses the same controller and the roll value binding.
 */
export function RollValueFieldRenderer({
  config,
  fullName,
  id,
  namePrefix,
  hint,
  hintPosition,
}: RollValueFieldRendererProps) {
  const projected = projectRollValueControl(config)
  const { presentationSize, controlSize } = useSchemaFieldSizing(config.controlSizeOverride)
  const { register } = useFormContext()
  const { field } = useController({ name: fullName })
  const parts = useMemo(() => partsFromRollValue(field.value), [field.value])
  const routed = useFieldIssue(fullName)
  const onRollChange = useCallback(
    (value: unknown) => {
      field.onChange(value)
    },
    [field],
  )
  const handlePartsChange = useCallback(
    (patch: RollValueFieldPatchResult) => {
      const current =
        field.value && typeof field.value === 'object' ? (field.value as RollFormRecord) : undefined
      const next = applyPatchToRoll(patch, current)
      field.onChange(next)
      if (patch.diceCount !== undefined) {
        const path = `${fullName}.dice.count`
        syncRollAtomRegistration(register(path), path, patch.diceCount)
      }
      if (patch.diceFaces !== undefined) {
        const path = `${fullName}.dice.faces`
        syncRollAtomRegistration(register(path), path, patch.diceFaces)
      }
    },
    [field, fullName, register],
  )
  const binding = rollValueRegistrationValue(config)
  const disclosure = config.optionalDisclosure
  const dependencyValues = useDependsOnValues(
    disclosure ? optionalDisclosureDependsOnPaths(disclosure) : [],
    namePrefix,
  )
  const gateValues = useDependsOnValues(disclosure?.addGate?.dependsOn ?? [], namePrefix)
  const commands = useValueCommands({ value: field.value, onChange: onRollChange }, binding, {
    disclosure,
    dependencyValues,
  })
  const frame = resolveLeafPresenceFrame({
    disclosure,
    label: projected.label,
    commands,
    dependencyValues,
    gateValues,
    binding,
    fullName,
  })

  return (
    <FieldPresenceProvider value={frame}>
      <RollValueField
        {...buildFieldShellProps(
          {
            config,
            id,
            hint,
            hintPosition,
            presentationSize,
            controlSize,
          },
          { error: routed.message },
          { sizes: 'none', label: 'visible' },
        )}
        label={projected.label}
        disabled={projected.disabled}
        required={projected.required}
        width={projected.width}
        info={projected.info}
        parts={parts}
        size={presentationSize}
        controlSize={controlSize}
        faces={projected.faces ?? DIE_FACES}
        countMin={projected.countMin}
        countMax={projected.countMax}
        modifierMin={projected.modifierMin}
        modifierMax={projected.modifierMax}
        defaults={{ count: projected.defaultCount, faces: projected.defaultFaces }}
        onBlur={field.onBlur}
        onPartsChange={handlePartsChange}
      />
    </FieldPresenceProvider>
  )
}
