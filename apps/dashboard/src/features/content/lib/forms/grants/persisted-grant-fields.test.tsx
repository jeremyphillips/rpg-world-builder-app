/** @vitest-environment jsdom */
import {
  contentGrantSchema,
  formatFieldMessage,
  grantGroupsSchema,
  levelValidationMessages,
  type ContentGrant,
} from '@rpg/contracts'
import { TabbedForm, type FormItem } from '@rpg/ui/form'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { z } from 'zod'

import { makeContentFormCtx } from '../../fixtures/content-form-ctx'
import { persistedGrantGroupField } from './persisted-grant-fields'
import {
  createPersistedGrantGroupsFormSchema,
  persistedGrantGroupsFormSchema,
} from './persisted-grant-form-schema'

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
  exclusiveGrantChoice: {
    options: [
      { id: 'fighting-style-feat', kind: 'featChoice', category: 'fighting-style', choose: 1 },
      {
        id: 'blessed-warrior',
        kind: 'spellPick',
        choose: 2,
        spellLevel: 0,
        list: { kind: 'classSpellList', classSlug: 'paladin' },
        ability: 'wis',
        attribution: 'class',
      },
    ],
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

const extendedCampaignCtx = makeContentFormCtx({ campaignRules: { maxCharacterLevel: 25 } })

function grantGroupFieldUnlockMax(ctx: typeof extendedCampaignCtx): number {
  const field = persistedGrantGroupField(ctx)
  const unlockGroup = field.fields.find(
    (item: FormItem) => 'kind' in item && item.kind === 'group' && item.name === 'unlock',
  )
  if (!unlockGroup || !('kind' in unlockGroup) || unlockGroup.kind !== 'group') {
    throw new Error('Missing unlock group')
  }
  const levelField = unlockGroup.fields.find(
    (item: FormItem) => 'type' in item && item.type === 'number' && item.name === 'unlock.level',
  )
  if (!levelField || !('max' in levelField)) {
    throw new Error('Missing unlock level field')
  }
  return levelField.max as number
}

it('suggests the next unlock above 20 when the campaign cap allows it', () => {
  const field = persistedGrantGroupField(extendedCampaignCtx)
  const addAction = field.addAction
  const menu = addAction ? addAction.menu : undefined
  if (!menu?.resolveItems) throw new Error('Missing grant group menu resolver')
  const occupied: { unlock?: { level: number }; grants: { id: string }[] }[] = [
    { grants: [{ id: 'default' }] },
    ...Array.from({ length: 20 }, (_, index) => ({
      unlock: { level: index + 1 },
      grants: [{ id: `level-${index + 1}` }],
    })),
  ]
  const items = menu.resolveItems({}, occupied)
  const appendDefaults = items[0]?.appendDefaults
  expect(typeof appendDefaults).toBe('object')
  expect(appendDefaults).toEqual({ grants: [], unlock: { level: 21 } })
  expect(grantGroupFieldUnlockMax(extendedCampaignCtx)).toBe(25)
})

it('round-trips a permitted unlock level above 20 through the mounted form', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn(async (_values) => undefined)
  const grantGroups = grantGroupsSchema.parse([
    {
      unlock: { level: 22 },
      grants: [{ kind: 'sense', id: 'high-level', type: 'darkvision', range: 120 }],
    },
  ])
  const schema = z.object({
    grantGroups: createPersistedGrantGroupsFormSchema(25),
  })
  const { unmount } = render(
    <TabbedForm
      schema={schema}
      tabs={[
        { id: 'grants', label: 'Grants', fields: [persistedGrantGroupField(extendedCampaignCtx)] },
      ]}
      defaultValues={{ grantGroups }}
      onSubmit={onSubmit}
      footer={<button type="submit">Save changes</button>}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(onSubmit).toHaveBeenCalled())
  expect(onSubmit.mock.calls[0]?.[0]).toEqual({ grantGroups })

  unmount()
  render(
    <TabbedForm
      schema={schema}
      tabs={[
        { id: 'grants', label: 'Grants', fields: [persistedGrantGroupField(extendedCampaignCtx)] },
      ]}
      defaultValues={{ grantGroups }}
      onSubmit={onSubmit}
      footer={<button type="submit">Save changes</button>}
    />,
  )
  expect(screen.getByRole('spinbutton', { name: 'Unlock level' })).toHaveValue(22)
})

it('shows campaign-cap copy beside unlock level above the extended campaign max', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn(async (_values) => undefined)
  const capMessage = formatFieldMessage(levelValidationMessages.overCampaignMax({ maxLevel: 25 }))
  const grantGroups = grantGroupsSchema.parse([
    {
      unlock: { level: 26 },
      grants: [{ kind: 'sense', id: 'over-cap', type: 'darkvision', range: 60 }],
    },
  ])
  const schema = z.object({
    grantGroups: createPersistedGrantGroupsFormSchema(25),
  })

  render(
    <TabbedForm
      schema={schema}
      tabs={[
        { id: 'grants', label: 'Grants', fields: [persistedGrantGroupField(extendedCampaignCtx)] },
      ]}
      defaultValues={{ grantGroups }}
      onSubmit={onSubmit}
      footer={<button type="submit">Save changes</button>}
    />,
  )

  const unlockInput = screen.getByRole('spinbutton', { name: 'Unlock level' })
  expect(unlockInput).toHaveValue(26)

  await user.click(unlockInput)
  await user.tab()
  await user.click(screen.getByRole('button', { name: 'Save changes' }))

  await waitFor(() => {
    expect(screen.getByText(capMessage)).toBeInTheDocument()
  })
  expect(unlockInput).toHaveAttribute('aria-invalid', 'true')
  expect(onSubmit).not.toHaveBeenCalled()
})

it('keeps languageChoice and sense grants on the same persisted group', () => {
  const groups = [
    {
      grants: [
        {
          id: 'choice',
          kind: 'languageChoice' as const,
          choose: 1,
          categories: ['standard' as const],
        },
        { id: 'sense', kind: 'sense' as const, type: 'darkvision' as const, range: 90 },
      ],
    },
  ]
  expect(persistedGrantGroupsFormSchema.parse(groups)).toEqual(groups)
})
