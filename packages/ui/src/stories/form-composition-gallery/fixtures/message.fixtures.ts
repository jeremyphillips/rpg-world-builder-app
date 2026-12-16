import type { GalleryAnchor } from '../../../storybook/form-composition-geometry'

import { control, noOverflow, text, type GalleryFixtureSpec } from './shared'

const CR_LABEL = 'Challenge rating'
const CR_META = 'XP 450; PB +2'
const CR_OPTIONS = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
]
/** One caption line — the declared reservation height. */
const META_LINE_PX = 18
const reservation: GalleryAnchor = { selector: '[data-field-message-region]' }
const RANGE_HINT = 'Disadvantage beyond normal range.'

export const messageFixtures: GalleryFixtureSpec[] = [
  {
    id: 'messages-cr-derived-meta',
    group: 'messages',
    title: 'CR XP/PB as derived meta (target shape)',
    source: 'derivedMeta on the challengeRating select',
    defaultValues: { challengeRating: '2' },
    items: [
      {
        type: 'select',
        name: 'challengeRating',
        label: CR_LABEL,
        options: CR_OPTIONS,
        required: true,
        derivedMeta: {
          dependsOn: ['challengeRating'],
          metaWhen: () => ({ rows: [{ value: CR_META }] }),
        },
      },
    ],
    checks: (e) => [
      {
        kind: 'gap',
        id: 'control-to-meta',
        from: control(CR_LABEL),
        to: text(CR_META),
        px: e.regionGap,
      },
      noOverflow,
    ],
  },
  {
    id: 'messages-row-missing-region',
    group: 'messages',
    title: 'Anatomy row: one participant has a below-control hint',
    source: 'distance row (normal / long range)',
    defaultValues: { range: { normal: '120', long: '240' } },
    items: [
      {
        kind: 'row',
        fields: [
          {
            type: 'select',
            name: 'range.normal',
            label: 'Normal range',
            width: 'sm',
            options: ['60', '120'].map((feet) => ({ value: feet, label: feet })),
          },
          {
            type: 'select',
            name: 'range.long',
            label: 'Long range',
            width: 'sm',
            hint: { text: RANGE_HINT, position: 'below-control' },
            options: ['240', '320'].map((feet) => ({ value: feet, label: feet })),
          },
        ],
      },
    ],
    checks: (e) => [
      {
        kind: 'sameLine',
        id: 'controls-aligned',
        a: control('Normal range'),
        b: control('Long range'),
      },
      {
        kind: 'gap',
        id: 'control-to-hint',
        from: control('Long range'),
        to: text(RANGE_HINT),
        px: e.regionGap,
      },
      noOverflow,
    ],
  },
  {
    id: 'messages-reserve-space-sentence',
    group: 'messages',
    title: 'Stability reservation on an inline sentence (production shape, meta empty)',
    source: 'hitPointsDicePreviewMeta on inlineSentence (monster-hit-points-form-fields.ts)',
    defaultValues: { hitDiceCount: 1, hitDiceFaces: '8' },
    items: [
      {
        type: 'inlineSentence',
        name: 'hitDiceFaces',
        label: 'Hit dice',
        labelVisibility: 'srOnly',
        derivedMeta: { reserveSpace: true, dependsOn: ['hitDiceFaces'], metaWhen: () => undefined },
        segments: [
          { kind: 'number', name: 'hitDiceCount', min: 1, digits: 2, ariaLabel: 'Hit dice count' },
          { kind: 'text', value: 'd', tone: 'mono' },
          {
            kind: 'select',
            name: 'hitDiceFaces',
            options: [{ value: '8', label: '8' }],
            digits: 2,
            width: 'xs',
            ariaLabel: 'Die faces',
          },
        ],
      },
    ],
    checks: (e) => [
      {
        kind: 'gap',
        id: 'control-to-reservation',
        from: { selector: 'input' },
        to: reservation,
        px: e.regionGap,
      },
      { kind: 'minHeight', id: 'reservation-one-line', target: reservation, px: META_LINE_PX },
      noOverflow,
    ],
  },
  {
    id: 'messages-reserve-space-column',
    group: 'messages',
    title: 'Stability reservation on a column field (meta empty)',
    source: 'derivedMeta.reserveSpace on a FieldLayout select',
    defaultValues: { hitDice: '' },
    items: [
      {
        type: 'select',
        name: 'hitDice',
        label: 'Hit dice',
        options: [{ value: '8', label: 'd8' }],
        derivedMeta: { reserveSpace: true, dependsOn: ['hitDice'], metaWhen: () => undefined },
      },
    ],
    checks: (e) => [
      {
        kind: 'gap',
        id: 'control-to-reservation',
        from: control('Hit dice'),
        to: reservation,
        px: e.regionGap,
      },
      { kind: 'minHeight', id: 'reservation-one-line', target: reservation, px: META_LINE_PX },
      noOverflow,
    ],
  },
]
