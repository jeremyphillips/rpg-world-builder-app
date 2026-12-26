import {
  createDefaultOrganizationMembershipTitleDefinition,
  snapshotOrganizationMembershipTitlesFromPreset,
  type OrganizationAuthoringPresetId,
} from '@rpg/contracts'
import { getFormSessionBaseline, readFormValuePath } from '@rpg/ui/form'
import { useEffect, useLayoutEffect } from 'react'
import { useFormContext, type FieldValues, type UseFormReturn } from 'react-hook-form'

import {
  getContentFormPersistAcknowledgedResetDocument,
  hasContentFormPersistAcknowledgedResetEpochActive,
} from '../../../lib/forms/shells/submit/content-form-persist-baseline-reset.lib'
import { membersTitlesFieldPath } from '../../lib/membership-titles/organization-membership-titles-form.lib'
import {
  isOrganizationAuthoringPresetId,
  organizationStartingPointFieldPath,
} from '../../lib/presets/organization-starting-point.lib'

function registerPersistedField(
  form: ReturnType<typeof useFormContext>,
  fieldPath: string,
  value: unknown,
) {
  if (value === undefined) return
  form.register(fieldPath, { value, shouldUnregister: false })
}

const PERSISTED_MEMBERSHIP_TITLE_ROW_KEYS = ['id', 'sourceTitleId'] as const

function findBaselineMembershipTitleRow(
  baselineTitles: readonly unknown[],
  row: Record<string, unknown>,
  index: number,
): Record<string, unknown> | undefined {
  const rowId = row.id
  if (typeof rowId === 'string' && rowId.length > 0) {
    const match = baselineTitles.find(
      (candidate) =>
        candidate != null &&
        typeof candidate === 'object' &&
        (candidate as Record<string, unknown>).id === rowId,
    )
    if (match != null && typeof match === 'object') {
      return match as Record<string, unknown>
    }
  }
  const atIndex = baselineTitles[index]
  return atIndex != null && typeof atIndex === 'object'
    ? (atIndex as Record<string, unknown>)
    : undefined
}

/** Field-array reset keeps only rendered inputs; restore catalog ids from the session baseline. */
function restorePersistedMembershipTitleRowFields(
  row: Record<string, unknown>,
  baselineTitles: readonly unknown[],
  index: number,
): Record<string, unknown> {
  const baselineRow = findBaselineMembershipTitleRow(baselineTitles, row, index)
  if (!baselineRow) return row

  let next: Record<string, unknown> | null = null
  const assign = (key: string, value: unknown) => {
    if (value === undefined) return
    if (!next) next = { ...row }
    next[key] = value
  }

  for (const key of PERSISTED_MEMBERSHIP_TITLE_ROW_KEYS) {
    if (row[key] === undefined && baselineRow[key] !== undefined) {
      assign(key, baselineRow[key])
    }
  }

  return next ?? row
}

function resolveMembershipTitlesBaselineReference(
  form: UseFormReturn<FieldValues>,
  titlesPath: string,
): readonly unknown[] | undefined {
  if (hasContentFormPersistAcknowledgedResetEpochActive(form)) {
    const acknowledged = getContentFormPersistAcknowledgedResetDocument(form)
    const fromAcknowledged = readFormValuePath(acknowledged, titlesPath)
    if (Array.isArray(fromAcknowledged)) return fromAcknowledged
  }
  const sessionBaseline = getFormSessionBaseline(
    form.control as Parameters<typeof getFormSessionBaseline>[0],
  )?.baseline
  const fromSession = readFormValuePath(sessionBaseline, titlesPath)
  return Array.isArray(fromSession) ? fromSession : undefined
}

function membershipTitleRowNeedsPresetMaterialization(
  row: Record<string, unknown> | undefined,
): boolean {
  if (!row || typeof row !== 'object') return false
  return (
    typeof row.label !== 'string' ||
    row.label.length === 0 ||
    row.priority === undefined ||
    row.priority === null
  )
}

/**
 * Keeps `members.titles` and each row’s identity and preset provenance registered under React Hook Form
 * `shouldUnregister`.
 *
 * Row count comes from `watch`, not `useWatch`. `useWatch` lags a frame after
 * `useFieldArray` `remove`, and the leftover id controller writes the removed
 * row back.
 */
export function OrganizationMembershipTitlesRegistration({ prefix }: { prefix?: string }) {
  const form = useFormContext()
  const path = membersTitlesFieldPath(prefix)
  const startingPointPath = organizationStartingPointFieldPath(prefix)
  const titles = form.watch(path) as unknown[] | undefined
  const startingPointId = form.watch(startingPointPath) as OrganizationAuthoringPresetId | undefined
  const rowCount = Array.isArray(titles) ? titles.length : 0

  useEffect(() => {
    form.register(path, { shouldUnregister: false })
  }, [form, path])

  useLayoutEffect(() => {
    let rows = form.getValues(path) as Array<Record<string, unknown>> | undefined
    if (!Array.isArray(rows) || rows.length === 0) return

    const baselineTitles = resolveMembershipTitlesBaselineReference(
      form as UseFormReturn<FieldValues>,
      path,
    )
    if (baselineTitles) {
      const restored = rows.map((row, index) =>
        row && typeof row === 'object'
          ? restorePersistedMembershipTitleRowFields(row, baselineTitles, index)
          : row,
      )
      if (JSON.stringify(restored) !== JSON.stringify(rows)) {
        form.setValue(path, restored, { shouldDirty: false, shouldValidate: false })
        rows = restored
      }
    }

    let nextRows = rows
    if (isOrganizationAuthoringPresetId(startingPointId)) {
      const presetRows = snapshotOrganizationMembershipTitlesFromPreset(startingPointId)
      if (
        rows.length === presetRows.length &&
        rows.some((row, index) =>
          membershipTitleRowNeedsPresetMaterialization(row) ? presetRows[index] : false,
        )
      ) {
        nextRows = presetRows as unknown as Array<Record<string, unknown>>
      }
    } else {
      nextRows = rows.map((row) => {
        if (!row || typeof row !== 'object') return row
        if (typeof row.id === 'string' && row.id.length > 0) return row
        const { id } = createDefaultOrganizationMembershipTitleDefinition()
        return { ...row, id }
      })
    }

    if (JSON.stringify(nextRows) !== JSON.stringify(rows)) {
      form.setValue(path, nextRows, { shouldDirty: false, shouldValidate: false })
      rows = nextRows
    }

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index]
      if (!row || typeof row !== 'object') continue
      const rowPrefix = `${path}.${index}`

      registerPersistedField(form, `${rowPrefix}.id`, row.id)
      registerPersistedField(form, `${rowPrefix}.sourceTitleId`, row.sourceTitleId)
      registerPersistedField(form, `${rowPrefix}.label`, row.label)
      registerPersistedField(form, `${rowPrefix}.priority`, row.priority)
      const templateId = (row.npcRecommendation as { templateId?: unknown } | undefined)?.templateId
      registerPersistedField(form, `${rowPrefix}.npcRecommendation.templateId`, templateId)
    }
  }, [form, path, rowCount, startingPointId, titles])

  return null
}
