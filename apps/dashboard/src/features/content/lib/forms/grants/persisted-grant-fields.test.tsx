/** @vitest-environment jsdom */
import { contentGrantSchema, grantGroupsSchema, type ContentGrant } from '@rpg/contracts'
import { TabbedForm } from '@rpg/ui/form'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { z } from 'zod'

import { persistedGrantGroupField } from './persisted-grant-fields'
import { persistedGrantGroupsFormSchema } from './persisted-grant-form-schema'

const limitedUse = {
  kind: 'uses',
  count: { kind: 'proficiency-bonus' },
  recovery: { minimumRest: 'long' },
}

const fixtures = {
  sense: { type: 'darkvision', range: 60 },
  resistances: { damageTypes: ['fire', 'acid'] },
  damageType: { damageTypes: ['acid', 'cold'] },
  movement: {
    mode: 'climb',
    operation: 'match',
    matchMode: 'walk',
    condition: 'While climbing stone',
  },
  weaponProficiency: {
    grant: { kind: 'fixed', weaponCategories: ['martial'], weaponSlugs: ['dagger'] },
  },
  toolProficiency: {
    grant: {
      kind: 'choice',
      choose: 2,
      pool: { source: 'filtered', toolCategories: ['artisan'], toolSlugs: ['thieves-tools'] },
    },
  },
  skillProficiency: {
    grant: {
      kind: 'choice',
      choose: 1,
      pool: { source: 'explicit', skillIds: ['athletics', 'stealth'] },
    },
  },
  armorTraining: { grant: { kind: 'fixed', armorCategories: ['light', 'medium'] } },
  languages: { languageIds: ['elvish', 'common'] },
  languageChoice: { from: ['common', 'dwarvish'], categories: ['standard'], choose: 2 },
  featChoice: {
    category: 'general',
    choose: 2,
    allowAnyQualifying: true,
    replaceable: true,
    recommendedFeatIds: ['alert'],
  },
  equipment: {
    grant: { kind: 'choice', choose: 2, pool: { source: 'filtered', equipmentKind: 'tool' } },
  },
  rollAdjustment: {
    mode: 'disadvantage',
    rolls: [
      { kind: 'ability-check', ability: 'dex', skillId: 'stealth' },
      { kind: 'saving-throw' },
    ],
    circumstance: { kind: 'vs-magic' },
  },
  saveOutcomeOverride: { outcome: 'success', limitedUse },
  spells: {
    ability: 'wis',
    spellIds: ['bless', 'cure-wounds'],
    availability: 'always_prepared',
    casting: { mode: 'free_cast', limitedUse, allowsSlotCasting: true },
  },
} satisfies Record<ContentGrant['kind'], object>

const nestedBranches = [
  { kind: 'movement', mode: 'walk', operation: 'set', feet: 30 },
  { kind: 'movement', mode: 'walk', operation: 'increase', feet: 5 },
  {
    kind: 'weaponProficiency',
    grant: { kind: 'choice', choose: 1, pool: { source: 'explicit', weaponSlugs: ['dagger'] } },
  },
  {
    kind: 'weaponProficiency',
    grant: { kind: 'choice', choose: 1, pool: { source: 'filtered', weaponCategory: 'simple' } },
  },
  {
    kind: 'toolProficiency',
    grant: { kind: 'fixed', toolSlugs: ['thieves-tools'], toolCategories: ['artisan'] },
  },
  { kind: 'toolProficiency', grant: { kind: 'choice', choose: 1, pool: { source: 'any' } } },
  { kind: 'skillProficiency', grant: { kind: 'choice', choose: 1, pool: { source: 'any' } } },
  { kind: 'skillProficiency', grant: { kind: 'fixed', skillIds: ['athletics'] } },
  {
    kind: 'armorTraining',
    grant: { kind: 'choice', choose: 1, pool: { source: 'filtered', armorCategory: 'light' } },
  },
  { kind: 'languageChoice', choose: 1, from: ['common'] },
  { kind: 'languageChoice', choose: 1, categories: ['standard'] },
  {
    kind: 'equipment',
    grant: {
      kind: 'grant',
      quantity: 1,
      equipmentSlug: 'dagger',
      equipped: false,
      modifiers: [{ kind: 'armor_class', bonus: -1 }],
    },
  },
  {
    kind: 'equipment',
    grant: { kind: 'choice', choose: 1, pool: { source: 'explicit', equipmentSlugs: ['dagger'] } },
  },
  {
    kind: 'rollAdjustment',
    mode: 'advantage',
    rolls: [{ kind: 'attack' }],
    circumstance: { kind: 'in-light', exposure: { kind: 'illumination', level: 'dim' } },
  },
  {
    kind: 'rollAdjustment',
    mode: 'advantage',
    rolls: [{ kind: 'saving-throw' }],
    circumstance: { kind: 'vs-condition', conditionId: 'charmed' },
  },
  { kind: 'spells', ability: 'int', spellIds: ['bless'], availability: 'always_prepared' },
  { kind: 'spells', ability: 'int', spellIds: ['bless'], casting: { mode: 'free_cast' } },
  {
    kind: 'spells',
    ability: 'int',
    spellIds: ['bless'],
    casting: {
      mode: 'free_cast',
      limitedUse: {
        kind: 'uses',
        count: { kind: 'fixed', value: 2 },
        recovery: { minimumRest: 'short' },
      },
    },
  },
]

const acceptedKinds = [
  ...new Set(
    contentGrantSchema.options.flatMap((option) =>
      'shape' in option
        ? [option.shape.kind.value]
        : option.options.map((branch) => branch.shape.kind.value),
    ),
  ),
]

it('declares an editor policy for every admitted grant kind', () => {
  const field = persistedGrantGroupField({})
  const rows = field.fields.find((item) => 'kind' in item && item.kind === 'array')
  if (!rows || !('kind' in rows) || rows.kind !== 'array')
    throw new Error('Missing grant row editor')
  expect(Object.keys(rows.item?.rowVariantTopology?.variants ?? {}).sort()).toEqual(
    [...acceptedKinds].sort(),
  )
  expect(Object.keys(fixtures).sort()).toEqual([...acceptedKinds].sort())
})

it('retains every admitted kind through a mounted form and an unrelated edit', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn(async (_values) => undefined)
  const grantGroups = grantGroupsSchema.parse([
    {
      grants: acceptedKinds
        .slice(0, 7)
        .map((kind, index) => ({ kind, id: `fixture-${index}`, ...fixtures[kind] })),
    },
    {
      unlock: { level: 5 },
      grants: acceptedKinds
        .slice(7)
        .map((kind, index) => ({ kind, id: `fixture-later-${index}`, ...fixtures[kind] })),
    },
    {
      unlock: { level: 7 },
      grants: nestedBranches.map((branch, index) => ({ ...branch, id: `nested-${index}` })),
    },
  ])
  render(
    <TabbedForm
      schema={z.object({ name: z.string(), grantGroups: persistedGrantGroupsFormSchema })}
      tabs={[
        {
          id: 'feature',
          label: 'Feature',
          fields: [{ type: 'text', name: 'name', label: 'Name' }, persistedGrantGroupField({})],
        },
      ]}
      defaultValues={{ name: 'Before', grantGroups }}
      onSubmit={onSubmit}
      footer={<button type="submit">Save changes</button>}
    />,
  )

  await user.type(screen.getByRole('textbox', { name: 'Name' }), ' edit')
  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(onSubmit).toHaveBeenCalled())
  expect(onSubmit.mock.calls[0]?.[0]).toEqual({ name: 'Before edit', grantGroups })
}, 15_000)

it('edits a constrained language choice without changing its ID or neighboring fixed grant', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn(async (_values) => undefined)
  const grantGroups = grantGroupsSchema.parse([
    {
      grants: [
        { kind: 'languages', id: 'cant', languageIds: ['thieves-cant'] },
        { kind: 'languageChoice', id: 'pick', choose: 1, categories: ['standard'] },
      ],
    },
  ])
  render(
    <TabbedForm
      schema={z.object({ grantGroups: persistedGrantGroupsFormSchema })}
      tabs={[{ id: 'grants', label: 'Grants', fields: [persistedGrantGroupField({})] }]}
      defaultValues={{ grantGroups }}
      onSubmit={onSubmit}
      footer={<button type="submit">Save changes</button>}
    />,
  )
  const expand = screen.queryByRole('button', { name: /Expand.*Character chooses/i })
  if (expand) await user.click(expand)
  const count = screen.getByLabelText(/Number of languages/i)
  await user.tripleClick(count)
  await user.keyboard('2')
  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(onSubmit).toHaveBeenCalled())
  expect(onSubmit.mock.calls[0]?.[0]).toEqual({
    grantGroups: [
      {
        grants: [grantGroups[0]?.grants[0], { ...grantGroups[0]?.grants[1], choose: 2 }],
      },
    ],
  })
})

it('keeps languageChoice and sense grants on the same persisted group', () => {
  const groups = [
    {
      grants: [
        { id: 'choice', kind: 'languageChoice' as const, choose: 1, categories: ['standard' as const] },
        { id: 'sense', kind: 'sense' as const, type: 'darkvision' as const, range: 90 },
      ],
    },
  ]
  expect(persistedGrantGroupsFormSchema.parse(groups)).toEqual(groups)
})
