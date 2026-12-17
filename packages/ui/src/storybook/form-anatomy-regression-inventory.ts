/**
 * Form anatomy regression surface — discoverable map from foundation guards to failing negatives.
 * Dashboard navigation guards stay in apps/dashboard; paths are listed for inventory only.
 * `phase` groups guards by foundation slice (heading, participation, spacing, nav, inventory).
 */

export type FormAnatomyRegressionGuard = {
  phase: 1 | 2 | 3 | 4 | 5
  guardId: string
  description: string
  /** Vitest or Storybook test module that enforces the guard. */
  enforcement: string
  /**
   * Negative fixture module (gallery) or inline harness location.
   * Every UI-owned guard must resolve to evidence that deliberately fails the contract.
   */
  negativeFixture: string
}

export const FORM_COMPOSITION_GEOMETRY_TAG = 'form-composition-geometry' as const

/** CSS-zoom gallery stories record geometry but do not fail CI enforce (retained P1 deferral). */
export const FORM_COMPOSITION_GEOMETRY_DEFERRED_TAG = 'form-composition-geometry-deferred' as const

export const FORM_ANATOMY_REGRESSION_GUARDS: readonly FormAnatomyRegressionGuard[] = [
  {
    phase: 1,
    guardId: 'heading-import-boundary',
    description: 'Heading-row grid classes and heading-row ownership stay on the primitive module.',
    enforcement:
      'packages/ui/src/form/presentation/form-heading-row/form-heading-row.import-boundary.test.ts',
    negativeFixture:
      'packages/ui/src/stories/form-composition-gallery/form-composition-heading-leak-negative.tsx (visual correlate of leaked grid)',
  },
  {
    phase: 1,
    guardId: 'heading-row-anatomy',
    description:
      'FormHeadingRow owns name, hint, and actions; twin/containment in gallery fixtures.',
    enforcement:
      'packages/ui/src/form/presentation/form-heading-row/form-heading-row.guards.test.tsx',
    negativeFixture:
      'packages/ui/src/stories/form-composition-gallery/form-composition-heading-leak-negative.tsx',
  },
  {
    phase: 2,
    guardId: 'region-participation-runtime',
    description: 'Participation kinds, data attributes, and dev assertions for invalid shapes.',
    enforcement:
      'packages/ui/src/components/field/anatomy/__tests__/field-region-participation.lib.test.ts',
    negativeFixture:
      'packages/ui/src/stories/form-composition-gallery/form-composition-participation-fake-control-negative.tsx',
  },
  {
    phase: 2,
    guardId: 'canonical-field-composition',
    description: 'Rejected architecture patterns (fake control, slot bypass, leaf presence forks).',
    enforcement:
      'packages/ui/src/form/composition-boundaries/assert-canonical-field-composition.test.ts',
    negativeFixture:
      'packages/ui/src/form/composition-boundaries/rejected-architecture.fixtures.ts',
  },
  {
    phase: 3,
    guardId: 'spacing-region-gap-and-label-bands',
    description: 'Region gap on hosts; copy/default placement free of vertical geometry.',
    enforcement:
      'packages/ui/src/components/field/anatomy/__tests__/form-composition-spacing.guards.test.ts',
    negativeFixture:
      'packages/ui/src/components/field/anatomy/form-composition-label-band.lib.ts (NEGATIVE_COPY_LABEL_BAND_PROBE rejects imposed copy min-height)',
  },
  {
    phase: 3,
    guardId: 'messages-derived-meta-gap',
    description: 'CR meta belongs in the message region with region-gap spacing.',
    enforcement:
      'packages/ui/src/form/presentation/form-heading-row/form-heading-row.guards.test.tsx',
    negativeFixture:
      'packages/ui/src/stories/form-composition-gallery/form-composition-peer-display-negative.tsx',
  },
  {
    phase: 4,
    guardId: 'in-form-tab-navigation',
    description: 'Declared ?tab= changes use push history; other param changes stay blocked.',
    enforcement:
      'apps/dashboard/src/features/content/lib/forms/shells/layout/content-schema-form-shell-navigation.test.tsx',
    negativeFixture:
      'apps/dashboard/src/features/content/lib/forms/shells/layout/content-schema-form-shell-navigation.test.tsx (non-tab param change cases)',
  },
  {
    phase: 4,
    guardId: 'unsaved-changes-guard',
    description: 'Unsaved work blocks navigation except approved in-form tab exemption (D5).',
    enforcement: 'apps/dashboard/src/lib/form-unsaved-changes-guard.test.tsx',
    negativeFixture:
      'apps/dashboard/src/lib/form-unsaved-changes-guard.test.tsx (blocked navigation cases)',
  },
  {
    phase: 5,
    guardId: 'cross-phase-composition',
    description: 'Heading grid leak must not combine with copy-only / fake-control regions.',
    enforcement: 'packages/ui/src/storybook/form-anatomy-regression-inventory.test.tsx',
    negativeFixture:
      'packages/ui/src/stories/form-composition-gallery/form-composition-cross-phase-negative.tsx',
  },
  {
    phase: 5,
    guardId: 'geometry-vacuous-pass',
    description: 'Tagged gallery stories must publish fixtures and checks (no empty passes).',
    enforcement:
      'packages/ui/.storybook/test-runner.ts (FORM_COMPOSITION_GEOMETRY_ENFORCE=1) + form-composition-geometry.vacuous.guards.test.ts',
    negativeFixture: 'packages/ui/src/storybook/form-composition-geometry.vacuous.guards.test.ts',
  },
] as const
