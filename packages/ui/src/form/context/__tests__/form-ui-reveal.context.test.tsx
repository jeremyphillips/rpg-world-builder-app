import * as React from 'react'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { FormUiProvider, useFormUiContext } from '../form-ui.context'
import { isPathRevealed } from '../../errors/resolve-field-error-presentation.lib'

function wrapper({ children }: { children: React.ReactNode }) {
  return <FormUiProvider>{children}</FormUiProvider>
}

describe('FormUiProvider validation session reveal', () => {
  it('accumulates revealed paths and clears them on resetValidationPresentation', () => {
    const { result } = renderHook(() => useFormUiContext(), { wrapper })

    expect(result.current.validationSessionRevealedPaths.size).toBe(0)

    act(() => {
      result.current.markFieldsRevealed(['name'])
    })
    expect(isPathRevealed('name', result.current.validationSessionRevealedPaths)).toBe(true)

    act(() => {
      result.current.markFieldsRevealed(['creatureType', 'alignment'])
    })
    expect(isPathRevealed('creatureType', result.current.validationSessionRevealedPaths)).toBe(true)
    expect(result.current.validationSessionRevealedPaths.has('name')).toBe(true)

    act(() => {
      result.current.markSubmitAttempted()
    })
    expect(result.current.hasAttemptedSubmit).toBe(true)

    act(() => {
      result.current.resetValidationPresentation()
    })

    expect(result.current.validationSessionRevealedPaths.size).toBe(0)
    expect(result.current.hasAttemptedSubmit).toBe(false)
  })
})
