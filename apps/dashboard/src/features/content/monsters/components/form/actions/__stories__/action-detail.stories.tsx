import type { MonsterLegendaryActionDraft } from '@rpg/contracts'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { FormProvider, useForm } from 'react-hook-form'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import { useMonsterActionSections } from '../../../../hooks/use-monster-action-sections'
import type { MonsterActionDraftRow } from '../../../../lib/actions/draft/monster-action-presets'
import { monsterFormTestValues } from '../../../../lib/form/__tests__/fixtures/monster-form-test-values'
import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'
import { MONSTER_ACTION_ITEM_NOUN } from '../../../../lib/master-detail/monster-master-detail-labels'
import { useEmbeddedMasterDetailRows } from '../../../../../lib/master-detail/embedded/use-embedded-master-detail-rows'
import { createMonsterActionRowTitleConfig } from '../../../../lib/actions/list/monster-action-row-title'
import { MonsterActionDetail } from '../action-detail'

const meta = {
  title: 'Dashboard/Content/Monsters/MonsterActionDetail',
  component: MonsterActionDetail,
} satisfies Meta<typeof MonsterActionDetail>

export default meta

type Story = StoryObj<typeof meta>

const ctx = {
  entityCatalogLayer: 'homebrew',
  equipmentCatalogStatus: 'ready',
  equipmentCatalogById: new Map(),
  damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
} as ContentFormCtx

function Host({
  action,
  section = 'actions',
}: {
  action: MonsterActionDraftRow
  section?: 'actions' | 'legendaryActions'
}) {
  const form = useForm<MonsterFormValues>({
    shouldUnregister: true,
    defaultValues:
      section === 'legendaryActions'
        ? monsterFormTestValues({
            name: 'Legendary detail story',
            actions: [
              {
                id: 'rend',
                kind: 'natural-weapon',
                name: 'Rend',
                mode: 'melee',
                damageType: 'slashing',
              },
            ] as MonsterFormValues['actions'],
            legendaryActions: {
              uses: { normal: 3 },
              actions: [action as MonsterLegendaryActionDraft],
            },
          })
        : monsterFormTestValues({
            name: 'Action detail story',
            actions: [action] as MonsterFormValues['actions'],
          }),
  })
  return (
    <FormProvider {...form}>
      <Detail actionId={action.id} />
    </FormProvider>
  )
}

function Detail({ actionId }: { actionId: string }) {
  const sections = useMonsterActionSections()
  const located = sections.locate(actionId)
  const section = located?.section ?? 'actions'
  const values = sections.values as MonsterFormValues | undefined
  const rows = useEmbeddedMasterDetailRows({
    formCtx: ctx,
    fieldName: section,
    editor: sections.editors[section],
    itemFields: [],
    itemNoun: MONSTER_ACTION_ITEM_NOUN,
    rowTitle: createMonsterActionRowTitleConfig({ section, values, ctx }),
  })
  return (
    <MonsterActionDetail
      ctx={ctx}
      sections={sections}
      located={located}
      rows={rows}
      weapons={[]}
      weaponActions={[]}
      allowAddWeapon={false}
    />
  )
}

const claw: MonsterActionDraftRow = {
  id: 'claw',
  kind: 'natural-weapon',
  name: 'Claw',
  mode: 'melee',
  reach: 5,
  damageType: 'slashing',
  damage: { dice: { count: 1, faces: 6 } },
}

export const Claw: Story = {
  args: {
    ctx,
    sections: undefined as never,
    located: null,
    rows: undefined as never,
    weapons: [],
    weaponActions: [],
    allowAddWeapon: false,
  },
  render: () => <Host action={claw} />,
}

export const LegendaryActions: Story = {
  args: {
    ctx,
    sections: undefined as never,
    located: null,
    rows: undefined as never,
    weapons: [],
    weaponActions: [],
    allowAddWeapon: false,
  },
  render: () => (
    <Host
      section="legendaryActions"
      action={{
        id: 'pounce',
        kind: 'action-reference',
        name: 'Pounce',
        actionIds: ['rend'],
        movement: { allowance: 'half-speed' },
      }}
    />
  ),
}

export const WithDescriptionAndOnHit: Story = {
  args: {
    ctx,
    sections: undefined as never,
    located: null,
    rows: undefined as never,
    weapons: [],
    weaponActions: [],
    allowAddWeapon: false,
  },
  render: () => (
    <Host
      action={{
        ...claw,
        description: '<p>Rakes with both claws.</p>',
        onHit: {
          effects: [
            { kind: 'damage', damageType: 'poison', roll: { dice: { count: 1, faces: 4 } } },
          ],
        },
      }}
    />
  ),
}
