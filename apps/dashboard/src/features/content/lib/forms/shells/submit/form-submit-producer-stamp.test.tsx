/**
 * @vitest-environment jsdom
 */
import type React from 'react'
import { act, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'

import {
  hasContentFormPersistBaselineResetPending,
  markContentFormPersistBaselineReset,
} from './content-form-persist-baseline-reset.lib'
import {
  FormSubmitProducerBoundary,
  type FormSubmitStampWatchRefs,
} from './form-submit-producer-boundary.client'
import { createEmptyFormValidationProducerSession } from '@rpg/ui/form'

function StampHarness({
  boundaryProps,
}: {
  boundaryProps: React.ComponentProps<typeof FormSubmitProducerBoundary>
}) {
  const form = useForm({ defaultValues: { name: 'A', level: 2 } })

  return (
    <FormProvider {...form}>
      <FormSubmitProducerBoundary {...boundaryProps}>
        <HarnessControls refsRef={boundaryProps.stampWatchRefsRef} />
      </FormSubmitProducerBoundary>
    </FormProvider>
  )
}

function HarnessControls({
  refsRef,
}: {
  refsRef: React.RefObject<FormSubmitStampWatchRefs | null>
}) {
  const form = useFormContext<{ name: string; level: number }>()

  return (
    <button
      type="button"
      onClick={() => {
        const refs = refsRef.current
        if (!refs) return
        refs.persistingRef.current += 1
        refs.persistValuesSnapshotRef.current = JSON.stringify(form.getValues())
        refs.persistSupersededRef.current = false
        markContentFormPersistBaselineReset(form)
        expect(hasContentFormPersistBaselineResetPending(form)).toBe(true)
        form.reset({ name: 'Saved', level: 9 })
        refs.persistingRef.current -= 1
      }}
    >
      Simulate persist reset
    </button>
  )
}

describe('form submit producer stamp watch', () => {
  it('does not bump stamp during a marked post-persist baseline reset', () => {
    const stampRef = { current: 0 }
    const persistingRef = { current: 0 }
    const persistSupersededRef = { current: false }
    const persistValuesSnapshotRef = { current: null as string | null }
    const stampWatchRefsRef: React.RefObject<FormSubmitStampWatchRefs> = {
      current: {
        stampRef,
        stampWatchLeasesRef: { current: 0 },
        stampWatchCleanupRef: { current: null },
        persistingRef,
        persistValuesSnapshotRef,
        persistSupersededRef,
        uiRef: { current: null },
        setSnapshotStamp: () => undefined,
      },
    }

    const { getByRole } = render(
      <StampHarness
        boundaryProps={{
          mountProducerChrome: true,
          producerSession: createEmptyFormValidationProducerSession(),
          snapshotStamp: 0,
          replaceSlot: () => undefined,
          interactiveResolverFields: [],
          stampWatchRefsRef,
          children: null,
        }}
      />,
    )

    act(() => {
      getByRole('button', { name: 'Simulate persist reset' }).click()
    })

    expect(stampRef.current).toBe(0)
    expect(persistSupersededRef.current).toBe(false)
  })
})
