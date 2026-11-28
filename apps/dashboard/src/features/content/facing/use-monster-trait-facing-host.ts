import { classifyMonsterTraitDraftRow } from '@rpg/contracts'
import { useWatch } from 'react-hook-form'

import type { FacingHostConfig } from './facing-host-config.types'
import type { MonsterFormValues } from '../monsters/lib/monster-form-values'

export function useMonsterTraitFacingHost(input: {
  fieldName: string
  selectedIndex: number | null
}): FacingHostConfig | undefined {
  const rowPrefix =
    input.selectedIndex === null ? undefined : `${input.fieldName}.${input.selectedIndex}`

  const name = useWatch<MonsterFormValues, 'name'>({ name: 'name' })
  const lair = useWatch<MonsterFormValues, 'lair'>({ name: 'lair' })
  const forms = useWatch<MonsterFormValues, 'forms'>({ name: 'forms' })
  const movement = useWatch<MonsterFormValues, 'movement'>({ name: 'movement' })
  const movementAlternative = useWatch<MonsterFormValues, 'movementAlternative'>({
    name: 'movementAlternative',
  })

  const selectedRow: unknown = useWatch({
    name: rowPrefix as 'traits.0',
    disabled: !rowPrefix,
  })

  if (input.selectedIndex === null || selectedRow === undefined || selectedRow === null) {
    return undefined
  }
  if (typeof selectedRow !== 'object') {
    return undefined
  }

  void classifyMonsterTraitDraftRow(selectedRow)

  return {
    domain: 'trait',
    source: 'draft',
    hostId: 'monster-traits',
    row: selectedRow,
    monster: { name: name ?? '', lair, forms, movement, movementAlternative },
  }
}
