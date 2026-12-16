import { firstItemRow, movementArray, MOVEMENT_DEFAULTS, MOVEMENT_LABEL } from './array.fixtures'
import {
  ALTERNATIVE_HINT,
  ALTERNATIVE_LABEL,
  alternativeMovementRow,
  fieldScaleHeadingChecks,
} from './heading.fixtures'
import {
  control,
  headingRow,
  inParentGroup,
  noOverflow,
  text,
  type GalleryFixtureSpec,
} from './shared'

const CR_LABEL = 'Challenge rating'
const CR_META = 'XP 450; PB +2'
const CR_OPTIONS = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
]
const TRANSITION_ERROR = 'Enter a challenge rating.'

export const transitionFixtures: GalleryFixtureSpec[] = [
  {
    id: 'transition-disclosure-closed',
    group: 'transitions',
    title: 'Disclosure closed (add affordance)',
    source: 'movementAlternativeGroupField closed',
    defaultValues: {},
    items: inParentGroup('Movement', {
      kind: 'group',
      name: 'movementAlternative',
      heading: { label: ALTERNATIVE_LABEL, hint: ALTERNATIVE_HINT },
      headingScale: 'field',
      optionalDisclosure: {
        intent: 'add',
        addLabel: 'Add alternative movement',
        removeLabel: 'Remove alternative movement',
        expandWhenPopulated: true,
        seedWhen: () => ({ modes: ['climb', 'swim'], feet: 30 }),
      },
      fields: [alternativeMovementRow()],
    }),
    checks: () => [
      { kind: 'absent', id: 'body-absent-when-closed', selector: '[data-field-row]' },
      noOverflow,
    ],
  },
  {
    id: 'transition-disclosure-open',
    group: 'transitions',
    title: 'Disclosure open (Remove + body)',
    source: 'movementAlternativeGroupField open',
    defaultValues: { movementAlternative: { modes: ['climb', 'swim'], feet: 30 } },
    items: inParentGroup('Movement', {
      kind: 'group',
      name: 'movementAlternative',
      heading: { label: ALTERNATIVE_LABEL, hint: ALTERNATIVE_HINT },
      headingScale: 'field',
      optionalDisclosure: {
        intent: 'add',
        addLabel: 'Add alternative movement',
        removeLabel: 'Remove alternative movement',
        expandWhenPopulated: true,
        seedWhen: () => ({ modes: [], feet: undefined }),
      },
      fields: [alternativeMovementRow()],
    }),
    checks: (e) => fieldScaleHeadingChecks(e),
  },
  {
    id: 'transition-error-present',
    group: 'transitions',
    title: 'Validation error present under control',
    source: 'required select with forced invalid presentation',
    defaultValues: { challengeRating: '' },
    items: [
      {
        type: 'select',
        name: 'challengeRating',
        label: CR_LABEL,
        options: CR_OPTIONS,
        required: true,
        // Gallery cannot drive RHF errors without submit; pair with derived empty + display stand-in.
        hint: { text: TRANSITION_ERROR, position: 'below-control' },
      },
    ],
    checks: (e) => [
      {
        kind: 'gap',
        id: 'control-to-error-standin',
        from: control(CR_LABEL),
        to: text(TRANSITION_ERROR),
        px: e.regionGap,
      },
      noOverflow,
    ],
  },
  {
    id: 'transition-error-clear',
    group: 'transitions',
    title: 'Validation error cleared (valid value)',
    source: 'required select with value, no message',
    defaultValues: { challengeRating: '2' },
    items: [
      {
        type: 'select',
        name: 'challengeRating',
        label: CR_LABEL,
        options: CR_OPTIONS,
        required: true,
      },
    ],
    checks: () => [
      { kind: 'absent', id: 'error-absent', selector: '[data-field-message-region]' },
      noOverflow,
    ],
  },
  {
    id: 'transition-derived-meta-present',
    group: 'transitions',
    title: 'Derived meta present',
    source: 'derivedMeta rows on challengeRating',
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
    id: 'transition-derived-meta-absent',
    group: 'transitions',
    title: 'Derived meta absent (empty metaWhen, no reserveSpace)',
    source: 'derivedMeta returns undefined',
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
          metaWhen: () => undefined,
        },
      },
    ],
    checks: () => [
      { kind: 'absent', id: 'meta-absent', selector: '[data-field-message-region]' },
      noOverflow,
    ],
  },
  {
    id: 'transition-issue-link',
    group: 'transitions',
    title: 'Array with inline add (issue-link chrome path)',
    source: 'movementArrayField inline add — three-column legend when issues present',
    density: 'comfortable',
    defaultValues: MOVEMENT_DEFAULTS,
    items: [movementArray({ inline: true })],
    checks: (e) => [
      {
        kind: 'gap',
        id: 'heading-to-items',
        from: headingRow(MOVEMENT_LABEL),
        to: firstItemRow,
        px: e.regionGap,
      },
      noOverflow,
    ],
  },
]
