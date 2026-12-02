import { useCallback, useMemo } from 'react'
import { useWatch } from 'react-hook-form'
import { listCreatureTraitTemplatesForRuleset } from '@rpg/contracts'

import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import {
  createSaveTraitRow,
  creatureTraitTemplateRow,
} from '../../../../lib/creature-traits/creature-trait-add-menu'
import { FormEmbeddedMasterDetailEditor } from '../../../../components/master-detail/form-embedded-master-detail-editor'
import { masterDetailItemFieldNoun } from '../../../../lib/master-detail/master-detail-constants'
import { useMasterDetailArray } from '../../../../lib/master-detail/use-master-detail-array'
import { createMonsterRowId } from '../../../lib/monster-row-id'
import {
  MONSTER_TRAIT_ACQUISITION_GROUPS,
  monsterTraitAcquisitionDropdownItems,
  parseMonsterTraitAcquisitionId,
} from '../../../lib/traits/monster-trait-acquisition'
import { collectMonsterFormAdvisories } from '../../../lib/monster-form-advisories'
import { MONSTER_ADD_LABEL, MONSTER_TRAITS_HEADING } from '../../../lib/monster-form-labels'
import {
  MONSTER_TRAIT_ITEM_NOUN,
  monsterTraitDetailFields,
} from '../../../lib/traits/monster-trait-form-fields'
import { monsterTraitRowResolveFields } from '../../../lib/monster-master-detail-validation-fields'
import { resolveMonsterTraitRowTitleConfig } from '../../../lib/traits/monster-trait-row-title'
import { useMonsterTraitFacingHost } from '../../../../facing/use-monster-trait-facing-host'
import { defaultCreatureTraitPresetConfig } from '@rpg/contracts'
import { createDraftRowFromAcquisitionId } from '../../../../lib/acquisition'
import type { MonsterFormValues } from '../../../lib/monster-form-values'

export function MonsterTraitsEditor({ ctx }: { ctx: ContentFormCtx }) {
  const values = useWatch<MonsterFormValues>() as MonsterFormValues | undefined
  const traitResolver = useMemo(
    () => ({ resolveItemFields: monsterTraitRowResolveFields({ ctx, readValues: () => values }) }),
    [ctx, values],
  )
  const makeItemDefaults = useCallback(
    () => ({ id: createMonsterRowId(), kind: 'custom' as const, name: '', description: '' }),
    [],
  )
  const editor = useMasterDetailArray('traits', makeItemDefaults)
  const traits = values?.traits
  const monsterName = values?.name
  const templateIds = useMemo(
    () => (ctx.rulesetId ? listCreatureTraitTemplatesForRuleset(ctx.rulesetId, 'monster') : []),
    [ctx.rulesetId],
  )
  const templateIdSet = useMemo(() => new Set<string>(templateIds), [templateIds])
  const items = useMemo(
    () =>
      monsterTraitAcquisitionDropdownItems({
        rulesetId: ctx.rulesetId ?? '',
        traits: traits ?? [],
      }).filter((item) => {
        if (item.kind === 'family') return true
        if (!item.id.startsWith('preset:')) return true
        return !templateIdSet.has(item.id.slice('preset:'.length))
      }),
    [ctx.rulesetId, templateIdSet, traits],
  )
  const advisories = useMemo(
    () => (values ? collectMonsterFormAdvisories(values, new Map()) : []),
    [values],
  )

  const traitRowTitle = useMemo(
    () => resolveMonsterTraitRowTitleConfig(monsterName ?? ''),
    [monsterName],
  )

  const traitDetailFieldsForRow = useCallback(
    (row: unknown, index: number) =>
      monsterTraitDetailFields({
        row,
        advisories,
        rowPath: `traits.${index}`,
        monsterName: monsterName ?? '',
        ctx,
      }),
    [advisories, ctx, monsterName],
  )

  const resolveTraitRowIndex = useCallback(
    (row: unknown) => {
      if (!row || !traits) return editor.selectedIndex ?? 0
      const rowIndex = traits.findIndex(
        (trait) =>
          trait === row ||
          (typeof row === 'object' &&
            row !== null &&
            'id' in row &&
            typeof trait?.id === 'string' &&
            trait.id === (row as { id: string }).id),
      )
      return rowIndex >= 0 ? rowIndex : (editor.selectedIndex ?? 0)
    },
    [editor.selectedIndex, traits],
  )

  const resolveItemFields = useCallback(
    (row: unknown) => traitDetailFieldsForRow(row, resolveTraitRowIndex(row)),
    [resolveTraitRowIndex, traitDetailFieldsForRow],
  )

  const resolveFieldSections = useCallback(
    (row: unknown) => ({
      primary: traitDetailFieldsForRow(row, resolveTraitRowIndex(row)),
    }),
    [resolveTraitRowIndex, traitDetailFieldsForRow],
  )

  const facing = useMonsterTraitFacingHost({
    fieldName: 'traits',
    selectedIndex: editor.selectedIndex,
  })

  return (
    <FormEmbeddedMasterDetailEditor
      editor={editor}
      formCtx={ctx}
      fieldName="traits"
      itemFields={traitResolver}
      resolveItemFields={resolveItemFields}
      resolveFieldSections={resolveFieldSections}
      facing={facing}
      itemNoun={MONSTER_TRAIT_ITEM_NOUN}
      listTitle={MONSTER_TRAITS_HEADING}
      ariaLabel={MONSTER_TRAITS_HEADING}
      addLabel={MONSTER_ADD_LABEL}
      acquisition={{
        label: MONSTER_ADD_LABEL,
        groups: MONSTER_TRAIT_ACQUISITION_GROUPS,
        supportingWrap: true,
        searchNoun: masterDetailItemFieldNoun(MONSTER_TRAIT_ITEM_NOUN),
        items,
        onSelectItem: (id: string) => {
          if (id.startsWith('template:')) {
            const templateId = id.slice('template:'.length)
            editor.appendRow(creatureTraitTemplateRow(templateId, createMonsterRowId()))
            return
          }
          const choice = parseMonsterTraitAcquisitionId(id)
          if (!choice) return
          if (choice.type === 'family') {
            const row = createDraftRowFromAcquisitionId(choice.acquisitionId, createMonsterRowId())
            if (row) {
              const definitionId =
                typeof row.definitionId === 'string'
                  ? row.definitionId
                  : typeof row.familyId === 'string'
                    ? row.familyId
                    : undefined
              const presetDefaults = definitionId
                ? defaultCreatureTraitPresetConfig(definitionId)
                : undefined
              editor.appendRow({
                ...(presetDefaults ?? {}),
                ...row,
              })
            }
            return
          }
          if (choice.type === 'custom') {
            editor.appendRow(makeItemDefaults())
            return
          }
          if (choice.type === 'save') {
            editor.appendRow(createSaveTraitRow(createMonsterRowId()))
            return
          }
          editor.appendRow({
            id: createMonsterRowId(),
            definitionId: choice.presetId,
            ...(defaultCreatureTraitPresetConfig(choice.presetId) ?? {}),
          })
        },
      }}
      idPrefix="monster-trait"
      makeItemDefaults={makeItemDefaults}
      access={{ kind: 'availability', fieldName: 'available' }}
      rowTitle={traitRowTitle}
    />
  )
}
