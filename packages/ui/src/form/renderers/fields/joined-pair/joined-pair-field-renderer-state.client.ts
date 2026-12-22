'use client'

import { useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { useController } from 'react-hook-form'

import { useDependsOnValues } from '../../../config/form-depends-on.client'
import { useFieldRowParticipation } from '../../../../components/field/anatomy/field-row-anatomy.context'
import { useFieldErrorPresentation } from '../../../context/array-item-presentation.context'
import { resolveRowAwareFieldHintPresentation } from '../../../config/resolve-row-field-hint.lib'
import { resolveFieldLabelVisibility } from '../../../form-heading.lib'
import { normalizeFieldHint, type JoinedPairFieldConfig } from '../../../field-config'
import { useLateBaselineRegistration } from '../../../session/form-session-baseline.client'
import {
  amountAfterJoinedPairUnitChange,
  buildJoinedPairControls,
  joinedPairUsesPresentationEndSelect,
  resolveJoinedPairBoundPaths,
  resolveJoinedPairControlIds,
  resolveJoinedPairStartOccupant,
} from './joined-pair-field-renderer.lib'

export type JoinedPairFieldRendererStateOptions = {
  /** Row-hint normalization when the message is hoisted to a parent disclosure. */
  rowAwareHints?: boolean
}

function joinedPairStartOptionsDependsOn(config: JoinedPairFieldConfig): readonly string[] {
  if (config.start.kind !== 'select') return []
  return config.start.optionsResolve?.dependsOn ?? []
}

function joinedPairHintDependsOn(config: JoinedPairFieldConfig): readonly string[] {
  return normalizeFieldHint(config.hint).resolve?.dependsOn ?? []
}

/** Shared RHF + presentation state for joined-pair field renderers. */
export function useJoinedPairFieldRendererState(
  config: JoinedPairFieldConfig,
  id: string,
  namePrefix?: string,
  options: JoinedPairFieldRendererStateOptions = {},
) {
  const inAnatomyRow = useFieldRowParticipation()
  const rowAwareHints = options.rowAwareHints ?? inAnatomyRow
  const { startPath, endPath } = resolveJoinedPairBoundPaths(config, namePrefix)
  const ids = resolveJoinedPairControlIds(id, config)
  const presentationEnd = joinedPairUsesPresentationEndSelect(config)
  const presentationEndSelect = presentationEnd ? config.presentationEndSelect : undefined

  const startDefaultValue = config.start.kind === 'select' ? config.start.defaultValue : undefined
  useLateBaselineRegistration(startPath, startDefaultValue)
  const startController = useController({
    name: startPath,
    ...(startDefaultValue !== undefined ? { defaultValue: startDefaultValue } : {}),
  })
  const endDefaultValue =
    endPath !== undefined && config.end.kind === 'select' ? config.end.defaultValue : undefined
  useLateBaselineRegistration(endPath ?? '__joinedPairUnusedEnd', endDefaultValue)
  const endController = useController({
    name: endPath ?? '__joinedPairUnusedEnd',
    disabled: endPath === undefined,
    ...(endDefaultValue !== undefined ? { defaultValue: endDefaultValue } : {}),
  })
  const startValue = startController.field.value
  const [presentationUnit, setPresentationUnit] = useState<string | number | undefined>(() => {
    if (!presentationEndSelect) return undefined
    const end = config.end
    const fallback = end.kind === 'select' ? end.defaultValue : undefined
    return presentationEndSelect.unitFromStart(startValue) ?? fallback
  })
  const [syncedStartValue, setSyncedStartValue] = useState(startValue)
  if (presentationEndSelect && startValue !== syncedStartValue) {
    setSyncedStartValue(startValue)
    setPresentationUnit(presentationEndSelect.unitFromStart(startValue))
  }
  const unitValue = presentationEnd
    ? presentationUnit
    : endPath !== undefined
      ? endController.field.value
      : undefined
  const startOptionsDependsOn = joinedPairStartOptionsDependsOn(config)
  const optionValues = useDependsOnValues(startOptionsDependsOn, namePrefix)
  const hintValues = useDependsOnValues(joinedPairHintDependsOn(config), namePrefix)
  const startOccupant = useMemo(
    () => resolveJoinedPairStartOccupant(config, optionValues, unitValue, endDefaultValue),
    [config, endDefaultValue, optionValues, unitValue],
  )
  const startField = {
    ...startController.field,
    onChange: (value: unknown) => {
      if (presentationEndSelect) {
        flushSync(() => {
          setPresentationUnit(presentationEndSelect.unitFromStart(value))
        })
      }
      startController.field.onChange(value)
    },
  }
  const boundEndField = {
    ...endController.field,
    onChange: (next: unknown) => {
      if (config.clearAmountWhenUnitChanges) {
        const nextAmount = amountAfterJoinedPairUnitChange(
          startController.field.value,
          endController.field.value,
          next,
        )
        if (nextAmount !== startController.field.value) {
          startController.field.onChange(nextAmount)
        }
      }
      endController.field.onChange(next)
    },
  }
  const presentationEndField = {
    value: presentationUnit,
    onChange: (next: unknown) => {
      if (!presentationEndSelect) return
      const nextUnit = next as string | number
      const previousStart = startController.field.value
      const nextStart = presentationEndSelect.startAfterUnitChange(
        previousStart,
        presentationUnit,
        nextUnit,
      )
      if (nextStart !== previousStart) {
        flushSync(() => {
          setPresentationUnit(presentationEndSelect.unitFromStart(nextStart))
        })
        startController.field.onChange(nextStart)
      } else {
        setPresentationUnit(nextUnit)
      }
    },
    onBlur: () => {},
  }
  const endField = presentationEnd ? presentationEndField : boundEndField

  const validation = useFieldErrorPresentation(undefined, startPath)
  const startPresentation = useFieldErrorPresentation(
    startController.fieldState.error?.message,
    startPath,
  )
  const endPresentation = useFieldErrorPresentation(
    endController.fieldState.error?.message,
    endPath,
  )
  const hintPresentation = resolveRowAwareFieldHintPresentation(config, hintValues, rowAwareHints)
  const labelVisibility = resolveFieldLabelVisibility(config)
  const controls = buildJoinedPairControls(
    { ...config, start: startOccupant },
    ids,
    startField,
    endField,
    {
      start: Boolean(startPresentation.invalid),
      end: Boolean(endPresentation.invalid),
    },
    validation,
  )

  return {
    startOccupant,
    endOccupant: config.end,
    controls,
    validation,
    hintPresentation,
    labelVisibility,
    startValue: startController.field.value,
    onStartChange: (value: unknown) => {
      startField.onChange(value)
    },
  }
}
