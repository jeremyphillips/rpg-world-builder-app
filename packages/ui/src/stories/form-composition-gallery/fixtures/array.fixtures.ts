import type { FormItem } from '../../../form/field-config'
import type { GalleryAnchor } from '../../../storybook/form-composition-geometry'

import { body, headingRow, noOverflow, type GalleryFixtureSpec } from './shared'

export const MOVEMENT_LABEL = 'Movement'

const MOVEMENT_MODE_OPTIONS = ['burrow', 'climb', 'fly', 'swim'].map((value) => ({
  value,
  label: value[0]!.toUpperCase() + value.slice(1),
}))
const FEET_OPTIONS = [10, 20, 30, 40, 60].map((feet) => ({ value: feet, label: String(feet) }))

export function movementArray(options: {
  inline: boolean
  heading?: 'visible' | 'srOnly' | 'anonymous'
}): FormItem {
  const headingMode = options.heading ?? 'visible'
  return {
    kind: 'array',
    name: 'movement',
    ...(headingMode === 'anonymous'
      ? {}
      : {
          heading: {
            label: MOVEMENT_LABEL,
            ...(headingMode === 'srOnly' ? { labelVisibility: 'srOnly' as const } : {}),
          },
        }),
    headingScale: 'field',
    emptyStatePrimary: 'No modes added.',
    addAction: {
      label: 'Add movement',
      size: 'sm',
      ...(options.inline ? { layout: 'inline' } : {}),
    },
    density: 'comfortable',
    appendDefaults: () => ({ mode: '', feet: undefined }),
    item: {
      variant: 'compact',
      headerVisibility: 'hidden',
      header: { fallback: (index) => `Movement ${index + 1}` },
    },
    fields: [
      {
        kind: 'row',
        fields: [
          {
            type: 'select',
            name: 'mode',
            label: 'Mode',
            required: true,
            options: [{ value: 'walk', label: 'Walk' }, ...MOVEMENT_MODE_OPTIONS],
            width: 'md',
          },
          {
            type: 'joinedPair',
            label: 'Speed',
            width: 'auto',
            required: true,
            start: {
              kind: 'select',
              name: 'feet',
              options: FEET_OPTIONS,
              digits: 3,
              ariaLabel: 'Speed value',
            },
            end: { kind: 'label', text: 'ft.', ariaLabel: 'Speed unit' },
          },
        ],
      },
    ],
  } as FormItem
}

export const MOVEMENT_DEFAULTS = {
  movement: [
    { mode: 'walk', feet: 30 },
    { mode: 'fly', feet: 60 },
  ],
}

export const firstItemRow: GalleryAnchor = { selector: '[data-array-item-prefix]' }

export const arrayFixtures: GalleryFixtureSpec[] = [
  {
    id: 'array-stacked-add',
    density: 'comfortable',
    group: 'arrays',
    title: 'Field-scale array, stacked add (twin)',
    source: 'movementArrayField with default add layout',
    defaultValues: MOVEMENT_DEFAULTS,
    items: [movementArray({ inline: false })],
    checks: (e) => [
      {
        kind: 'gap',
        id: 'heading-to-body',
        from: headingRow(MOVEMENT_LABEL),
        to: body(MOVEMENT_LABEL),
        px: e.regionGap,
      },
      noOverflow,
    ],
  },
  {
    id: 'array-inline-add',
    density: 'comfortable',
    group: 'arrays',
    title: 'Field-scale array, inline add',
    source: 'movementArrayField (content-movement-form-fields.ts)',
    defaultValues: MOVEMENT_DEFAULTS,
    items: [movementArray({ inline: true })],
    checks: (e) => [
      {
        kind: 'gap',
        id: 'heading-to-body',
        from: headingRow(MOVEMENT_LABEL),
        to: body(MOVEMENT_LABEL),
        px: e.regionGap,
      },
      { kind: 'twin', id: 'twin-body', target: body(MOVEMENT_LABEL), twin: 'array-stacked-add' },
      noOverflow,
    ],
  },
  {
    id: 'array-anonymous',
    density: 'comfortable',
    group: 'arrays',
    title: 'Anonymous array, stacked add (twin)',
    source: 'array without heading (ArrayLabelMode anonymous)',
    defaultValues: MOVEMENT_DEFAULTS,
    items: [movementArray({ inline: false, heading: 'anonymous' })],
    checks: () => [noOverflow],
  },
  {
    id: 'array-sr-only-inline',
    density: 'comfortable',
    group: 'arrays',
    title: 'sr-only array name, inline add',
    source: 'array heading labelVisibility srOnly with inline add',
    defaultValues: MOVEMENT_DEFAULTS,
    items: [movementArray({ inline: true, heading: 'srOnly' })],
    checks: () => [
      { kind: 'twin', id: 'twin-first-row', target: firstItemRow, twin: 'array-anonymous' },
      noOverflow,
    ],
  },
]
