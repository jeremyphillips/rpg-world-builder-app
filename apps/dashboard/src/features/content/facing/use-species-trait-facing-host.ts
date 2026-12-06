import { useMemo } from 'react'
import { useWatch } from 'react-hook-form'

import type { TraitRowForm } from '../species/lib/species-trait-form-schema'
import type { FacingHostConfig } from './facing-host-config.types'
import type { ContentFormCtx } from '../lib/forms/registry/content-form-registry'
import { grantRulesProseContextFromForm } from './grant-rules-prose-context'

export function useSpeciesTraitFacingHost(input: {
  fieldName: string
  selectedIndex: number | null
  hostId: 'species-traits' | 'heritage-options'
  formCtx: ContentFormCtx
}): FacingHostConfig | undefined {
  const rowPrefix =
    input.selectedIndex === null ? undefined : `${input.fieldName}.${input.selectedIndex}`

  const selectedRow = useWatch({
    name: rowPrefix as 'traits.0',
    disabled: !rowPrefix,
  }) as TraitRowForm | undefined

  const context = useMemo(() => grantRulesProseContextFromForm(input.formCtx), [input.formCtx])

  if (input.selectedIndex === null || !selectedRow) return undefined

  return {
    domain: 'trait',
    source: 'draft',
    hostId: input.hostId,
    row: selectedRow,
    ...context,
  }
}
