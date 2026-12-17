import { afterEach, describe, expect, it } from 'vitest'

import {
  formDirtyQaScenarioEnabled,
  normalizeFormDirtyQaScenarioId,
  resolveFormDirtyQaIdFilter,
} from './form-dirty-qa-harness-filter.lib'

describe('form-dirty-qa-harness-filter', () => {
  afterEach(() => {
    delete process.env.FORM_DIRTY_QA_IDS
    delete process.env.FORM_DIRTY_QA_GROUPS
  })

  it('normalizes coordination row ids to base tokens', () => {
    expect(normalizeFormDirtyQaScenarioId('X8 (Sacred Flame)')).toBe('X8')
    expect(normalizeFormDirtyQaScenarioId('X10 client validation (Swarm)')).toBe('X10')
  })

  it('filters scenarios by FORM_DIRTY_QA_IDS', () => {
    process.env.FORM_DIRTY_QA_IDS = 'M1,X8'
    expect(resolveFormDirtyQaIdFilter()).toEqual(new Set(['M1', 'X8']))
    expect(formDirtyQaScenarioEnabled('M1', 'monster-dirty')).toBe(true)
    expect(formDirtyQaScenarioEnabled('M2', 'monster-dirty')).toBe(false)
    expect(formDirtyQaScenarioEnabled('X8 (Swarm)', 'coordination')).toBe(true)
  })
})
