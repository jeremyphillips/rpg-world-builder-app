'use client'

import * as React from 'react'
import { useWatch } from 'react-hook-form'

import { useFormUiContext } from '../context/form-ui.context'
import { expandRevealKeysToLivePaths } from '../errors/validation-session-reveal-keys.lib'
import {
  computeFormArrayIdentityStamp,
  computeFormFieldStructureStamp,
} from '../ownership/form-field-structure-stamp.lib'

function revealSetKey(revealedPaths: ReadonlySet<string>): string {
  return [...revealedPaths].sort().join('\0')
}

/**
 * Session-owned reveal projection — recomputes when the reveal set, field-tree structure, or
 * array row identity changes, not on unrelated scalar edits.
 */
export function useFormValidationRevealProjection(): ReadonlySet<string> {
  const { validationSessionRevealedPaths, fields } = useFormUiContext()
  const formValues = (useWatch() ?? {}) as Record<string, unknown>
  const formValuesRef = React.useRef(formValues)
  formValuesRef.current = formValues

  const structureStamp = computeFormFieldStructureStamp(fields)
  const arrayIdentityStamp = computeFormArrayIdentityStamp(fields, formValues)
  const revealedKey = revealSetKey(validationSessionRevealedPaths)

  return React.useMemo(
    () =>
      expandRevealKeysToLivePaths(validationSessionRevealedPaths, fields, formValuesRef.current),
    [validationSessionRevealedPaths, fields, revealedKey, structureStamp, arrayIdentityStamp],
  )
}
