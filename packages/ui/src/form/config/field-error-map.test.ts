import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { formatFieldMessage } from '@rpg/contracts'

import {
  makeFieldErrorMap,
  safeParseWithFieldErrors,
  UNLABELED_ITEM_LABEL,
} from './field-error-map'
import type { FormItem } from '../field-config'

const testFields: FormItem[] = [
  { type: 'text', name: 'name', label: 'Name', required: true },
  { type: 'number', name: 'quantity', label: 'Quantity', min: 1 },
  { type: 'select', name: 'rarity', label: 'Rarity', options: [], required: true },
  { type: 'chips', name: 'damageTypes', label: 'Damage types', options: [] },
  { type: 'chips', name: 'category', label: 'Category', options: [], multiple: false },
  {
    kind: 'group',
    label: 'Details',
    fields: [{ type: 'textarea', name: 'description', label: 'Description' }],
  },
  {
    kind: 'array',
    name: 'tiers',
    heading: { label: 'Wealth tiers' },
    fields: [
      { type: 'text', name: 'label', label: 'Tier label', required: true },
      { type: 'levelRange', name: 'minLevel', label: 'Level range', options: [] },
      {
        type: 'inputSelect',
        name: 'bonusGold',
        label: 'Base',
        inputType: 'number',
        valueKey: 'baseGp',
        unitKey: 'baseCurrency',
      },
    ],
  },
]

function messageFor(
  schema: z.ZodType,
  value: unknown,
  options?: { path?: (string | number)[]; fields?: FormItem[] },
): string {
  const fields = options?.fields ?? testFields
  const path = options?.path
  const result = schema.safeParse(value, { error: makeFieldErrorMap(fields) })
  if (result.success) throw new Error('expected parse failure')
  const issue = path
    ? result.error.issues.find((candidate) => candidate.path.join('.') === path.join('.'))
    : result.error.issues[0]
  if (!issue) throw new Error(`no issue at path ${path?.join('.')}`)
  return formatFieldMessage(issue.message)
}

describe('makeFieldErrorMap', () => {
  it('formats missing required text as "{label} is required."', () => {
    expect(messageFor(z.object({ name: z.string() }), {})).toBe('Name is required.')
  })

  it('formats empty required text (min 1) as "{label} is required."', () => {
    expect(messageFor(z.object({ name: z.string().min(1) }), { name: '' })).toBe(
      'Name is required.',
    )
  })

  it('formats string length bounds with the field label', () => {
    expect(messageFor(z.object({ name: z.string().min(3) }), { name: 'ab' })).toBe(
      'Name must be at least 3 characters.',
    )
    expect(messageFor(z.object({ name: z.string().max(4) }), { name: 'abcde' })).toBe(
      'Name cannot exceed 4 characters.',
    )
  })

  it('formats missing numbers as required and bounds with the label', () => {
    const schema = z.object({ quantity: z.number().int().min(1).max(20) })

    expect(messageFor(schema, {})).toBe('Quantity is required.')
    expect(messageFor(schema, { quantity: 0 })).toBe('Quantity must be at least 1.')
    expect(messageFor(schema, { quantity: 21 })).toBe('Quantity cannot exceed 20.')
    expect(messageFor(schema, { quantity: 1.5 })).toBe('Quantity must be a whole number.')
  })

  it('formats select issues as choose messages', () => {
    const schema = z.object({ rarity: z.enum(['common', 'rare']) })

    expect(messageFor(schema, {})).toBe('Choose a rarity.')
    expect(messageFor(schema, { rarity: '' })).toBe('Choose a rarity.')
    expect(messageFor(schema, { rarity: 'bogus' })).toBe('Choose a valid rarity.')
  })

  it('treats single-select chips as a choice field', () => {
    expect(
      messageFor(z.object({ category: z.enum(['martial', 'simple']) }), { category: 'x' }),
    ).toBe('Choose a valid category.')
  })

  it('formats multi-chips minimums as choose-at-least messages', () => {
    const schema = z.object({ damageTypes: z.array(z.string()).min(1) })
    const countSchema = z.object({ damageTypes: z.array(z.string()).min(2) })

    expect(messageFor(schema, { damageTypes: [] })).toBe('Choose at least one damage type.')
    expect(messageFor(countSchema, { damageTypes: ['fire'] })).toBe(
      'Choose at least 2 damage types.',
    )
  })

  it('formats multi-chips maximums and exact counts', () => {
    const maxFields: FormItem[] = [
      {
        type: 'chips',
        name: 'primaryAbilities',
        label: 'Primary abilities',
        options: [],
        noun: { singular: 'primary ability', plural: 'primary abilities' },
      },
    ]
    const maxSchema = z.object({ primaryAbilities: z.array(z.string()).max(2) })
    const exactSchema = z.object({ primaryAbilities: z.array(z.string()).length(2) })

    expect(
      messageFor(
        maxSchema,
        { primaryAbilities: ['str', 'dex', 'con'] },
        { fields: maxFields, path: ['primaryAbilities'] },
      ),
    ).toBe('Choose up to 2 primary abilities.')
    expect(
      messageFor(
        exactSchema,
        { primaryAbilities: ['str'] },
        { fields: maxFields, path: ['primaryAbilities'] },
      ),
    ).toBe('Choose 2 primary abilities.')
  })

  it('formats array container minimums from the legend', () => {
    expect(messageFor(z.object({ tiers: z.array(z.object({})).min(1) }), { tiers: [] })).toBe(
      'Add at least one wealth tier.',
    )
  })

  it('resolves fields nested in array items', () => {
    const schema = z.object({
      tiers: z.array(z.object({ label: z.string().min(1), minLevel: z.number().min(1) })),
    })

    expect(
      messageFor(schema, { tiers: [{ label: '', minLevel: 1 }] }, { path: ['tiers', 0, 'label'] }),
    ).toBe('Tier label is required.')
    expect(
      messageFor(
        schema,
        { tiers: [{ label: 'A', minLevel: 0 }] },
        { path: ['tiers', 0, 'minLevel'] },
      ),
    ).toBe('Level range must be at least 1.')
  })

  it('resolves composite subpaths to the owning field', () => {
    const schema = z.object({
      tiers: z.array(z.object({ bonusGold: z.object({ baseGp: z.number().min(0) }) })),
    })

    expect(
      messageFor(
        schema,
        { tiers: [{ bonusGold: { baseGp: -1 } }] },
        {
          path: ['tiers', 0, 'bonusGold', 'baseGp'],
        },
      ),
    ).toBe('Base must be at least 0.')
  })

  it('keeps custom refinement messages untouched', () => {
    const schema = z.object({
      quantity: z.number().refine(() => false, { message: 'Domain rule message' }),
    })

    expect(messageFor(schema, { quantity: 3 })).toBe('Domain rule message')
  })

  it('formats invalid email via invalid_format', () => {
    const emailFields: FormItem[] = [{ type: 'text', name: 'email', label: 'Email' }]
    const schema = z.object({ email: z.email() })

    expect(messageFor(schema, { email: 'bad' }, { fields: emailFields, path: ['email'] })).toBe(
      'Enter a valid email address.',
    )
  })

  it('formats slug regex via invalid_format', () => {
    const slugFields: FormItem[] = [{ type: 'text', name: 'slug', label: 'Slug' }]
    const schema = z.object({ slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) })

    expect(messageFor(schema, { slug: 'Bad' }, { fields: slugFields, path: ['slug'] })).toBe(
      'Use lowercase letters, numbers, and hyphens only.',
    )
  })

  it('formats non-choice invalid_value with invalidValue copy', () => {
    const schema = z.object({ active: z.literal(true) })
    const boolFields: FormItem[] = [{ type: 'switch', name: 'active', label: 'Active' }]

    expect(messageFor(schema, { active: false }, { fields: boolFields, path: ['active'] })).toBe(
      'Active has an invalid value.',
    )
  })

  it('formats exact-length array containers', () => {
    const exactFields: FormItem[] = [
      {
        kind: 'array',
        name: 'tiers',
        heading: { label: 'Wealth tiers' },
        fields: [{ type: 'text', name: 'label', label: 'Label' }],
      },
    ]
    const schema = z.object({ tiers: z.array(z.object({ label: z.string() })).length(2) })

    expect(messageFor(schema, { tiers: [] }, { fields: exactFields, path: ['tiers'] })).toBe(
      'Add exactly 2 wealth tiers.',
    )
  })

  it('uses catch-all for registered paths with unhandled issue codes', () => {
    const map = makeFieldErrorMap([{ type: 'text', name: 'name', label: 'Name' }])
    expect(formatFieldMessage(map({ code: 'custom_unknown', path: ['name'] })!)).toBe(
      'Name is invalid.',
    )
  })

  it('does not let a slot or array container label a nested issue', () => {
    const fields: FormItem[] = [
      { kind: 'slot', composition: 'effect', name: 'actions', render: () => null },
      {
        kind: 'array',
        name: 'actions',
        heading: { label: 'Actions' },
        fields: [{ type: 'text', name: 'name', label: 'Name' }],
      },
    ]
    const schema = z.object({
      actions: z.array(
        z.object({
          name: z.string().min(1),
          notes: z.string().min(1),
        }),
      ),
    })

    expect(
      messageFor(
        schema,
        { actions: [{ name: '', notes: '' }] },
        { fields, path: ['actions', 0, 'name'] },
      ),
    ).toBe('Name is required.')
    expect(
      messageFor(
        schema,
        { actions: [{ name: 'Bite', notes: '' }] },
        { fields, path: ['actions', 0, 'notes'] },
      ),
    ).toBe('Required.')
  })

  it('formats unregistered paths with unlabeled catalog copy', () => {
    const schema = z.object({ unknownField: z.string().min(1) })

    expect(messageFor(schema, {})).toBe('Required.')
    expect(messageFor(schema, { unknownField: '' })).toBe('Required.')
  })

  it('formats unregistered array minimums with a generic item label', () => {
    const schema = z.object({ tags: z.array(z.string()).min(1) })

    expect(messageFor(schema, { tags: [] })).toBe(`Add at least one ${UNLABELED_ITEM_LABEL}.`)
  })

  it('formats unregistered invalid numbers without Zod NaN copy', () => {
    const schema = z.object({ quantity: z.coerce.number() })

    expect(messageFor(schema, { quantity: 'x' })).toBe('Enter a valid number.')
    expect(messageFor(schema, { quantity: Number.NaN })).toBe('Enter a valid number.')
  })

  it('safeParseWithFieldErrors applies the field-aware map', () => {
    const result = safeParseWithFieldErrors(z.object({ name: z.string().min(1) }), { name: '' }, [
      { type: 'text', name: 'name', label: 'Name' },
    ])

    expect(result.success).toBe(false)
    if (result.success) throw new Error('expected failure')
    expect(formatFieldMessage(result.error.issues[0]!.message)).toBe('Name is required.')
  })
})
