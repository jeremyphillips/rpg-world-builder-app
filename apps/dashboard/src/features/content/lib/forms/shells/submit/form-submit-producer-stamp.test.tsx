/**
 * @vitest-environment jsdom
 */
import type React from 'react'
import { act, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'

import {
  consumeContentFormPersistBaselineReset,
  endContentFormPersistAcknowledgedResetEpoch,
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
        markContentFormPersistBaselineReset(form, { name: 'Saved', level: 9 })
        expect(hasContentFormPersistBaselineResetPending(form)).toBe(true)
        form.reset({ name: 'Saved', level: 9 })
        consumeContentFormPersistBaselineReset(form)
        refs.persistingRef.current -= 1
        endContentFormPersistAcknowledgedResetEpoch(form)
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
        commitPipelineActiveRef: { current: false },
        commitPipelineValuesSnapshotRef: { current: null as Record<string, unknown> | null },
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

  it('ignores per-field watches during a marked post-persist baseline reset', () => {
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
        commitPipelineActiveRef: { current: false },
        commitPipelineValuesSnapshotRef: { current: null as Record<string, unknown> | null },
        uiRef: { current: null },
        setSnapshotStamp: () => undefined,
      },
    }

    function Controls() {
      const form = useFormContext<{ name: string; level: number }>()

      return (
        <button
          type="button"
          onClick={() => {
            const refs = stampWatchRefsRef.current
            if (!refs) return
            refs.persistingRef.current += 1
            markContentFormPersistBaselineReset(form, { name: 'Saved', level: 9 })
            form.reset({ name: 'Saved', level: 9 }, { keepDefaultValues: false })
            consumeContentFormPersistBaselineReset(form)
            refs.persistingRef.current -= 1
            endContentFormPersistAcknowledgedResetEpoch(form)
          }}
        >
          Reset with field watches
        </button>
      )
    }

    function Harness() {
      const form = useForm({ defaultValues: { name: 'A', level: 2 } })
      return (
        <FormProvider {...form}>
          <FormSubmitProducerBoundary
            mountProducerChrome
            producerSession={createEmptyFormValidationProducerSession()}
            snapshotStamp={0}
            replaceSlot={() => undefined}
            interactiveResolverFields={[]}
            stampWatchRefsRef={stampWatchRefsRef}
          >
            <Controls />
          </FormSubmitProducerBoundary>
        </FormProvider>
      )
    }

    const { getByRole } = render(<Harness />)

    act(() => {
      getByRole('button', { name: 'Reset with field watches' }).click()
    })

    expect(stampRef.current).toBe(0)
    expect(persistSupersededRef.current).toBe(false)
  })

  function createStampWatchRefs() {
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
        commitPipelineActiveRef: { current: false },
        commitPipelineValuesSnapshotRef: { current: null as Record<string, unknown> | null },
        uiRef: { current: null },
        setSnapshotStamp: () => undefined,
      },
    }
    return {
      stampRef,
      persistingRef,
      persistSupersededRef,
      persistValuesSnapshotRef,
      stampWatchRefsRef,
    }
  }

  it('ignores deferred named-field watches after baseline consume during persist', () => {
    const refs = createStampWatchRefs()

    function Controls() {
      const form = useFormContext<{ name: string; media: { assetId: string } }>()

      return (
        <button
          type="button"
          onClick={() => {
            const stampRefs = refs.stampWatchRefsRef.current!
            stampRefs.persistingRef.current += 1
            stampRefs.persistValuesSnapshotRef.current = JSON.stringify({
              name: 'A',
              media: { assetId: 'client' },
            })
            const acknowledged = { name: 'A', media: { assetId: 'server' } }
            markContentFormPersistBaselineReset(form, acknowledged)
            form.reset(acknowledged)
            consumeContentFormPersistBaselineReset(form)
            form.setValue('media', { assetId: 'server' }, { shouldDirty: false })
          }}
        >
          Deferred field reset
        </button>
      )
    }

    function Harness() {
      const form = useForm({ defaultValues: { name: 'A', media: { assetId: 'client' } } })
      return (
        <FormProvider {...form}>
          <FormSubmitProducerBoundary
            mountProducerChrome
            producerSession={createEmptyFormValidationProducerSession()}
            snapshotStamp={0}
            replaceSlot={() => undefined}
            interactiveResolverFields={[]}
            stampWatchRefsRef={refs.stampWatchRefsRef}
          >
            <Controls />
          </FormSubmitProducerBoundary>
        </FormProvider>
      )
    }

    const { getByRole } = render(<Harness />)

    act(() => {
      getByRole('button', { name: 'Deferred field reset' }).click()
    })

    expect(refs.stampRef.current).toBe(0)
    expect(refs.persistSupersededRef.current).toBe(false)
  })

  it('supersedes genuine mid-persist field edits before and after acknowledged reset', () => {
    const refs = createStampWatchRefs()

    function Controls() {
      const form = useFormContext<{ name: string; level: number }>()

      return (
        <>
          <button
            type="button"
            onClick={() => {
              const stampRefs = refs.stampWatchRefsRef.current!
              stampRefs.persistingRef.current += 1
              stampRefs.persistValuesSnapshotRef.current = JSON.stringify(form.getValues())
              form.setValue('level', 99, { shouldDirty: true })
            }}
          >
            Edit before reset
          </button>
          <button
            type="button"
            onClick={() => {
              const stampRefs = refs.stampWatchRefsRef.current!
              stampRefs.persistingRef.current += 1
              stampRefs.persistValuesSnapshotRef.current = JSON.stringify({
                name: 'A',
                level: 2,
              })
              const acknowledged = { name: 'Saved', level: 5 }
              markContentFormPersistBaselineReset(form, acknowledged)
              form.reset(acknowledged)
              consumeContentFormPersistBaselineReset(form)
              form.setValue('level', 42, { shouldDirty: true })
            }}
          >
            Edit after reset
          </button>
        </>
      )
    }

    function Harness() {
      const form = useForm({ defaultValues: { name: 'A', level: 2 } })
      return (
        <FormProvider {...form}>
          <FormSubmitProducerBoundary
            mountProducerChrome
            producerSession={createEmptyFormValidationProducerSession()}
            snapshotStamp={0}
            replaceSlot={() => undefined}
            interactiveResolverFields={[]}
            stampWatchRefsRef={refs.stampWatchRefsRef}
          >
            <Controls />
          </FormSubmitProducerBoundary>
        </FormProvider>
      )
    }

    const { getByRole } = render(<Harness />)

    act(() => {
      getByRole('button', { name: 'Edit before reset' }).click()
    })
    expect(refs.persistSupersededRef.current).toBe(true)

    refs.persistSupersededRef.current = false
    refs.stampRef.current = 0

    act(() => {
      getByRole('button', { name: 'Edit after reset' }).click()
    })
    expect(refs.persistSupersededRef.current).toBe(true)
  })

  it('bumps stamp for field notifications after the persist window closes', () => {
    const refs = createStampWatchRefs()

    function Controls() {
      const form = useFormContext<{ name: string; level: number }>()

      return (
        <button
          type="button"
          onClick={() => {
            endContentFormPersistAcknowledgedResetEpoch(form)
            form.setValue('level', 3, { shouldDirty: true })
          }}
        >
          Post-persist edit
        </button>
      )
    }

    function Harness() {
      const form = useForm({ defaultValues: { name: 'A', level: 2 } })
      return (
        <FormProvider {...form}>
          <FormSubmitProducerBoundary
            mountProducerChrome
            producerSession={createEmptyFormValidationProducerSession()}
            snapshotStamp={0}
            replaceSlot={() => undefined}
            interactiveResolverFields={[]}
            stampWatchRefsRef={refs.stampWatchRefsRef}
          >
            <Controls />
          </FormSubmitProducerBoundary>
        </FormProvider>
      )
    }

    const { getByRole } = render(<Harness />)

    act(() => {
      getByRole('button', { name: 'Post-persist edit' }).click()
    })

    expect(refs.stampRef.current).toBe(1)
    expect(refs.persistSupersededRef.current).toBe(false)
  })

  it('ignores deferred whole-form watches after baseline consume during persist', () => {
    const refs = createStampWatchRefs()

    function Controls() {
      const form = useFormContext<{ name: string; media: { assetId: string } }>()

      return (
        <button
          type="button"
          onClick={() => {
            const stampRefs = refs.stampWatchRefsRef.current!
            stampRefs.persistingRef.current += 1
            stampRefs.persistValuesSnapshotRef.current = JSON.stringify({
              name: 'A',
              media: { assetId: 'client' },
            })
            const acknowledged = { name: 'A', media: { assetId: 'server' } }
            markContentFormPersistBaselineReset(form, acknowledged)
            form.reset(acknowledged)
            consumeContentFormPersistBaselineReset(form)
            form.reset(acknowledged, { keepDefaultValues: false })
          }}
        >
          Deferred whole-form reset
        </button>
      )
    }

    function Harness() {
      const form = useForm({ defaultValues: { name: 'A', media: { assetId: 'client' } } })
      return (
        <FormProvider {...form}>
          <FormSubmitProducerBoundary
            mountProducerChrome
            producerSession={createEmptyFormValidationProducerSession()}
            snapshotStamp={0}
            replaceSlot={() => undefined}
            interactiveResolverFields={[]}
            stampWatchRefsRef={refs.stampWatchRefsRef}
          >
            <Controls />
          </FormSubmitProducerBoundary>
        </FormProvider>
      )
    }

    const { getByRole } = render(<Harness />)

    act(() => {
      getByRole('button', { name: 'Deferred whole-form reset' }).click()
    })

    expect(refs.stampRef.current).toBe(0)
    expect(refs.persistSupersededRef.current).toBe(false)
  })

  it('does not false-supersede when overlapping persist attempts close sequentially', () => {
    const refs = createStampWatchRefs()

    function Controls() {
      const form = useFormContext<{ name: string; level: number }>()

      return (
        <button
          type="button"
          onClick={() => {
            const stampRefs = refs.stampWatchRefsRef.current!
            stampRefs.persistingRef.current = 2
            stampRefs.persistValuesSnapshotRef.current = JSON.stringify({
              name: 'A',
              level: 2,
            })
            const acknowledged = { name: 'Saved', level: 5 }
            markContentFormPersistBaselineReset(form, acknowledged)
            form.reset(acknowledged)
            consumeContentFormPersistBaselineReset(form)
            stampRefs.persistingRef.current -= 1
            form.reset(acknowledged, { keepDefaultValues: false })
            stampRefs.persistingRef.current -= 1
            endContentFormPersistAcknowledgedResetEpoch(form)
          }}
        >
          Overlapping persist close
        </button>
      )
    }

    function Harness() {
      const form = useForm({ defaultValues: { name: 'A', level: 2 } })
      return (
        <FormProvider {...form}>
          <FormSubmitProducerBoundary
            mountProducerChrome
            producerSession={createEmptyFormValidationProducerSession()}
            snapshotStamp={0}
            replaceSlot={() => undefined}
            interactiveResolverFields={[]}
            stampWatchRefsRef={refs.stampWatchRefsRef}
          >
            <Controls />
          </FormSubmitProducerBoundary>
        </FormProvider>
      )
    }

    const { getByRole } = render(<Harness />)

    act(() => {
      getByRole('button', { name: 'Overlapping persist close' }).click()
    })

    expect(refs.persistSupersededRef.current).toBe(false)
    expect(refs.stampRef.current).toBe(0)
  })

  it('supersedes on genuine whole-form edits when persist fails without baseline mark', () => {
    const refs = createStampWatchRefs()

    function Controls() {
      const form = useFormContext<{ name: string; level: number }>()

      return (
        <button
          type="button"
          onClick={() => {
            const stampRefs = refs.stampWatchRefsRef.current!
            stampRefs.persistingRef.current += 1
            stampRefs.persistValuesSnapshotRef.current = JSON.stringify(form.getValues())
            form.setValue('level', 77, { shouldDirty: true })
            stampRefs.persistingRef.current -= 1
            endContentFormPersistAcknowledgedResetEpoch(form)
          }}
        >
          Failed persist with mid-edit
        </button>
      )
    }

    function Harness() {
      const form = useForm({ defaultValues: { name: 'A', level: 2 } })
      return (
        <FormProvider {...form}>
          <FormSubmitProducerBoundary
            mountProducerChrome
            producerSession={createEmptyFormValidationProducerSession()}
            snapshotStamp={0}
            replaceSlot={() => undefined}
            interactiveResolverFields={[]}
            stampWatchRefsRef={refs.stampWatchRefsRef}
          >
            <Controls />
          </FormSubmitProducerBoundary>
        </FormProvider>
      )
    }

    const { getByRole } = render(<Harness />)

    act(() => {
      getByRole('button', { name: 'Failed persist with mid-edit' }).click()
    })

    expect(refs.persistSupersededRef.current).toBe(true)
  })
})
