import { parseSelectNumberInput } from '@rpg/contracts'
import type { UseFormReturn } from 'react-hook-form'

import {
  getContentFormPersistAcknowledgedResetDocument,
  hasContentFormPersistAcknowledgedResetEpochActive,
} from '../../lib/forms/shells/submit/content-form-persist-baseline-reset.lib'
import type { FeatureRowForm } from './class-feature-form-fields'
import type { ClassFormValues } from './class-form-fields'

const FEATURES_FIELD_NAME = 'features'

function readPersistAcknowledgedFeatureLevel(
  acknowledged: Record<string, unknown>,
  featureRow: FeatureRowForm | undefined,
): number | string | undefined {
  if (!featureRow || !Array.isArray(acknowledged.features)) return undefined
  const rowId = featureRow.id
  const match =
    rowId !== undefined
      ? (acknowledged.features as FeatureRowForm[]).find((row) => row.id === rowId)
      : undefined
  return match?.level
}

function shouldSkipLevelNormalizeAfterPersistReset(
  form: UseFormReturn<ClassFormValues>,
  selectedIndex: number,
  selectedLevel: number | string,
): boolean {
  if (!hasContentFormPersistAcknowledgedResetEpochActive(form)) return false
  const acknowledged = getContentFormPersistAcknowledgedResetDocument(form)
  if (!acknowledged) return false
  const liveRow = form.getValues(`${FEATURES_FIELD_NAME}.${selectedIndex}`) as
    | FeatureRowForm
    | undefined
  const acknowledgedLevel = readPersistAcknowledgedFeatureLevel(acknowledged, liveRow)
  if (acknowledgedLevel === undefined) return false
  return String(selectedLevel) === String(acknowledgedLevel)
}

function readSessionBaselineFeatureLevel(
  sessionBaseline: unknown,
  featureRowId: string | undefined,
): number | string | undefined {
  if (!featureRowId || !sessionBaseline || typeof sessionBaseline !== 'object') return undefined
  const features = (sessionBaseline as ClassFormValues).features
  if (!Array.isArray(features)) return undefined
  const match = features.find((row) => row.id === featureRowId)
  return match?.level
}

/** Gates level-driven reorder so reset- or baseline-shaped watch noise does not resort features. */
export function shouldSkipFeatureLevelNormalizeOrder(
  form: UseFormReturn<ClassFormValues>,
  input: {
    sessionBaseline: unknown
    selectedIndex: number
    selectedLevel: number | string
    featureRowId: string
    liveRow?: FeatureRowForm
  },
): boolean {
  if (shouldSkipLevelNormalizeAfterPersistReset(form, input.selectedIndex, input.selectedLevel)) {
    return true
  }
  const levelFieldName =
    `${FEATURES_FIELD_NAME}.${input.selectedIndex}.level` as `features.${number}.level`
  if (!form.getFieldState(levelFieldName).isTouched) {
    return true
  }
  const rowId = input.liveRow?.id ?? input.featureRowId
  const baselineLevel = readSessionBaselineFeatureLevel(input.sessionBaseline, rowId)
  if (baselineLevel !== undefined && String(baselineLevel) === String(input.selectedLevel)) {
    return true
  }
  return false
}

/** True when post-baseline-resync ref level matches live `getValues` for the selected row. */
export function isFeatureLevelNormalizeSettled(
  levelByFieldId: Map<string, number | string>,
  selectedFieldId: string,
  liveLevel: number | string | undefined,
): boolean {
  if (liveLevel === undefined) return false
  const refLevel = levelByFieldId.get(selectedFieldId)
  if (refLevel === undefined) return false
  return String(refLevel) === String(liveLevel)
}

export function compareFeaturesByLevel(left: unknown, right: unknown): number {
  const readLevel = (row: unknown) => {
    const level = parseSelectNumberInput((row as FeatureRowForm | undefined)?.level)
    return level ?? Number.POSITIVE_INFINITY
  }

  return readLevel(left) - readLevel(right)
}
