import { useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { contentGrantSchema, createGrantRowId, type GrantGroups } from '@rpg/contracts'
import { ButtonDropdown, toast } from '@rpg/ui'
import { getArrayFieldMutators, useArrayFieldContext } from '@rpg/ui/form'

import { grantFromPersistedFormValue } from '../../../persisted-grant-form-schema'

const GRANT_ACTION_INVALID_MESSAGE =
  'Complete this grant before duplicating or moving it to another unlock group.'

function groupLocation(path: string | undefined) {
  const match = path?.match(/^(.*grantGroups)\.(\d+)\.grants$/)
  if (!match?.[1]) return undefined
  return { groupsPath: match[1], groupIndex: Number(match[2]) }
}

/** Move or copy a row across groups in a single form update. */
export function GrantRowActionsSlot() {
  const array = useArrayFieldContext()
  const { control, getValues, trigger } = useFormContext()
  const location = groupLocation(array?.fullArrayName)
  const groupsPath = location?.groupsPath ?? 'grantGroups'
  const groups = useWatch({ name: groupsPath }) as GrantGroups | undefined
  const rowIndex = array?.rowIndex ?? 0
  const groupIndex = location?.groupIndex ?? 0
  const rowValue = groups?.[groupIndex]?.grants[rowIndex]
  const parsedGrant = useMemo(() => {
    if (!rowValue) return { ok: false as const }
    const parsed = contentGrantSchema.safeParse(grantFromPersistedFormValue(rowValue))
    return parsed.success ? { ok: true as const, data: parsed.data } : { ok: false as const }
  }, [rowValue])

  if (!array || !location || !groups) return null

  const actionItems = [
    { id: 'duplicate', label: 'Duplicate grant' },
    ...groups.flatMap((group, index) => {
      if (index === groupIndex) return []
      const level = group.unlock?.level
      return [
        {
          id: String(index),
          label: level === undefined ? 'Move to grants when gained' : `Move to level ${level}`,
        },
      ]
    }),
  ]
  const items =
    parsedGrant.ok === true
      ? actionItems
      : actionItems.map((item) => ({
          ...item,
          disabled: true,
          disabledReason: GRANT_ACTION_INVALID_MESSAGE,
        }))

  function applyAction(action: string) {
    const current = getValues(groupsPath) as GrantGroups
    const group = current[groupIndex]
    const row = group?.grants[rowIndex]
    if (!group || !row) return

    const parsed = contentGrantSchema.safeParse(grantFromPersistedFormValue(row))
    if (!parsed.success) {
      toast.error(GRANT_ACTION_INVALID_MESSAGE)
      return
    }

    const source = getArrayFieldMutators(control, `${groupsPath}.${groupIndex}.grants`)
    if (!source) return
    if (action === 'duplicate') {
      source.append({ ...structuredClone(parsed.data), id: createGrantRowId() })
      return
    }

    const targetIndex = Number(action)
    if (!Number.isInteger(targetIndex) || !current[targetIndex] || targetIndex === groupIndex)
      return
    const target = getArrayFieldMutators(control, `${groupsPath}.${targetIndex}.grants`)
    const groupsArray = getArrayFieldMutators(control, groupsPath)
    if (!target || !groupsArray) return

    // Append before removing so the destination path still addresses the original group.
    target.append(parsed.data)
    if (group.grants.length === 1) groupsArray.remove(groupIndex)
    else source.remove(rowIndex)
    void trigger(groupsPath)
  }

  return (
    <ButtonDropdown
      label="Grant actions"
      enableSearch={false}
      groups={[]}
      width="fit"
      items={items}
      onSelectItem={applyAction}
    />
  )
}
