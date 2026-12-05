import { MONSTER_ACTION_UNRESOLVED_REFERENCE } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { resolveContentRowIdentity } from '../../../../../facing/resolve-content-row-identity'
import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import { resolveMasterDetailRowTitle } from '../../../../../lib/master-detail/metadata/master-detail-row-title'
import { MONSTER_ACTION_ITEM_NOUN } from '../../../master-detail/monster-master-detail-labels'
import type { MonsterFormValues } from '../../../form/monster-form-values'
import { monsterActionRowDisplayTitles } from '../monster-action-row-display-titles'
import { createMonsterActionRowTitleConfig } from '../monster-action-row-title'
import type { MonsterActionDraftRow } from '../../draft/monster-action-presets'

const ctx = { equipmentCatalogStatus: 'ready' } as ContentFormCtx

function titles(rows: MonsterActionDraftRow[]) {
  return monsterActionRowDisplayTitles(rows, { actions: rows } as MonsterFormValues, ctx)
}

function titlesFor(section: 'reactions' | 'legendaryActions', values: MonsterFormValues) {
  const rows = (values[section] ?? []) as MonsterActionDraftRow[]
  return monsterActionRowDisplayTitles(rows, values, ctx, section)
}

function resolveActionTitle(input: {
  action: MonsterActionDraftRow
  sectionRows: readonly MonsterActionDraftRow[]
  values: MonsterFormValues | undefined
  section?: 'actions' | 'bonusActions' | 'reactions' | 'legendaryActions'
}) {
  const section = input.section ?? 'actions'
  return resolveMasterDetailRowTitle(
    createMonsterActionRowTitleConfig({ section, values: input.values, ctx }),
    {
      row: input.action,
      rows: input.sectionRows,
      index: input.sectionRows.findIndex((row) => row.id === input.action.id),
      fieldId: input.action.id,
      lastAddedFieldId: null,
      itemNoun: MONSTER_ACTION_ITEM_NOUN,
      rowReady: true,
    },
  )
}

describe('monsterActionRowDisplayTitles', () => {
  it('projects unnamed authored actions and keeps stored names', () => {
    const rows = [
      { id: 'named', kind: 'attack', name: 'Attack' },
      { id: 'first', kind: 'attack' },
      { id: 'special', kind: 'custom', name: 'Special Ability 2' },
      { id: 'empty-special', kind: 'custom' },
      { id: 'second', kind: 'attack' },
    ] as MonsterActionDraftRow[]

    expect(titles(rows)).toEqual(
      new Map([
        ['named', 'Attack'],
        ['first', 'Unnamed Action'],
        ['special', 'Special Ability 2'],
        ['empty-special', 'Unnamed Action 2'],
        ['second', 'Unnamed Action 3'],
      ]),
    )
  })

  it('keeps a preset name and exposes the source only for a different override', () => {
    const rows = [
      {
        id: 'bite',
        kind: 'natural-weapon',
        familyId: 'natural-attack',
        recognizedPresetId: 'bite',
      },
      {
        id: 'venom',
        kind: 'natural-weapon',
        familyId: 'natural-attack',
        recognizedPresetId: 'bite',
        name: 'Venomous Bite',
      },
    ] as MonsterActionDraftRow[]
    const values = { actions: rows } as MonsterFormValues

    expect(titles(rows).get('bite')).toBe('Bite')
    expect(titles(rows).get('venom')).toBe('Venomous Bite')
    expect(resolveActionTitle({ action: rows[1]!, sectionRows: rows, values })).toMatchObject({
      displayTitle: 'Venomous Bite',
      sourceName: 'Bite',
      inlineTitle: {
        mode: 'override',
        resetLabel: 'Use default name',
        fallback: 'Bite',
      },
    })
    expect(
      resolveActionTitle({ action: rows[0]!, sectionRows: rows, values }).sourceName,
    ).toBeUndefined()
  })

  it('uses the preset name for breath and Unnamed Action for a blank save', () => {
    const rows = [
      {
        id: 'breath',
        kind: 'save',
        familyId: 'breath-weapon',
        recognizedPresetId: 'fire-breath',
      },
      { id: 'blank', kind: 'save' },
    ] as MonsterActionDraftRow[]
    expect(titles(rows).get('breath')).toBe('Fire Breath')
    expect(titles(rows).get('blank')).toBe('Unnamed Action')
  })

  it('names an action reference from its source without storing that title', () => {
    const antennae = { id: 'antennae', kind: 'natural-weapon', name: 'Antennae' }
    const bite = { id: 'bite', kind: 'natural-weapon', name: 'Bite' }
    const reference = { id: 'reflex', kind: 'action-reference', actionIds: ['antennae'] }
    const values = { actions: [antennae], reactions: [reference] } as MonsterFormValues

    expect(titlesFor('reactions', values).get('reflex')).toBe('Use Antennae')
    expect(reference).not.toHaveProperty('name')
    const unnamedHeader = resolveActionTitle({
      action: reference as MonsterActionDraftRow,
      sectionRows: [reference] as MonsterActionDraftRow[],
      values,
      section: 'reactions',
    })
    expect(unnamedHeader).toMatchObject({
      displayTitle: 'Use Antennae',
      inlineTitle: {
        fallback: 'Use Antennae',
        mode: 'authored',
      },
    })
    expect(unnamedHeader.inlineTitle?.resetLabel).toBeUndefined()
    expect(unnamedHeader.sourceName).toBeUndefined()

    const renamed = { ...antennae, name: 'Feelers' }
    expect(
      titlesFor('reactions', {
        actions: [renamed],
        reactions: [reference],
      } as MonsterFormValues).get('reflex'),
    ).toBe('Use Feelers')
    expect(reference).not.toHaveProperty('name')

    const replaced = { ...reference, actionIds: ['bite'] }
    expect(
      titlesFor('reactions', {
        actions: [antennae, bite],
        reactions: [replaced],
      } as MonsterFormValues).get('reflex'),
    ).toBe('Use Bite')

    const authored = { ...reference, name: 'Reflexive Antennae' }
    expect(
      titlesFor('reactions', {
        actions: [renamed],
        reactions: [authored],
      } as MonsterFormValues).get('reflex'),
    ).toBe('Reflexive Antennae')
    expect(
      resolveActionTitle({
        action: authored as MonsterActionDraftRow,
        sectionRows: [authored] as MonsterActionDraftRow[],
        values: { actions: [renamed], reactions: [authored] } as MonsterFormValues,
        section: 'reactions',
      }),
    ).toMatchObject({
      displayTitle: 'Reflexive Antennae',
      inlineTitle: {
        fallback: 'Use Feelers',
        resetLabel: 'Use default name',
      },
    })
  })

  it('projects unresolved reference for a weapon missing its equipment entry', () => {
    const rows = [
      { id: 'sword', kind: 'weapon', equipmentEntryId: 'missing-entry' },
    ] as MonsterActionDraftRow[]
    const values = { equipment: [] } as unknown as MonsterFormValues
    expect(resolveActionTitle({ action: rows[0]!, sectionRows: rows, values }).displayTitle).toBe(
      MONSTER_ACTION_UNRESOLVED_REFERENCE,
    )
    expect(
      resolveActionTitle({ action: rows[0]!, sectionRows: rows, values }).displayTitle,
    ).not.toBe('Unnamed Action')
  })

  it('binds pending-reference for a weapon row when equipment catalog is not ready', () => {
    const pendingCtx = { equipmentCatalogStatus: 'pending' } as ContentFormCtx
    const row = {
      id: 'longsword',
      kind: 'weapon',
      equipmentEntryId: 'entry-1',
    } as MonsterActionDraftRow
    const binding = resolveContentRowIdentity({
      contentKey: 'monster-actions',
      row,
      index: 0,
      rows: [row],
      itemNoun: MONSTER_ACTION_ITEM_NOUN,
      env: {
        ctx: pendingCtx,
        values: {
          equipment: [{ entryId: 'entry-1', equipmentId: 'srd:longsword' }],
        } as MonsterFormValues,
      },
    })
    expect(binding.identity.source).toBe('pending-reference')
    const values = {
      actions: [row],
      equipment: [{ entryId: 'entry-1', equipmentId: 'srd:longsword' }],
    } as MonsterFormValues
    expect(
      resolveMasterDetailRowTitle(
        createMonsterActionRowTitleConfig({ section: 'actions', values, ctx: pendingCtx }),
        {
          row,
          rows: [row],
          index: 0,
          fieldId: row.id,
          lastAddedFieldId: null,
          itemNoun: MONSTER_ACTION_ITEM_NOUN,
          rowReady: true,
        },
      ).displayTitle,
    ).not.toBe('Unnamed Action')
  })

  it('projects Unnamed Action for untitled standalone spell rows', () => {
    const rows = [
      { id: 'primary', kind: 'spell', profile: 'primary', name: 'Spellcasting', spells: [] },
      { id: 'standalone', kind: 'spell', spells: [] },
    ] as MonsterActionDraftRow[]
    expect(titles(rows).get('primary')).toBe('Spellcasting')
    expect(titles(rows).get('standalone')).toBe('Unnamed Action')
    const bonus = [{ id: 'bonus-spell', kind: 'spell', spells: [] }] as MonsterActionDraftRow[]
    expect(
      monsterActionRowDisplayTitles(
        bonus,
        { bonusActions: bonus } as MonsterFormValues,
        ctx,
        'bonusActions',
      ).get('bonus-spell'),
    ).toBe('Unnamed Action')
  })

  it('keeps the primary Spellcasting name immutable', () => {
    const action = {
      id: 'spellcasting',
      kind: 'spell',
      profile: 'primary',
      name: 'Spellcasting',
    } as MonsterActionDraftRow
    const resolution = resolveActionTitle({
      action,
      sectionRows: [action],
      values: { actions: [action] } as MonsterFormValues,
    })
    expect(resolution).toMatchObject({
      displayTitle: 'Spellcasting',
    })
    expect(resolution.inlineTitle).toBeUndefined()
  })
})
