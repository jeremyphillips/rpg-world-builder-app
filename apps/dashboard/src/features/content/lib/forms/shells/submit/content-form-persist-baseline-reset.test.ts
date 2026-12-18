import { describe, expect, it } from 'vitest'
import type { UseFormReturn } from 'react-hook-form'

import {
  consumeContentFormPersistBaselineReset,
  endContentFormPersistAcknowledgedResetEpoch,
  getContentFormPersistAcknowledgedResetDocument,
  hasContentFormPersistAcknowledgedResetEpochActive,
  hasContentFormPersistBaselineResetPending,
  isPersistWindowNamedFieldUserAuthoredDivergence,
  isPersistWindowWholeFormUserAuthoredDivergence,
  markContentFormPersistBaselineReset,
} from './content-form-persist-baseline-reset.lib'

describe('content form persist baseline reset marker', () => {
  it('consumes a one-shot marker for post-persist baseline sync', () => {
    const form = {} as UseFormReturn<{ name: string }>
    markContentFormPersistBaselineReset(form)
    expect(hasContentFormPersistBaselineResetPending(form)).toBe(true)
    expect(consumeContentFormPersistBaselineReset(form)).toBe(true)
    expect(hasContentFormPersistBaselineResetPending(form)).toBe(false)
    expect(consumeContentFormPersistBaselineReset(form)).toBe(false)
  })

  it('keeps acknowledged-reset epoch until persist window ends', () => {
    const form = {
      getValues: () => ({ name: 'Saved', media: { assetId: 'b' } }),
    } as UseFormReturn<{ name: string; media: { assetId: string } }>
    const acknowledged = { name: 'Saved', media: { assetId: 'b' } }
    markContentFormPersistBaselineReset(form, acknowledged)
    consumeContentFormPersistBaselineReset(form)
    expect(hasContentFormPersistBaselineResetPending(form)).toBe(false)
    expect(hasContentFormPersistAcknowledgedResetEpochActive(form)).toBe(true)
    expect(getContentFormPersistAcknowledgedResetDocument(form)).toEqual(acknowledged)
    endContentFormPersistAcknowledgedResetEpoch(form)
    expect(hasContentFormPersistAcknowledgedResetEpochActive(form)).toBe(false)
  })

  it('classifies reset-originated named-field divergence as programmatic', () => {
    const form = {
      getValues: () => ({ name: 'A', media: { assetId: 'server' } }),
    } as UseFormReturn<{ name: string; media: { assetId: string } }>
    const snapshot = JSON.stringify({ name: 'A', media: { assetId: 'client' } })
    markContentFormPersistBaselineReset(form, {
      name: 'A',
      media: { assetId: 'server' },
    })
    consumeContentFormPersistBaselineReset(form)
    expect(isPersistWindowNamedFieldUserAuthoredDivergence(form, 'media', snapshot)).toBe(false)
  })

  it('classifies reset-originated whole-form divergence as programmatic', () => {
    const acknowledged = { name: 'A', media: { assetId: 'server' } }
    const form = {
      getValues: () => acknowledged,
    } as UseFormReturn<{ name: string; media: { assetId: string } }>
    const snapshot = JSON.stringify({ name: 'A', media: { assetId: 'client' } })
    markContentFormPersistBaselineReset(form, acknowledged)
    consumeContentFormPersistBaselineReset(form)
    expect(isPersistWindowWholeFormUserAuthoredDivergence(form, snapshot)).toBe(false)
  })

  it('closes acknowledged epoch without baseline mark when persist window ends', () => {
    const form = {
      getValues: () => ({ name: 'A' }),
    } as UseFormReturn<{ name: string }>
    expect(hasContentFormPersistAcknowledgedResetEpochActive(form)).toBe(false)
    endContentFormPersistAcknowledgedResetEpoch(form)
    expect(hasContentFormPersistAcknowledgedResetEpochActive(form)).toBe(false)
  })

  it('keeps epoch active across overlapping persist depth until explicit end', () => {
    const acknowledged = { name: 'Saved', level: 9 }
    const form = {
      getValues: () => acknowledged,
    } as UseFormReturn<{ name: string; level: number }>
    markContentFormPersistBaselineReset(form, acknowledged)
    consumeContentFormPersistBaselineReset(form)
    expect(hasContentFormPersistAcknowledgedResetEpochActive(form)).toBe(true)
    endContentFormPersistAcknowledgedResetEpoch(form)
    expect(hasContentFormPersistAcknowledgedResetEpochActive(form)).toBe(false)
  })
})
