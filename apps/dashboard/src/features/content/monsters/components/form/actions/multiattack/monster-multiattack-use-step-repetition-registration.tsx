import {
  multiattackUseClauseHasRepetition,
  multiattackUseClauseRepetitionRepairRequired,
} from '@rpg/contracts'
import { resolveDependsOnWatchName } from '@rpg/ui/form'
import { useLayoutEffect, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import type { MonsterActionDraftRow } from '../../../../lib/actions/draft/monster-action-presets'
import { multiattackActionKindById } from '../../../../lib/actions/multiattack/monster-multiattack-use-repetition.lib'
import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'

const REPETITION_GHOST_STRIP_PASSES = 12

function stripKey(record: Record<string, unknown>, key: string): boolean {
  if (!(key in record)) return false
  delete record[key]
  return true
}

function readNestedValue(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (!current || typeof current !== 'object') return undefined
    return (current as Record<string, unknown>)[segment]
  }, source)
}

export function MonsterMultiattackUseStepRepetitionRegistration({
  namePrefix,
  sectionRowsDependsOn,
  fallbackActionRows,
}: {
  namePrefix: string
  sectionRowsDependsOn: string
  fallbackActionRows?: readonly MonsterActionDraftRow[]
}) {
  const form = useFormContext<MonsterFormValues>()
  const ghostStripPassesRef = useRef(0)
  const driverSnapshot = useWatch({
    name: [
      sectionRowsDependsOn,
      `${namePrefix}.actionId`,
      `${namePrefix}.count`,
      `${namePrefix}.optional`,
    ],
  })

  useLayoutEffect(() => {
    let cancelled = false

    const stripInvalidUseStepKeys = () => {
      if (cancelled) return

      const step = form.getValues(namePrefix) as Record<string, unknown> | undefined
      if (!step || typeof step !== 'object') return

      const sectionRowsPath = resolveDependsOnWatchName(sectionRowsDependsOn, namePrefix)
      const watchedSectionRows = readNestedValue(form.getValues(), sectionRowsPath)
      const actionRows =
        Array.isArray(watchedSectionRows) && watchedSectionRows.length > 0
          ? (watchedSectionRows as MonsterActionDraftRow[])
          : [...(fallbackActionRows ?? [])]
      const actionId = typeof step.actionId === 'string' ? step.actionId : undefined
      const actionKind = multiattackActionKindById(actionId, actionRows)

      if (multiattackUseClauseRepetitionRepairRequired(actionKind, step.count)) {
        return
      }
      const defaultStep = readNestedValue(form.formState.defaultValues, namePrefix)
      const defaultRecord =
        defaultStep && typeof defaultStep === 'object'
          ? (defaultStep as Record<string, unknown>)
          : {}

      const repetitionRepairRequired = multiattackUseClauseRepetitionRepairRequired(
        actionKind,
        step.count,
      )

      const next: Record<string, unknown> = { ...step }
      let changed = false

      if (
        !repetitionRepairRequired &&
        ghostStripPassesRef.current < REPETITION_GHOST_STRIP_PASSES
      ) {
        ghostStripPassesRef.current += 1
        for (const key of ['count', 'spellId', 'optional'] as const) {
          if (key === 'spellId' && actionKind === 'spell') continue
          if (!(key in defaultRecord)) {
            form.unregister(`${namePrefix}.${key}` as never, { keepValue: false })
            if (stripKey(next, key)) {
              changed = true
            }
          }
        }
      }

      if (
        !repetitionRepairRequired &&
        'count' in next &&
        !multiattackUseClauseHasRepetition(next.count)
      ) {
        changed = stripKey(next, 'count') || changed
      }
      if (actionKind !== 'spell' && stripKey(next, 'spellId')) {
        changed = true
      }
      if (next.optional !== true && stripKey(next, 'optional')) {
        changed = true
      }

      if (!changed || JSON.stringify(step) === JSON.stringify(next)) {
        if (
          !repetitionRepairRequired &&
          ghostStripPassesRef.current < REPETITION_GHOST_STRIP_PASSES
        ) {
          queueMicrotask(stripInvalidUseStepKeys)
        }
        return
      }

      for (const key of ['count', 'spellId', 'optional'] as const) {
        if (!(key in next) && key in step) {
          form.unregister(`${namePrefix}.${key}` as never, { keepValue: false })
        }
      }

      form.setValue(namePrefix, next, { shouldDirty: false, shouldValidate: false })
      if (!repetitionRepairRequired) {
        queueMicrotask(stripInvalidUseStepKeys)
      }
    }

    stripInvalidUseStepKeys()
    return () => {
      cancelled = true
    }
  }, [driverSnapshot, fallbackActionRows, form, namePrefix, sectionRowsDependsOn])

  return null
}
