import type { FormItem } from '../../../form/field-config'
import type { FormCompositionExpectedPx } from '../../../storybook/form-composition-geometry.expected'
import type { GalleryCheck } from '../../../storybook/form-composition-geometry'

import {
  control,
  labelCluster,
  labelRegion,
  noOverflow,
  text,
  type GalleryFixtureSpec,
} from './shared'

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
    {
      kind: 'minHeight',
      id: 'primary-band',
      target: labelCluster('Primary abilities'),
      px: e.labelBand,
    },
    { kind: 'minHeight', id: 'hit-die-band', target: labelCluster('Hit die'), px: e.labelBand },
    { kind: 'minHeight', id: 'select-band', target: labelCluster('Alignment'), px: e.labelBand },
    {
      kind: 'gap',
      id: 'primary-name-to-hint',
      from: labelCluster('Primary abilities'),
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
      from: labelRegion('Hit die'),
      to: control('Hit die'),
      px: e.regionGap,
    },
    {
      kind: 'gap',
      id: 'select-name-to-control',
      from: labelRegion('Alignment'),
      to: control('Alignment'),
      px: e.regionGap,
    },
    {
      kind: 'parity',
      id: 'chips-select-parity',
      a: { from: labelRegion('Hit die'), to: control('Hit die') },
      b: { from: labelRegion('Alignment'), to: control('Alignment') },
    },
    noOverflow,
  ]
}

function monsterIdentityChecks(e: FormCompositionExpectedPx): GalleryCheck[] {
  return [
    { kind: 'minHeight', id: 'sizes-band', target: labelCluster('Sizes'), px: e.labelBand },
    {
      kind: 'gap',
      id: 'sizes-name-to-hint',
      from: labelCluster('Sizes'),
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

export const namingFixtures: GalleryFixtureSpec[] = [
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
