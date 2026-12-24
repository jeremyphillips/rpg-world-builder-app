import {
  createDefaultOrganizationMembershipTitleDefinition,
  snapshotOrganizationMembershipTitlesFromPreset,
  type OrganizationAuthoringPresetId,
} from '@rpg/contracts'
import { useEffect, useLayoutEffect } from 'react'
import { useFormContext } from 'react-hook-form'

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
