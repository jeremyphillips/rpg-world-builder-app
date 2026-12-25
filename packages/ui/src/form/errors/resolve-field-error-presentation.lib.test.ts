import { describe, expect, it } from 'vitest'

import type { FormItem } from '../field-config'
import {
  collectInactiveFieldPaths,
  isFieldPathEligibleForPresentation,
  isInactivePathPrefix,
  isPresentationSessionExpanded,
  shouldShowFieldErrorPresentation,
} from './resolve-field-error-presentation.lib'
import { prepareFormIssues } from './resolve-invalid-submit-navigation'
import {
  resolvePresentedFieldError,
  resolvePresentedFieldValidation,
} from '../context/array-item-presentation.context'
import { PRESENTED_FIELD_ERROR_FALLBACK } from './field-presentation-error.lib'

describe('resolve-field-error-presentation.lib', () => {
  it('matches inactive prefixes on segment boundaries only', () => {
    expect(isInactivePathPrefix('features.1', 'features.1.name')).toBe(true)
    expect(isInactivePathPrefix('features.1', 'features.10.name')).toBe(false)
  })

  it('collects dependent and visibility-gated paths as inactive', () => {
    const fields: FormItem[] = [
      {
        kind: 'dependent',
        controller: { type: 'switch', name: 'enabled', label: 'Enabled' },
        dependents: {
          fields: [
            {
              type: 'text',
              name: 'detail',
              label: 'Detail',
              required: true,
            },
          ],
        },
      },
    ]

    const inactiveWhenOff = collectInactiveFieldPaths(fields, { enabled: false })
    expect(isFieldPathEligibleForPresentation('detail', inactiveWhenOff)).toBe(false)
    expect(isFieldPathEligibleForPresentation('enabled', inactiveWhenOff)).toBe(true)

    const inactiveWhenOn = collectInactiveFieldPaths(fields, { enabled: true })
    expect(isFieldPathEligibleForPresentation('detail', inactiveWhenOn)).toBe(true)
  })

  it('expands presentation after submit or publish attempts', () => {
    expect(
      isPresentationSessionExpanded({
        validationPresentation: 'progressive',
        hasAttemptedSubmit: false,
        hasAttemptedPublish: false,
        publishPresentationEnabled: false,
      }),
    ).toBe(false)
    expect(
      isPresentationSessionExpanded({
        validationPresentation: 'progressive',
        hasAttemptedSubmit: true,
        hasAttemptedPublish: false,
        publishPresentationEnabled: false,
      }),
    ).toBe(true)
  })

  it('resolvePresentedFieldError presents routed RHF issues after reveal', () => {
    const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]
    const issues = prepareFormIssues(
      { name: { message: 'Name is required', type: 'too_small' } },
      fields,
      { name: '' },
    )
    const presentation = {
      issues,
      hasAttemptedSubmit: false,
      hasAttemptedPublish: false,
      publishPresentationEnabled: false,
      validationPresentation: 'progressive' as const,
      inactivePaths: new Set<string>(),
      revealedPaths: new Set(['name']),
    }

    const revealed = resolvePresentedFieldError(undefined, 'name', presentation)
    expect(revealed.invalid).toBe(true)
    expect(revealed.error).toBe('Name is required')
  })

  it('resolvePresentedFieldError falls back to the RHF message when issues are not projected yet', () => {
    const presentation = {
      issues: [],
      hasAttemptedSubmit: false,
      hasAttemptedPublish: false,
      publishPresentationEnabled: false,
      validationPresentation: 'progressive' as const,
      inactivePaths: new Set<string>(),
      revealedPaths: new Set(['name']),
    }

    const revealed = resolvePresentedFieldError('Name is required', 'name', presentation)
    expect(revealed.invalid).toBe(true)
    expect(revealed.error).toBe('Name is required')
  })

  it('resolvePresentedFieldError hides chrome and copy until path is revealed', () => {
    const presentation = {
      issues: [
        {
          path: 'name',
          message: 'Name is required.',
          severity: 'field' as const,
          claim: { kind: 'field' as const, target: 'name' },
        },
      ],
      hasAttemptedSubmit: false,
      hasAttemptedPublish: false,
      publishPresentationEnabled: false,
      validationPresentation: 'progressive' as const,
      inactivePaths: new Set<string>(),
      revealedPaths: new Set<string>(),
    }
    const collapsed = resolvePresentedFieldError('ignored', 'name', presentation)
    expect(collapsed.error).toBeUndefined()
    expect(collapsed.hasError).toBe(true)
    expect(collapsed.invalid).toBeUndefined()

    const revealed = resolvePresentedFieldError('ignored', 'name', {
      ...presentation,
      revealedPaths: new Set(['name']),
    })
    expect(revealed.error).toBe('Name is required.')
    expect(revealed.invalid).toBe(true)
  })

  it('resolvePresentedFieldError uses fallback when decoded copy is empty', () => {
    const presentation = {
      issues: [
        {
          path: 'name',
          message: '',
          severity: 'field' as const,
          claim: { kind: 'field' as const, target: 'name' },
        },
      ],
      hasAttemptedSubmit: false,
      hasAttemptedPublish: false,
      publishPresentationEnabled: false,
      validationPresentation: 'progressive' as const,
      inactivePaths: new Set<string>(),
      revealedPaths: new Set(['name']),
    }

    const revealed = resolvePresentedFieldError(undefined, 'name', presentation)
    expect(revealed.invalid).toBe(true)
    expect(revealed.error).toBe(PRESENTED_FIELD_ERROR_FALLBACK)
  })

  it('resolvePresentedFieldError paints invalid chrome for path-matched publish issues after attempt', () => {
    const presentation = {
      issues: [
        {
          path: 'lair.experience.value',
          message: 'In-lair XP must exceed the normal XP of 33,000.',
          severity: 'field' as const,
        },
      ],
      hasAttemptedSubmit: false,
      hasAttemptedPublish: true,
      publishPresentationEnabled: true,
      validationPresentation: 'progressive' as const,
      inactivePaths: new Set<string>(),
      revealedPaths: new Set<string>(),
    }

    const revealed = resolvePresentedFieldError(
      { type: 'server', message: 'In-lair XP must exceed the normal XP of 33,000.' },
      'lair.experience.value',
      presentation,
    )
    expect(revealed.invalid).toBe(true)
    expect(revealed.error).toMatch(/In-lair XP must exceed/)
  })

  it('resolvePresentedFieldValidation suppresses inline copy but keeps invalid chrome', () => {
    const presentation = {
      issues: [
        {
          path: 'name',
          message: 'Name is required.',
          severity: 'field' as const,
          claim: { kind: 'field' as const, target: 'name' },
        },
      ],
      hasAttemptedSubmit: false,
      hasAttemptedPublish: false,
      publishPresentationEnabled: false,
      validationPresentation: 'progressive' as const,
      inactivePaths: new Set<string>(),
      revealedPaths: new Set(['name']),
    }
    const rowOwned = resolvePresentedFieldValidation(
      'ignored',
      'name',
      presentation,
      true,
      'row-summary',
    )
    expect(rowOwned.error).toBeUndefined()
    expect(rowOwned.invalid).toBe(true)
    expect(rowOwned.describedBy).toBe('row-summary')
  })

  it('keeps nested custom lair XP eligible when mode is custom', () => {
    const fields: FormItem[] = [
      {
        type: 'switch',
        name: 'lair.enabled',
        label: 'Lair',
      },
      {
        kind: 'group',
        name: 'lair.experience',
        visibility: {
          dependsOn: ['lair.enabled'],
          visibleWhen: (values) => values['lair.enabled'] === true,
        },
        fields: [
          { type: 'select', name: 'lair.experience.mode', label: 'Mode' },
          {
            type: 'number',
            name: 'lair.experience.value',
            label: 'XP',
            visibility: {
              dependsOn: ['lair.experience.mode'],
              visibleWhen: (values) => values['lair.experience.mode'] === 'custom',
            },
          },
        ],
      },
    ]
    const values = {
      lair: {
        enabled: true,
        experience: { mode: 'custom', value: 1 },
      },
    }
    const inactive = collectInactiveFieldPaths(fields, values)
    const lairInactive = [...inactive].filter((path) => path.includes('lair'))
    expect(lairInactive, 'lair inactive paths').toEqual([])
    expect(isFieldPathEligibleForPresentation('lair.experience.value', inactive)).toBe(true)
  })

  it('treats interactivity-disabled fields as inactive for presentation', () => {
    const fields: FormItem[] = [
      {
        type: 'segmentedControl',
        name: 'mode',
        label: 'Mode',
        options: [{ value: 'a', label: 'A' }],
        interactivity: {
          dependsOn: ['enabled'],
          disabledWhen: (values) => values.enabled !== true,
        },
      },
    ]

    const inactive = collectInactiveFieldPaths(fields, { enabled: false })
    expect(isFieldPathEligibleForPresentation('mode', inactive)).toBe(false)
    const active = collectInactiveFieldPaths(fields, { enabled: true })
    expect(isFieldPathEligibleForPresentation('mode', active)).toBe(true)
  })

  it('gates field errors on session reveal until session expands', () => {
    const session = {
      validationPresentation: 'progressive' as const,
      hasAttemptedSubmit: false,
      hasAttemptedPublish: false,
      publishPresentationEnabled: false,
    }
    const inactive = new Set<string>()
    const unrevealed = new Set<string>()
    const revealed = new Set(['name'])
    expect(shouldShowFieldErrorPresentation('name', session, inactive, unrevealed)).toBe(false)
    expect(shouldShowFieldErrorPresentation('name', session, inactive, revealed)).toBe(true)
  })
})
