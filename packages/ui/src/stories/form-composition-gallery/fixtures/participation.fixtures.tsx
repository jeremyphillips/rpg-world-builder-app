'use client'

import {
  normalizeOmittedSpellComponents,
  SPELL_COMPONENT_ENTRIES,
  type SpellComponentId,
} from '@rpg/contracts'
import type { ReactNode } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { Checkbox } from '../../../components/choice/checkbox.client'
import { Textarea } from '../../../components/field/primitives/textarea/textarea.client'
import { useFieldControlProps } from '../../../form/hooks/use-field-control-props.client'

import { control, labelRegion, noOverflow, text, type GalleryFixtureSpec } from './shared'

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

export const participationFixtures: GalleryFixtureSpec[] = [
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
        from: labelRegion('Target attack'),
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
