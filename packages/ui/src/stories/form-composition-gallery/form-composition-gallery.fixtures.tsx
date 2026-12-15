'use client'

import {
  normalizeOmittedSpellComponents,
  SPELL_COMPONENT_ENTRIES,
  type SpellComponentId,
} from '@rpg/contracts'
import type { ReactNode } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { Checkbox } from '../../components/ui/checkbox.client'
import { Textarea } from '../../components/ui/textarea.client'
import type { FormItem } from '../../form/field-config'
import type { FormDensity } from '../../form/form-density'
import { useFieldControlProps } from '../../form/hooks/use-field-control-props.client'
import type { FormCompositionExpectedPx } from '../../storybook/form-composition-geometry.expected'
import type { GalleryAnchor, GalleryCheck } from '../../storybook/form-composition-geometry'

/**
 * Gallery fixtures — `FormItem[]` mirrors of production configs (source noted per fixture).
 * Checks encode the recovery contracts; on the current tree many are expected to fail.
 */
export type GalleryFixtureGroup =
  | 'headings'
  | 'arrays'
  | 'naming'
  | 'participation'
  | 'messages'
  | 'transitions'

export type GalleryFixtureSpec = {
  id: string
  group: GalleryFixtureGroup
  title: string
  /** Production config this fixture mirrors. */
  source: string
  items: FormItem[]
  /** Section density pinned by the mirrored production config; selects expected values. */
  density?: FormDensity
  defaultValues: Record<string, unknown>
  checks: (expected: FormCompositionExpectedPx) => GalleryCheck[]
}

const text = (value: string): GalleryAnchor => ({ text: value })
const control = (label: string): GalleryAnchor => ({ control: label })
const labelRegion = (label: string): GalleryAnchor => ({ labelRegion: label })
const body = (label: string): GalleryAnchor => ({ body: label })
/** The disclosed group, nested in its production parent group. */
const groupFieldset: GalleryAnchor = { selector: 'fieldset fieldset' }

function inParentGroup(label: string, item: FormItem): FormItem[] {
  return [{ kind: 'group', heading: { label }, fields: [item] }]
}

const noOverflow: GalleryCheck = { kind: 'noOverflow', id: 'no-horizontal-overflow' }

// --- headings ---------------------------------------------------------------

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

const ALTERNATIVE_LABEL = 'Alternative movement'
const ALTERNATIVE_HINT =
  "The creature has one of these movement modes (GM's choice), in addition to its regular speeds."
const MOVEMENT_MODE_OPTIONS = ['burrow', 'climb', 'fly', 'swim'].map((value) => ({
  value,
  label: value[0]!.toUpperCase() + value.slice(1),
}))
const FEET_OPTIONS = [10, 20, 30, 40, 60].map((feet) => ({ value: feet, label: String(feet) }))

function alternativeMovementRow(): FormItem {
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

function fieldScaleHeadingChecks(e: FormCompositionExpectedPx, twin?: string): GalleryCheck[] {
  return [
    {
      kind: 'disjoint',
      id: 'name-hint-disjoint',
      a: text(ALTERNATIVE_LABEL),
      b: text(ALTERNATIVE_HINT),
    },
    {
      kind: 'gap',
      id: 'name-to-hint',
      from: text(ALTERNATIVE_LABEL),
      to: text(ALTERNATIVE_HINT),
      px: e.fieldNameToHint,
    },
    {
      kind: 'gap',
      id: 'heading-to-body',
      from: text(ALTERNATIVE_HINT),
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

const headingFixtures: GalleryFixtureSpec[] = [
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

// --- arrays -----------------------------------------------------------------

const MOVEMENT_LABEL = 'Movement'

function movementArray(options: {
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

const MOVEMENT_DEFAULTS = {
  movement: [
    { mode: 'walk', feet: 30 },
    { mode: 'fly', feet: 60 },
  ],
}

const firstItemRow: GalleryAnchor = { selector: '[data-array-item-prefix]' }

const arrayFixtures: GalleryFixtureSpec[] = [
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
        from: text(MOVEMENT_LABEL),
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
        from: text(MOVEMENT_LABEL),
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

// --- naming bands -------------------------------------------------------------

const ABILITY_OPTIONS = ['str', 'dex', 'con', 'int', 'wis', 'cha'].map((value) => ({
  value,
  label: value.toUpperCase(),
}))
const HIT_DIE_OPTIONS = [6, 8, 10, 12].map((face) => ({ value: String(face), label: `d${face}` }))
const SIZE_OPTIONS = ['tiny', 'small', 'medium', 'large', 'huge'].map((value) => ({
  value,
  label: value[0]!.toUpperCase() + value.slice(1),
}))
const SIZES_HINT = 'Select all sizes this monster can have. Hit Dice use the largest selected size.'
const PRIMARY_HINT = 'Choose 1–2 primary abilities.'
const SELECT_HINT = 'Shown on the stat block.'

const CLASS_BASICS_FIELDS: FormItem[] = [
  {
    type: 'chips',
    name: 'primaryAbilities',
    label: 'Primary abilities',
    options: ABILITY_OPTIONS,
    min: 1,
    max: 2,
    required: true,
    noun: { singular: 'primary ability', plural: 'primary abilities' },
  },
  {
    type: 'chips',
    name: 'hitDie',
    label: 'Hit die',
    options: HIT_DIE_OPTIONS,
    multiple: false,
    required: true,
  },
  {
    type: 'select',
    name: 'alignment',
    label: 'Alignment',
    options: [{ value: 'lg', label: 'Lawful good' }],
    required: true,
  },
]

const MONSTER_IDENTITY_FIELDS: FormItem[] = [
  {
    type: 'chips',
    name: 'sizes',
    multiple: true,
    label: 'Sizes',
    options: SIZE_OPTIONS,
    required: true,
    hint: SIZES_HINT,
  },
  {
    type: 'select',
    name: 'creatureType',
    label: 'Creature type',
    hint: SELECT_HINT,
    options: [{ value: 'beast', label: 'Beast' }],
    required: true,
  },
]

const CLASS_BASICS_DEFAULTS = { primaryAbilities: ['str'], hitDie: '10', alignment: '' }
const MONSTER_IDENTITY_DEFAULTS = { sizes: ['medium'], creatureType: '' }

function classBasicsChecks(e: FormCompositionExpectedPx): GalleryCheck[] {
  return [
    { kind: 'minHeight', id: 'primary-band', target: text('Primary abilities'), px: e.labelBand },
    { kind: 'minHeight', id: 'hit-die-band', target: text('Hit die'), px: e.labelBand },
    { kind: 'minHeight', id: 'select-band', target: text('Alignment'), px: e.labelBand },
    {
      kind: 'gap',
      id: 'primary-name-to-hint',
      from: text('Primary abilities'),
      to: text(PRIMARY_HINT),
      px: e.fieldNameToHint,
    },
    {
      kind: 'gap',
      id: 'primary-hint-to-control',
      from: text(PRIMARY_HINT),
      to: control('Primary abilities'),
      px: e.regionGap,
    },
    {
      kind: 'gap',
      id: 'hit-die-name-to-control',
      from: text('Hit die'),
      to: control('Hit die'),
      px: e.regionGap,
    },
    {
      kind: 'gap',
      id: 'select-name-to-control',
      from: text('Alignment'),
      to: control('Alignment'),
      px: e.regionGap,
    },
    {
      kind: 'parity',
      id: 'chips-select-parity',
      a: { from: text('Hit die'), to: control('Hit die') },
      b: { from: text('Alignment'), to: control('Alignment') },
    },
    noOverflow,
  ]
}

function monsterIdentityChecks(e: FormCompositionExpectedPx): GalleryCheck[] {
  return [
    { kind: 'minHeight', id: 'sizes-band', target: text('Sizes'), px: e.labelBand },
    {
      kind: 'gap',
      id: 'sizes-name-to-hint',
      from: text('Sizes'),
      to: text(SIZES_HINT),
      px: e.fieldNameToHint,
    },
    {
      kind: 'gap',
      id: 'sizes-hint-to-control',
      from: text(SIZES_HINT),
      to: control('Sizes'),
      px: e.regionGap,
    },
    {
      kind: 'gap',
      id: 'select-hint-to-control',
      from: text(SELECT_HINT),
      to: control('Creature type'),
      px: e.regionGap,
    },
    {
      kind: 'parity',
      id: 'chips-select-parity',
      a: { from: text(SIZES_HINT), to: control('Sizes') },
      b: { from: text(SELECT_HINT), to: control('Creature type') },
    },
    noOverflow,
  ]
}

const namingFixtures: GalleryFixtureSpec[] = [
  {
    id: 'naming-class-basics-columns',
    group: 'naming',
    title: 'Chips vs select as top-level column fields (per-field container chrome)',
    source: 'coreAttributesFields columns placement (class-basics-form-fields.ts)',
    defaultValues: CLASS_BASICS_DEFAULTS,
    items: [
      {
        kind: 'columns',
        columns: [
          { fields: CLASS_BASICS_FIELDS },
          { fields: [{ type: 'text', name: 'notes', label: 'Notes' }] },
        ],
      },
    ],
    checks: classBasicsChecks,
  },
  {
    id: 'naming-class-basics-group',
    group: 'naming',
    title: 'Same fields inside a structural group',
    source: 'placement twin of naming-class-basics-columns',
    defaultValues: CLASS_BASICS_DEFAULTS,
    items: [{ kind: 'group', heading: { label: 'Basics' }, fields: CLASS_BASICS_FIELDS }],
    checks: classBasicsChecks,
  },
  {
    id: 'naming-monster-identity-group',
    group: 'naming',
    title: 'Chips with authored hint vs select with hint inside a structural group',
    source: 'buildMonsterTabs Identity group (monster-form-fields.tsx)',
    defaultValues: MONSTER_IDENTITY_DEFAULTS,
    items: [{ kind: 'group', heading: { label: 'Identity' }, fields: MONSTER_IDENTITY_FIELDS }],
    checks: monsterIdentityChecks,
  },
  {
    id: 'naming-monster-identity-top-level',
    group: 'naming',
    title: 'Same fields as top-level items (per-field container chrome)',
    source: 'placement twin of naming-monster-identity-group',
    defaultValues: MONSTER_IDENTITY_DEFAULTS,
    items: MONSTER_IDENTITY_FIELDS,
    checks: monsterIdentityChecks,
  },
]

// --- participation ----------------------------------------------------------

const PROFICIENCY_LABEL = 'Proficiency bonus'
const PROFICIENCY_HINT = 'Adds +2 to DC.'
const TURN_LIMIT_LABEL = 'Turn limit'
const TURN_LIMIT_HINT = "Can't take this action again until the start of its next turn"
const ZERO_XP_LABEL = 'Awards 0 XP'
const ZERO_XP_HINT = 'Some CR 0 creatures award no XP. When checked, XP shows as 0.'

function ZeroXpCheckboxOptionSlot(): ReactNode {
  const controlProps = useFieldControlProps()
  const { setValue } = useFormContext()
  const awardsZeroXp = useWatch({ name: 'experiencePointsOverride' })
  return (
    <Checkbox
      id={controlProps.id}
      aria-describedby={controlProps['aria-describedby']}
      checked={awardsZeroXp === 0}
      onCheckedChange={(checked) =>
        setValue('experiencePointsOverride', checked ? 0 : undefined, { shouldDirty: true })
      }
    />
  )
}

const OMITTED_SPELL_VERBAL_LABEL = SPELL_COMPONENT_ENTRIES.verbal.label

function readOmittedSpellComponents(value: unknown): SpellComponentId[] {
  if (!Array.isArray(value)) return []
  return normalizeOmittedSpellComponents(value as SpellComponentId[])
}

function OmittedSpellVerbalControlSlot(): ReactNode {
  const controlProps = useFieldControlProps()
  const { setValue } = useFormContext()
  const omitted = readOmittedSpellComponents(useWatch({ name: 'omittedComponents' }))
  const checked = omitted.includes('verbal')

  return (
    <Checkbox
      id={controlProps.id}
      aria-describedby={controlProps['aria-describedby']}
      aria-invalid={controlProps['aria-invalid']}
      disabled={controlProps.disabled}
      checked={checked}
      onCheckedChange={(nextChecked) => {
        const selected = new Set(omitted)
        if (nextChecked === true) selected.add('verbal')
        else selected.delete('verbal')
        const next = normalizeOmittedSpellComponents([...selected])
        setValue('omittedComponents', next.length > 0 ? next : undefined, { shouldDirty: true })
      }}
    />
  )
}

function ContentSizedNotesControlSlot(): ReactNode {
  const { register } = useFormContext<{ notes: string }>()
  const { controlSize, ...controlProps } = useFieldControlProps()
  return (
    <Textarea
      {...register('notes')}
      {...controlProps}
      size={controlSize}
      rows={3}
      aria-invalid={controlProps['aria-invalid']}
    />
  )
}

const checkboxSelector = '[role="checkbox"], input[type="checkbox"]'

const participationFixtures: GalleryFixtureSpec[] = [
  {
    id: 'participation-boolean-copy-open',
    group: 'participation',
    title: 'Copy-only boolean presence (open)',
    source: 'AbilityProficiencyDisclosureField (ability-proficiency-disclosure-field.tsx)',
    defaultValues: { proficient: true },
    items: [
      {
        type: 'boolean',
        name: 'proficient',
        label: PROFICIENCY_LABEL,
        hint: { text: PROFICIENCY_HINT, position: 'below-control' },
        optionalDisclosure: {
          intent: 'add',
          addLabel: PROFICIENCY_LABEL,
          removeLabel: 'Remove proficiency bonus',
          expandWhenPopulated: true,
          openParticipation: 'copyOnly',
        },
      },
    ],
    checks: (e) => [
      { kind: 'noEmptyBand', id: 'no-empty-control-band', field: PROFICIENCY_LABEL },
      {
        kind: 'gap',
        id: 'heading-to-hint',
        from: labelRegion(PROFICIENCY_LABEL),
        to: text(PROFICIENCY_HINT),
        px: e.regionGap,
      },
      noOverflow,
    ],
  },
  {
    id: 'participation-select-interactive-open',
    group: 'participation',
    title: 'Interactive select presence (open)',
    source: 'replacement.replacesActionId optionalDisclosure (monster-multiattack-form-fields.tsx)',
    defaultValues: { replacesActionId: 'bite' },
    items: [
      {
        type: 'select',
        name: 'replacesActionId',
        label: 'Target attack',
        placeholder: 'Choose',
        options: [{ value: 'bite', label: 'Bite' }],
        optionalDisclosure: {
          intent: 'add',
          addLabel: 'Add target attack',
          actionSubject: 'target attack',
          expandWhenPopulated: true,
        },
      },
    ],
    checks: (e) => [
      { kind: 'noEmptyBand', id: 'band-holds-control', field: 'Target attack' },
      {
        kind: 'gap',
        id: 'name-to-control',
        from: text('Target attack'),
        to: control('Target attack'),
        px: e.regionGap,
      },
      noOverflow,
    ],
  },
  {
    id: 'participation-turn-limit-presence',
    group: 'participation',
    title: 'Turn limit copy-only presence (open)',
    source: 'monsterActionTurnLimitField boolean optionalDisclosure',
    defaultValues: { onceUntilNextTurn: true },
    items: [
      {
        type: 'boolean',
        name: 'onceUntilNextTurn',
        label: TURN_LIMIT_LABEL,
        shouldUnregister: false,
        optionalDisclosure: {
          intent: 'add',
          actionSubject: 'turn limit',
          removeLabel: 'Remove turn limit',
          openParticipation: 'copyOnly',
          absentValue: undefined,
          expandWhenPopulated: true,
          summary: {
            dependsOn: [],
            resolve: (_values, state) => (state.open ? TURN_LIMIT_HINT : undefined),
          },
        },
      },
    ],
    checks: () => [
      { kind: 'absent', id: 'no-checkbox-copy-only-presence', selector: checkboxSelector },
      { kind: 'noEmptyBand', id: 'no-empty-control-band', field: TURN_LIMIT_LABEL },
      noOverflow,
    ],
  },
  {
    id: 'participation-omitted-spell-component-inline',
    group: 'participation',
    title: 'Omitted spell component control slot (inline)',
    source: '_omittedSpellComponent_verbal (component-requirements.slot.tsx)',
    defaultValues: { omittedComponents: ['verbal'] },
    items: [
      {
        kind: 'slot',
        composition: 'control',
        name: '_omittedSpellComponent_verbal',
        boundNames: ['omittedComponents'],
        labelPosition: 'inline',
        heading: { label: OMITTED_SPELL_VERBAL_LABEL },
        render: () => <OmittedSpellVerbalControlSlot />,
      },
    ],
    checks: () => [
      {
        kind: 'sameLine',
        id: 'checkbox-beside-label',
        a: text(OMITTED_SPELL_VERBAL_LABEL),
        b: { selector: checkboxSelector },
      },
      noOverflow,
    ],
  },
  {
    id: 'participation-checkbox-slot-inline',
    group: 'participation',
    title: 'Checkbox control slot (non-turn-limit)',
    source: '_challengeRatingZeroXp + MonsterChallengeRatingZeroXpField',
    defaultValues: { experiencePointsOverride: 0 },
    items: [
      {
        kind: 'slot',
        composition: 'control',
        name: '_challengeRatingZeroXp',
        boundNames: ['experiencePointsOverride'],
        labelPosition: 'inline',
        heading: { label: ZERO_XP_LABEL, hint: { text: ZERO_XP_HINT, position: 'below-label' } },
        render: () => <ZeroXpCheckboxOptionSlot />,
      },
    ],
    checks: () => [
      {
        kind: 'sameLine',
        id: 'checkbox-beside-label',
        a: text(ZERO_XP_LABEL),
        b: { selector: checkboxSelector },
      },
      noOverflow,
    ],
  },
  {
    id: 'participation-control-slot-content-sized',
    group: 'participation',
    title: 'Content-sized control slot (textarea)',
    source: 'control slot with controlBand content-sized',
    defaultValues: { notes: 'Regional effects.' },
    items: [
      {
        kind: 'slot',
        composition: 'control',
        name: '_galleryNotes',
        boundNames: ['notes'],
        controlBand: 'content-sized',
        heading: {
          label: 'Author notes',
          hint: { text: 'Shown on the stat block.', position: 'below-label' },
        },
        render: () => <ContentSizedNotesControlSlot />,
      },
    ],
    checks: () => [
      {
        kind: 'minHeight',
        id: 'content-sized-band',
        target: { selector: '[data-field-control-region]' },
        px: 56,
      },
      noOverflow,
    ],
  },
  {
    id: 'participation-boolean-field-reference',
    group: 'participation',
    title: 'Boolean field with hint (inline toggle reference)',
    source: 'type boolean with below-label hint',
    defaultValues: { awardsZeroXp: true },
    items: [{ type: 'boolean', name: 'awardsZeroXp', label: ZERO_XP_LABEL, hint: ZERO_XP_HINT }],
    checks: () => [
      {
        kind: 'sameLine',
        id: 'checkbox-beside-label',
        a: text(ZERO_XP_LABEL),
        b: { selector: checkboxSelector },
      },
      noOverflow,
    ],
  },
]

// --- messages and rows ------------------------------------------------------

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

const messageFixtures: GalleryFixtureSpec[] = [
  {
    id: 'messages-cr-peer-display',
    group: 'messages',
    title: 'CR XP/PB as peer display (current)',
    source: 'monsterChallengeRatingMetadataDisplay (monster-challenge-rating-display.lib.ts)',
    defaultValues: { challengeRating: '2' },
    items: [
      {
        type: 'select',
        name: 'challengeRating',
        label: CR_LABEL,
        options: CR_OPTIONS,
        required: true,
      },
      {
        kind: 'display',
        id: 'cr-meta',
        content: { variant: 'text', text: CR_META, role: 'supporting' },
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

// --- state transitions (static endpoints; play story sequences Add/Remove) ---

const TRANSITION_ERROR = 'Enter a challenge rating.'

const transitionFixtures: GalleryFixtureSpec[] = [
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
        from: text(MOVEMENT_LABEL),
        to: firstItemRow,
        px: e.regionGap,
      },
      noOverflow,
    ],
  },
]

export const FORM_COMPOSITION_GALLERY_FIXTURES: readonly GalleryFixtureSpec[] = [
  ...headingFixtures,
  ...arrayFixtures,
  ...namingFixtures,
  ...participationFixtures,
  ...messageFixtures,
  ...transitionFixtures,
]
