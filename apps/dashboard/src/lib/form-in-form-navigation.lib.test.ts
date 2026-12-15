import { describe, expect, it } from 'vitest'

import {
  isInFormOnlyNavigation,
  isSearchChangeLimitedToDeclaredParams,
} from './form-in-form-navigation.lib'

describe('isSearchChangeLimitedToDeclaredParams', () => {
  it.each([
    { current: '', next: '', declared: ['tab'] as const, expected: true },
    { current: '?tab=extra', next: '?tab=main', declared: ['tab'] as const, expected: true },
    { current: '?tab=extra', next: '', declared: ['tab'] as const, expected: true },
    { current: '', next: '?tab=extra', declared: ['tab'] as const, expected: true },
    { current: '?tab=main', next: '?other=1', declared: ['tab'] as const, expected: false },
    {
      current: '?tab=extra',
      next: '?tab=extra&other=1',
      declared: ['tab'] as const,
      expected: false,
    },
    { current: '?tab=extra', next: '?tab=other', declared: [] as const, expected: false },
  ])(
    'current $current → next $next with declared $declared → $expected',
    ({ current, next, declared, expected }) => {
      expect(isSearchChangeLimitedToDeclaredParams(current, next, declared)).toBe(expected)
    },
  )
})

describe('isInFormOnlyNavigation', () => {
  const path = '/content/edit'

  it.each([
    {
      label: 'same path tab-only change',
      current: { pathname: path, search: '?tab=main' },
      next: { pathname: path, search: '?tab=extra' },
      declared: ['tab'] as const,
      expected: true,
    },
    {
      label: 'pathname change',
      current: { pathname: path, search: '?tab=main' },
      next: { pathname: '/away', search: '' },
      declared: ['tab'] as const,
      expected: false,
    },
    {
      label: 'no declared params',
      current: { pathname: path, search: '?tab=main' },
      next: { pathname: path, search: '?tab=extra' },
      declared: undefined,
      expected: false,
    },
    {
      label: 'form identity mismatch',
      current: { pathname: path, search: '?tab=main' },
      next: { pathname: path, search: '?tab=extra' },
      declared: ['tab'] as const,
      formIdentity: 'entity-a',
      nextFormIdentity: 'entity-b',
      expected: false,
    },
  ])(
    '$label → $expected',
    ({ current, next, declared, formIdentity, nextFormIdentity, expected }) => {
      expect(isInFormOnlyNavigation(current, next, declared, formIdentity, nextFormIdentity)).toBe(
        expected,
      )
    },
  )
})
