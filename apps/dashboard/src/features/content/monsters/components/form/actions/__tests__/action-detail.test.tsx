/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'
import { pickEquipment } from '@/test/fixtures/pick'

import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import { useEmbeddedMasterDetailRows } from '../../../../../lib/master-detail/embedded/use-embedded-master-detail-rows'
import { useMonsterActionSections } from '../../../../hooks/use-monster-action-sections'
import { MONSTER_ACTION_ITEM_NOUN } from '../../../../lib/master-detail/monster-master-detail-labels'
import type { MonsterActionDraftRow } from '../../../../lib/actions/draft/monster-action-presets'
import { monsterFormTestValues } from '../../../../lib/form/__tests__/fixtures/monster-form-test-values'
import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'
import { createMonsterActionRowTitleConfig } from '../../../../lib/actions/list/monster-action-row-title'
import { monsterFormSectionRowsFieldName } from '../../../../lib/actions/sections/monster-action-section-access'
import { MonsterActionDetail } from '../action-detail'

const shortbow = pickEquipment('shortbow')

function Host({
  action,
  equipped,
  catalogReady,
}: {
  action: MonsterActionDraftRow
  equipped: boolean
  catalogReady: boolean
}) {
  const form = useForm<MonsterFormValues>({
    defaultValues: monsterFormTestValues({
      name: 'Detail test',
      challengeRating: '1',
      abilityScores: { str: 16, dex: 14, con: 13, int: 8, wis: 11, cha: 8 },
      equipment: [{ entryId: 'bow', equipmentId: 'shortbow', quantity: 1, equipped }],
      actions: [action] as MonsterFormValues['actions'],
    }),
  })
  const ctx = {
    entityCatalogLayer: 'homebrew',
    equipmentCatalogStatus: catalogReady ? 'ready' : 'pending',
    equipmentCatalogById: new Map([['shortbow', shortbow]]),
    damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
  } as ContentFormCtx
  return (
    <FormProvider {...form}>
      <Detail ctx={ctx} actionId={action.id} />
    </FormProvider>
  )
}

function Detail({ ctx, actionId }: { ctx: ContentFormCtx; actionId: string }) {
  const sections = useMonsterActionSections()
  const located = sections.locate(actionId)
  const section = located?.section ?? 'actions'
  const values = sections.values
  const rows = useEmbeddedMasterDetailRows({
    formCtx: ctx,
    fieldName: monsterFormSectionRowsFieldName(section),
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

const shot: MonsterActionDraftRow = {
  id: 'shot',
  kind: 'weapon',
  equipmentEntryId: 'bow',
}

describe('MonsterActionDetail advisories', () => {
  it('shows the attack panel and then the unequipped note', () => {
    render(<Host action={shot} equipped={false} catalogReady />)

    const previewPanel = document.querySelector('.ui-panel--subtle')
    const alert = screen.getByText(`${shortbow.name} is not equipped.`)
    expect(previewPanel).toBeTruthy()
    expect(
      previewPanel!.compareDocumentPosition(alert) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(alert.closest('.ui-alert')).toHaveClass('ui-alert--warning')
  })

  it('keeps the unequipped note when the attack profile is unavailable', () => {
    render(<Host action={shot} equipped={false} catalogReady={false} />)

    expect(screen.getByText(`${shortbow.name} is not equipped.`)).toBeInTheDocument()
  })
})
