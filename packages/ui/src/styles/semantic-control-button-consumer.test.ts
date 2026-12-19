import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  findBannedButtonConsumerClasses,
  resolveButtonWidthClasses,
} from './semantic-control-button-consumer.lib'
import { findButtonConsumerClassViolationsUnderRepo } from './semantic-control-button-consumer-scan.lib'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../../..')

describe('semantic-control button consumer enforcement', () => {
  it('allows external layout utilities', () => {
    expect(findBannedButtonConsumerClasses('mt-2 shrink-0 self-start sm:order-2')).toEqual([])
  })

  it('rejects geometry and ink overrides', () => {
    expect(findBannedButtonConsumerClasses('h-auto px-0 text-primary gap-1')).toEqual([
      'gap-1',
      'h-auto',
      'px-0',
      'text-primary',
    ])
  })

  it('allows split-button composition classes', () => {
    expect(findBannedButtonConsumerClasses('ui-split-button__primary')).toEqual([])
  })

  it('maps typed width allocation to layout utilities', () => {
    expect(resolveButtonWidthClasses('fit')).toBe('w-fit shrink-0')
    expect(resolveButtonWidthClasses('full')).toBe('w-full')
  })

  it('forbids banned consumer className on production Button surfaces', () => {
    const violations = findButtonConsumerClassViolationsUnderRepo(repoRoot)
    const failures = violations.map(
      (hit) => `${hit.file}: "${hit.classString}" → ${hit.banned.join(', ')}`,
    )
    expect(failures).toEqual([])
  })
})
