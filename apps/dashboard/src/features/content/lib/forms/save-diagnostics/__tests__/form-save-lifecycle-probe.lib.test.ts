/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, afterEach } from 'vitest'

import { useForm } from 'react-hook-form'
import { renderHook } from '@testing-library/react'

import {
  getFormSaveLifecycleProbeCollectorForTests,
  probeFormSaveLifecycleBegin,
  probeFormSaveLifecycleCreatePersistSuccess,
  probeFormSaveLifecycleOutcome,
  probeFormSaveLifecycleStage,
  registerFormSaveLifecycleDirtyComposition,
  resetFormSaveLifecycleProbeForTests,
} from '../form-save-lifecycle-probe.lib'

describe('form-save-lifecycle-probe', () => {
  afterEach(() => {
    resetFormSaveLifecycleProbeForTests()
  })

  it('records a validation-rejection attempt under vitest', () => {
    probeFormSaveLifecycleBegin({
      submittedDocument: { name: '' },
      validationIntent: 'publish',
    })
    probeFormSaveLifecycleStage('evaluated-wire-input', { blocked: true })
    probeFormSaveLifecycleOutcome('validation-rejection')

    const records = getFormSaveLifecycleProbeCollectorForTests()?.getRecords() ?? []
    expect(records).toHaveLength(1)
    expect(records[0]?.outcomeChannel).toBe('validation-rejection')
    expect(records[0]?.stages['submitted-document']).toEqual({ name: '' })
  })

  it('records create persist success with reconstructed defaults before navigation', () => {
    const { result } = renderHook(() =>
      useForm<{ name: string }>({ defaultValues: { name: 'draft' } }),
    )

    probeFormSaveLifecycleBegin({ validationIntent: 'draft' })
    registerFormSaveLifecycleDirtyComposition(result.current as never, () => ({
      bodyDirty: false,
      saveWithoutDirty: true,
    }))
    probeFormSaveLifecycleCreatePersistSuccess({
      serverEntity: { id: 'new-1', name: 'Created' },
      reconstructedDefaults: { name: 'Created' },
      form: result.current as never,
      navigatesAway: true,
    })

    const records = getFormSaveLifecycleProbeCollectorForTests()?.getRecords() ?? []
    expect(records).toHaveLength(1)
    expect(records[0]?.outcomeChannel).toBe('baseline-established')
    expect(records[0]?.stages['server-response-entity']).toEqual({ id: 'new-1', name: 'Created' })
    expect(records[0]?.dirtyComposition?.saveWithoutDirty).toBe(true)
  })

  it('documents create navigation without baseline reset when form is absent', () => {
    probeFormSaveLifecycleBegin({ validationIntent: 'publish' })
    probeFormSaveLifecycleCreatePersistSuccess({
      serverEntity: { id: 'new-2' },
      navigatesAway: true,
    })

    const records = getFormSaveLifecycleProbeCollectorForTests()?.getRecords() ?? []
    expect(records[0]?.stages['session-baseline']).toEqual({
      note: 'create-navigates-without-baseline-reset',
    })
  })
})
