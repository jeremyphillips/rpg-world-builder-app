/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest'
import { useForm } from 'react-hook-form'
import { renderHook } from '@testing-library/react'

import { registerFormSessionBaseline } from '@rpg/ui/form'

import { createFormSaveLifecycleCollector } from '../form-save-lifecycle-collector.lib'

describe('createFormSaveLifecycleCollector', () => {
  it('records commit stages and settles live values', async () => {
    const collector = createFormSaveLifecycleCollector({ ringCapacity: 4 })
    const { result } = renderHook(() =>
      useForm<{ name: string }>({ defaultValues: { name: 'baseline' } }),
    )
    const form = result.current
    registerFormSessionBaseline(form, { name: 'baseline' })

    collector.beginAttempt({ validationIntent: 'publish' })
    collector.recordStage('submitted-document', { name: 'edited' })
    collector.recordStage('evaluated-wire-input', { payload: { name: 'edited' } })
    collector.setOutcome('baseline-established')
    form.reset({ name: 'saved' })
    collector.capturePostPersistSettle({ form: form as never })

    const [record] = collector.getRecords()
    expect(record?.outcomeChannel).toBe('baseline-established')
    expect(record?.stages['submitted-document']).toEqual({ name: 'edited' })
    expect(record?.stages['session-baseline']).toEqual({ name: 'saved' })
    expect(record?.stages['settled-live-values']).toEqual({ name: 'saved' })
  })

  it('merges multiple dirty composition getters for the same form', () => {
    const collector = createFormSaveLifecycleCollector({ ringCapacity: 4 })
    const { result } = renderHook(() =>
      useForm<{ name: string }>({ defaultValues: { name: 'baseline' } }),
    )
    const form = result.current
    registerFormSessionBaseline(form, { name: 'baseline' })

    collector.registerDirtyCompositionGetter(form as never, () => ({
      bodyDirty: true,
      saveWithoutDirty: true,
    }))
    collector.registerDirtyCompositionGetter(form as never, () => ({
      overlayBaselineDrift: true,
    }))

    collector.beginAttempt()
    collector.setOutcome('baseline-established')
    collector.capturePostPersistSettle({ form: form as never })

    const [record] = collector.getRecords()
    expect(record?.dirtyComposition).toEqual({
      bodyDirty: true,
      saveWithoutDirty: true,
      overlayBaselineDrift: true,
    })
  })
})
