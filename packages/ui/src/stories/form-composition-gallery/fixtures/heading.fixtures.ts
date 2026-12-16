import type { FormItem } from '../../../form/field-config'
import type { FormCompositionExpectedPx } from '../../../storybook/form-composition-geometry.expected'
import type { GalleryCheck } from '../../../storybook/form-composition-geometry'

import {
  body,
  groupFieldset,
  headingRow,
  inParentGroup,
  labelCluster,
  noOverflow,
  text,
  type GalleryFixtureSpec,
} from './shared'

const REPLACEMENT_LABEL = 'Action replacement'
const REPLACEMENT_HINT = 'Replace attacks with one of the selected actions.'
const ATTACKS_REPLACED_LABEL = 'Attacks replaced'
const ANY_ATTACK_LABEL = 'Allow repeated replacements'
const ANY_ATTACK_HINT =
  "Each eligible attack can be replaced separately with one use of the selected action, up to the available attack slots. The action's usage limits still apply."

function replacementBody(): FormItem[] {
  return [
    {
      type: 'number',
      name: 'replacement.count',
      label: ATTACKS_REPLACED_LABEL,
      hint: { text: 'Number of attacks used up by this replacement.' },
      labelPosition: 'settings',
      min: 1,
      max: 3,
      step: 1,
      control: 'stepper',
    },
    {
      type: 'switch',
      name: 'replacement.attackWord',
      label: ANY_ATTACK_LABEL,
      hint: { text: ANY_ATTACK_HINT },
    },
  ]
}

function structuralHeadingChecks(e: FormCompositionExpectedPx, twin?: string): GalleryCheck[] {
  return [
    {
      kind: 'disjoint',
      id: 'name-hint-disjoint',
      a: text(REPLACEMENT_LABEL),
      b: text(REPLACEMENT_HINT),
    },
    {
      kind: 'gap',
      id: 'name-to-description',
      from: text(REPLACEMENT_LABEL),
      to: text(REPLACEMENT_HINT),
      px: e.structuralNameToDescription,
    },
    {
      kind: 'gap',
      id: 'heading-to-body',
      from: text(REPLACEMENT_HINT),
      to: body(REPLACEMENT_LABEL),
      px: e.structuralHeadingToBody,
    },
    {
      kind: 'maxLines',
      id: 'settings-label-one-line',
      target: text(ATTACKS_REPLACED_LABEL),
      lines: 1,
    },
    { kind: 'maxLines', id: 'switch-label-one-line', target: text(ANY_ATTACK_LABEL), lines: 1 },
    {
      kind: 'spansWidth',
      id: 'body-spans-group',
      target: body(REPLACEMENT_LABEL),
      container: groupFieldset,
    },
    {
      kind: 'absent',
      id: 'legend-action-not-direct-fieldset-child',
      selector: 'fieldset fieldset > [data-field-legend-action]',
    },
    ...(twin
      ? ([
          { kind: 'twin', id: 'twin-body', target: body(REPLACEMENT_LABEL), twin },
          { kind: 'twin', id: 'twin-hint', target: text(REPLACEMENT_HINT), twin },
        ] satisfies GalleryCheck[])
      : []),
    noOverflow,
  ]
}

export const ALTERNATIVE_LABEL = 'Alternative movement'
export const ALTERNATIVE_HINT =
  "The creature has one of these movement modes (GM's choice), in addition to its regular speeds."
const MOVEMENT_MODE_OPTIONS = ['burrow', 'climb', 'fly', 'swim'].map((value) => ({
  value,
  label: value[0]!.toUpperCase() + value.slice(1),
}))
const FEET_OPTIONS = [10, 20, 30, 40, 60].map((feet) => ({ value: feet, label: String(feet) }))

export function alternativeMovementRow(): FormItem {
  return {
    kind: 'row',
    fields: [
      {
        type: 'chips',
        name: 'movementAlternative.modes',
        label: 'Available modes',
        required: true,
        min: 2,
        max: 4,
        width: 'auto',
        options: MOVEMENT_MODE_OPTIONS,
      },
      {
        type: 'joinedPair',
        label: 'Speed',
        width: 'auto',
        required: true,
        start: {
          kind: 'select',
          name: 'movementAlternative.feet',
          options: FEET_OPTIONS,
          digits: 3,
          ariaLabel: 'Speed value',
        },
        end: { kind: 'label', text: 'ft.', ariaLabel: 'Speed unit' },
      },
    ],
  }
}

export function fieldScaleHeadingChecks(
  e: FormCompositionExpectedPx,
  twin?: string,
): GalleryCheck[] {
  return [
    {
      kind: 'minHeight',
      id: 'fieldset-name-cluster-band',
      target: labelCluster(ALTERNATIVE_LABEL),
      px: e.labelBand,
    },
    {
      kind: 'disjoint',
      id: 'name-hint-disjoint',
      a: text(ALTERNATIVE_LABEL),
      b: text(ALTERNATIVE_HINT),
    },
    {
      kind: 'gap',
      id: 'name-to-hint',
      from: labelCluster(ALTERNATIVE_LABEL),
      to: text(ALTERNATIVE_HINT),
      px: e.fieldNameToHint,
    },
    {
      kind: 'gap',
      id: 'heading-to-body',
      from: headingRow(ALTERNATIVE_LABEL),
      to: body(ALTERNATIVE_LABEL),
      px: e.regionGap,
    },
    {
      kind: 'spansWidth',
      id: 'body-spans-group',
      target: body(ALTERNATIVE_LABEL),
      container: groupFieldset,
    },
    {
      kind: 'absent',
      id: 'legend-action-not-direct-fieldset-child',
      selector: 'fieldset fieldset > [data-field-legend-action]',
    },
    ...(twin
      ? ([
          { kind: 'twin', id: 'twin-body', target: body(ALTERNATIVE_LABEL), twin },
          { kind: 'twin', id: 'twin-hint', target: text(ALTERNATIVE_HINT), twin },
        ] satisfies GalleryCheck[])
      : []),
    noOverflow,
  ]
}

const COLLAPSIBLE_LABEL = 'Lair'
const COLLAPSIBLE_HINT = 'Regional effects and lair actions available in the lair.'

export const headingFixtures: GalleryFixtureSpec[] = [
  {
    id: 'heading-structural-twin',
    group: 'headings',
    title: 'Structural heading, hint, no action (twin)',
    source: 'monsterMultiattackReplacementGroup without optionalDisclosure',
    defaultValues: { replacement: { count: 1, attackWord: false } },
    items: inParentGroup('Multiattack', {
      kind: 'group',
      heading: { label: REPLACEMENT_LABEL, hint: { text: REPLACEMENT_HINT } },
      fields: replacementBody(),
    }),
    checks: (e) => structuralHeadingChecks(e),
  },
  {
    id: 'heading-structural-action',
    group: 'headings',
    title: 'Structural heading, hint, Remove action (open)',
    source: 'monsterMultiattackReplacementGroup (monster-multiattack-form-fields.tsx)',
    defaultValues: { replacement: { count: 1, attackWord: false } },
    items: inParentGroup('Multiattack', {
      kind: 'group',
      name: 'replacement',
      heading: { label: REPLACEMENT_LABEL, hint: { text: REPLACEMENT_HINT } },
      optionalDisclosure: {
        intent: 'add',
        addLabel: 'Add action replacement',
        expandWhenPopulated: true,
        seedWhen: () => ({ count: 1 }),
      },
      fields: replacementBody(),
    }),
    checks: (e) => structuralHeadingChecks(e, 'heading-structural-twin'),
  },
  {
    id: 'heading-field-twin',
    group: 'headings',
    title: 'Field-scale heading, hint, no action (twin)',
    source: 'movementAlternativeGroupField without optionalDisclosure',
    defaultValues: { movementAlternative: { modes: ['climb', 'swim'], feet: 30 } },
    items: inParentGroup('Movement', {
      kind: 'group',
      heading: { label: ALTERNATIVE_LABEL, hint: ALTERNATIVE_HINT },
      headingScale: 'field',
      fields: [alternativeMovementRow()],
    }),
    checks: (e) => fieldScaleHeadingChecks(e),
  },
  {
    id: 'heading-field-action',
    group: 'headings',
    title: 'Field-scale heading, hint, Remove action (open)',
    source: 'movementAlternativeGroupField (content-movement-form-fields.ts)',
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
    checks: (e) => fieldScaleHeadingChecks(e, 'heading-field-twin'),
  },
  {
    id: 'heading-collapsible',
    group: 'headings',
    title: 'Collapsible structural group with hint (open)',
    source: 'group disclosure variant legend (monster lair / class spellcasting availability)',
    defaultValues: { lairNote: '' },
    items: [
      {
        kind: 'group',
        heading: { label: COLLAPSIBLE_LABEL, hint: COLLAPSIBLE_HINT },
        disclosure: { variant: 'legend', defaultOpen: true, persistOpen: false },
        fields: [{ type: 'text', name: 'lairNote', label: 'Lair note' }],
      },
    ],
    checks: (e) => [
      {
        kind: 'disjoint',
        id: 'name-hint-disjoint',
        a: text(COLLAPSIBLE_LABEL),
        b: text(COLLAPSIBLE_HINT),
      },
      {
        kind: 'gap',
        id: 'heading-to-body',
        from: text(COLLAPSIBLE_HINT),
        to: body(COLLAPSIBLE_LABEL),
        px: e.structuralHeadingToBody,
      },
      noOverflow,
    ],
  },
]
