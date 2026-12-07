'use client'

import { useCallback, useMemo } from 'react'
import { useController, useWatch } from 'react-hook-form'

import { DIE_FACES } from '@rpg/contracts/primitives'

import { RollValueField } from '../../../components/ui/roll-value-field.client'
import { buildFieldShellProps } from '../field-shell-props.lib'
import type { FieldHintPosition } from '../../../components/ui/field.variants'
import type { RollValueFieldPatchResult } from '../../../components/ui/roll-value-field.lib'
import type { RollValueFieldConfig } from '../../field-config'
import { useFieldControlSize } from '../../context/form-section.context'
import { useFieldIssue } from '../../hooks/use-field-issue.client'
import { optionalDisclosureLeafFieldConfig } from '../../config/optional-disclosure-config.lib'
import {
  optionalDisclosureLeafActions,
  optionalDisclosureShellProps,
} from '../../config/optional-disclosure-actions.lib'
import { resolveOptionalDisclosureOpenControlFeedback } from '../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import { useLeafFieldPresenceChrome } from '../presence/use-leaf-field-presence-chrome.client'
import { useRollValueFieldPresenceWritePort } from './roll-value-field-presence-write-port.client'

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
 */
function BoundRollValueField({
  config,
  fullName,
  id,
  hint,
  hintPosition,
}: RollValueFieldRendererProps) {
  const controlSize = useFieldControlSize(config.controlSizeOverride)
  const { field } = useController({ name: fullName })
  const parts = useMemo(() => partsFromRollValue(field.value), [field.value])
  const routed = useFieldIssue(fullName)

  const handlePartsChange = useCallback(
    (patch: RollValueFieldPatchResult) => {
      const current =
        field.value && typeof field.value === 'object' ? (field.value as RollFormRecord) : undefined
      field.onChange(applyPatchToRoll(patch, current))
    },
    [field],
  )

  return (
    <RollValueField
      {...buildFieldShellProps(
        {
          config,
          id,
          hint,
          hintPosition,
          presentationSize: controlSize,
          controlSize,
        },
        { error: routed.message },
        { sizes: 'none', label: 'visible' },
      )}
      parts={parts}
      size={controlSize}
      faces={config.faces ?? DIE_FACES}
      countMin={config.countMin}
      countMax={config.countMax}
      modifierMin={config.modifierMin}
      modifierMax={config.modifierMax}
      defaults={{ count: config.defaultCount, faces: config.defaultFaces }}
      onBlur={field.onBlur}
      onPartsChange={handlePartsChange}
    />
  )
}

function BoundRollValueDisclosedField({
  config,
  fullName,
  id,
  namePrefix,
  hint,
  hintPosition,
}: RollValueFieldRendererProps) {
  const disclosure = config.optionalDisclosure!
  const controlSize = useFieldControlSize(config.controlSizeOverride)
  const watched = useWatch({ name: fullName })
  const writePort = useRollValueFieldPresenceWritePort({
    fullName,
    disclosure,
    watchedValue: watched,
  })
  const leafConfig = optionalDisclosureLeafFieldConfig(config)
  const { field } = useController({ name: fullName })
  const parts = useMemo(() => partsFromRollValue(field.value), [field.value])
  const routed = useFieldIssue(fullName)

  const presence = useLeafFieldPresenceChrome({
    disclosure,
    config: leafConfig,
    namePrefix,
    fullName,
    writePort,
    openPolicy: 'manual-or-populated',
    seedWhenOpening: true,
  })

  const shell = buildFieldShellProps(
    {
      config: leafConfig,
      id,
      hint,
      hintPosition,
      presentationSize: controlSize,
      controlSize,
    },
    { error: routed.message },
    { sizes: 'none', label: 'visible' },
  )

  const feedback = resolveOptionalDisclosureOpenControlFeedback({
    open: presence.open,
    controlId: id,
    error: routed.message,
    invalid: Boolean(routed.message),
    hint,
    hintPosition,
    describedBy: undefined,
  })

  const handlePartsChange = useCallback(
    (patch: RollValueFieldPatchResult) => {
      const current =
        field.value && typeof field.value === 'object' ? (field.value as RollFormRecord) : undefined
      field.onChange(applyPatchToRoll(patch, current))
    },
    [field],
  )

  const disclosureActions = optionalDisclosureShellProps(
    optionalDisclosureLeafActions({ label: config.label, optionalDisclosure: disclosure }),
  )

  return (
    <RollValueField
      {...shell}
      parts={parts}
      size={controlSize}
      faces={config.faces ?? DIE_FACES}
      countMin={config.countMin}
      countMax={config.countMax}
      modifierMin={config.modifierMin}
      modifierMax={config.modifierMax}
      defaults={{ count: config.defaultCount, faces: config.defaultFaces }}
      onBlur={field.onBlur}
      onPartsChange={handlePartsChange}
      controlDescribedBy={feedback.controlDescribedBy}
      controlInvalid={feedback.controlInvalid}
      leafPresence={{
        presence,
        disclosure,
        disclosureActions,
        feedback,
      }}
    />
  )
}

export function RollValueFieldRenderer(props: RollValueFieldRendererProps) {
  if (props.config.optionalDisclosure) {
    return <BoundRollValueDisclosedField {...props} />
  }

  return <BoundRollValueField {...props} />
}
