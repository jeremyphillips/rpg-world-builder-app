'use client'

import * as React from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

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
  const { validationSessionRevealedPaths, fields, progressiveValidationEpoch } = useFormUiContext()
  const form = useFormContext()
  const formValues = (useWatch() ?? {}) as Record<string, unknown>

  const structureStamp = computeFormFieldStructureStamp(fields)
  const arrayIdentityStamp = computeFormArrayIdentityStamp(fields, formValues)
  const identityKey = `${revealSetKey(validationSessionRevealedPaths)}\0${structureStamp}\0${arrayIdentityStamp}\0${progressiveValidationEpoch}`

  return React.useMemo(() => {
    const liveValues = form.getValues() as Record<string, unknown>
    return expandRevealKeysToLivePaths(validationSessionRevealedPaths, fields, liveValues)
  }, [validationSessionRevealedPaths, fields, form, identityKey])
}
