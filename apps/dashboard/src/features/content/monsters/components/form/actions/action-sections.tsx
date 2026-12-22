import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  actionsReferencingAction,
  isWeaponEquipment,
  resolveEquipmentInstanceReferenceLabel,
} from '@rpg/contracts'
import { ConfirmDialog } from '@rpg/ui'
import { useFormContext } from 'react-hook-form'

import { EquipmentPickerDrawer } from '@/features/character'

import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import {
  MasterDetailDeleteDialog,
  MasterDetailGrid,
  MasterDetailListPanel,
} from '../../../../components/master-detail'
import { masterDetailItemNounLabel } from '../../../../lib/master-detail/master-detail-constants'
import { countMasterDetailRowsWithIssues } from '../../../../lib/master-detail/master-detail-row-validation'
import { assignMasterDetailSectionLabels } from '../../../../lib/master-detail/metadata/assign-master-detail-section-labels'
import type { EmbeddedMasterDetailRow } from '../../../../lib/master-detail/embedded/build-embedded-master-detail-rows'
import { useEmbeddedMasterDetailRows } from '../../../../lib/master-detail/embedded/use-embedded-master-detail-rows'
import { useMasterDetailCollectionAvailability } from '../../../../lib/master-detail/collection-availability/use-master-detail-collection-availability'
import {
  MONSTER_ACTION_ACQUISITION_GROUPS,
  monsterActionAcquisitionItems,
  parseMonsterActionAcquisitionId,
  type MonsterActionAcquisitionChoice,
} from '../../../lib/actions/acquisition/monster-action-acquisition'
import {
  MONSTER_ACTION_SECTIONS,
  type MonsterActionSection,
} from '../../../lib/actions/references/monster-action-equipment-references'
import { monsterActionRowDisplayTitles } from '../../../lib/actions/list/monster-action-row-display-titles'
import { createMonsterActionRowTitleConfig } from '../../../lib/actions/list/monster-action-row-title'
import { isActionReferenceAcquisitionTarget } from '../../../lib/actions/references/action-reference-acquisition'
import {
  LEGENDARY_ACTION_ACQUISITION_GROUPS,
  legendaryActionAcquisitionItems,
} from '../../../lib/actions/acquisition/monster-legendary-action-acquisition'
import {
  formatMoveReferencedActionBody,
  formatRemoveReferencedActionBody,
  MONSTER_MOVE_REFERENCED_ACTION_HEADLINE,
  MONSTER_REMOVE_REFERENCED_ACTION_HEADLINE,
} from '../../../lib/actions/references/monster-action-reference-copy'
import type { MonsterActionDraftRow } from '../../../lib/actions/draft/monster-action-presets'
import { monsterFormSectionRows } from '../../../lib/actions/sections/monster-action-section-access'
import type { MonsterActionPending } from '../../../hooks/use-monster-action-sections'
import {
  buildMonsterLoadoutPickerItems,
  resolveMonsterFormWeaponGrants,
} from '../../../lib/equipment/loadout/monster-loadout-picker.lib'
import {
  monsterEquipmentCatalog,
  monsterMagicPropertyProvider,
} from '../../../lib/form/monster-form-derivation'
import {
  MONSTER_ACTIONS_HEADING,
  MONSTER_BONUS_ACTIONS_HEADING,
  MONSTER_LEGENDARY_ACTIONS_HEADING,
  MONSTER_REACTIONS_HEADING,
  monsterActionSectionEmptyLabel,
} from '../../../lib/actions/list/monster-action-list-labels'
import {
  MONSTER_ACTION_ITEM_NOUN,
  MONSTER_ADD_LABEL,
  MONSTER_CANCEL_LABEL,
  MONSTER_MOVE_TO_LABEL,
} from '../../../lib/master-detail/monster-master-detail-labels'
import {
  MONSTER_DROP_TRIGGER_CONFIRM,
  formatDropTriggerBody,
} from '../../../lib/equipment/loadout/monster-equipment-notices'
import type { MonsterFormValues } from '../../../lib/form/monster-form-values'
import { monsterActionRowResolveFields } from '../../../lib/master-detail/monster-embedded-validation-fields'
import { useMonsterActionSections } from '../../../hooks/use-monster-action-sections'
import { MonsterActionDetail } from './action-detail'
import { MonsterActionsFamilyRecommendation } from './monster-actions-family-recommendation.client'
import {
  actionAcquisitionSectionRows,
  shapeShiftDisabledReason,
} from '../../../lib/actions/acquisition/monster-action-acquisition-context.lib'

const SECTION_HEADINGS = {
  actions: MONSTER_ACTIONS_HEADING,
  bonusActions: MONSTER_BONUS_ACTIONS_HEADING,
  reactions: MONSTER_REACTIONS_HEADING,
  legendaryActions: MONSTER_LEGENDARY_ACTIONS_HEADING,
} as const satisfies Record<MonsterActionSection, string>

function buildMonsterActionAcquisition({
  section,
  weapons,
  weaponActions,
  allowAddWeapon,
  values,
  ctx,
  onSelect,
}: {
  section: MonsterActionSection
  weapons: readonly { entryId: string; label: string; equipped: boolean }[]
  weaponActions: readonly { id: string; equipmentEntryId?: string }[]
  allowAddWeapon: boolean
  values: MonsterFormValues
  ctx: ContentFormCtx
  onSelect: (section: MonsterActionSection, choice: MonsterActionAcquisitionChoice) => void
}) {
  const options =
    section === 'legendaryActions'
      ? legendaryActionAcquisitionItems(values, ctx)
      : monsterActionAcquisitionItems({
          weapons,
          weaponActions,
          allowAddWeapon,
          section,
          shapeShiftDisabledReason: shapeShiftDisabledReason(values),
          sectionRows: actionAcquisitionSectionRows(values),
          hasReferenceTargets: ((values.actions ?? []) as MonsterActionDraftRow[]).some(
            isActionReferenceAcquisitionTarget,
          ),
          spellCatalogReady: ctx.spellCatalogStatus === 'ready',
        })
  const groupSource =
    section === 'legendaryActions' || section === 'reactions'
      ? [...LEGENDARY_ACTION_ACQUISITION_GROUPS]
      : [...MONSTER_ACTION_ACQUISITION_GROUPS]
  return {
    label: MONSTER_ADD_LABEL,
    groups: groupSource,
    options,
    onSelectItem: (id: string) => {
      const choice = parseMonsterActionAcquisitionId(id)
      if (choice) onSelect(section, choice)
    },
  }
}

function pendingConfirmCopy(pending: MonsterActionPending | null): {
  headline: string
  description: string
} {
  if (pending?.type === 'multiattack-delete') {
    const names = pending.names.join(', ')
    return {
      headline: MONSTER_REMOVE_REFERENCED_ACTION_HEADLINE,
      description: formatRemoveReferencedActionBody(names),
    }
  }
  if (pending?.type === 'multiattack-move') {
    const names = pending.names.join(', ')
    return {
      headline: MONSTER_MOVE_REFERENCED_ACTION_HEADLINE,
      description: formatMoveReferencedActionBody(names),
    }
  }
  return { headline: MONSTER_MOVE_TO_LABEL, description: formatDropTriggerBody() }
}

function equippedWeaponRows(
  values: MonsterFormValues,
  catalog: ReturnType<typeof monsterEquipmentCatalog>,
  provider: ReturnType<typeof monsterMagicPropertyProvider>,
) {
  if (!provider) return []
  return (values.equipment ?? []).flatMap((entry) => {
    const item = catalog.get(entry.equipmentId)
    if (!item || !isWeaponEquipment(item)) return []
    return [
      {
        entryId: entry.entryId,
        equipped: entry.equipped === true,
        label: resolveEquipmentInstanceReferenceLabel(
          entry,
          item,
          provider,
          values.equipment ?? [],
        ),
      },
    ]
  })
}

function sectionTitles(
  values: MonsterFormValues,
  ctx: ContentFormCtx,
  section: MonsterActionSection,
) {
  return monsterActionRowDisplayTitles(
    monsterFormSectionRows(values, section),
    values,
    ctx,
    section,
  )
}

function weaponActionReferences(values: MonsterFormValues) {
  return MONSTER_ACTION_SECTIONS.flatMap((actionSection) =>
    monsterFormSectionRows(values, actionSection).flatMap((action) =>
      action.kind === 'weapon' && action.equipmentEntryId
        ? [{ id: action.id, equipmentEntryId: action.equipmentEntryId }]
        : [],
    ),
  )
}

function useMonsterActionDetailRows(
  ctx: ContentFormCtx,
  sections: ReturnType<typeof useMonsterActionSections>,
  values: MonsterFormValues,
) {
  const makeActionResolver = useCallback(
    (section: MonsterActionSection) =>
      monsterActionRowResolveFields({ ctx, section, readValues: () => values }),
    [ctx, values],
  )
  const actionTitles = sectionTitles(values, ctx, 'actions')
  const bonusTitles = sectionTitles(values, ctx, 'bonusActions')
  const reactionTitles = sectionTitles(values, ctx, 'reactions')
  const legendaryTitles = sectionTitles(values, ctx, 'legendaryActions')
  const shared = {
    formCtx: ctx,
    idPrefix: 'monster-action',
    itemNoun: MONSTER_ACTION_ITEM_NOUN,
    access: { kind: 'availability' as const, fieldName: 'available' as const },
  }
  const actionRowTitle = useMemo(
    () => createMonsterActionRowTitleConfig({ section: 'actions', values, ctx }),
    [ctx, values],
  )
  const bonusRowTitle = useMemo(
    () => createMonsterActionRowTitleConfig({ section: 'bonusActions', values, ctx }),
    [ctx, values],
  )
  const reactionRowTitle = useMemo(
    () => createMonsterActionRowTitleConfig({ section: 'reactions', values, ctx }),
    [ctx, values],
  )
  const legendaryRowTitle = useMemo(
    () => createMonsterActionRowTitleConfig({ section: 'legendaryActions', values, ctx }),
    [ctx, values],
  )
  const actionRows = useEmbeddedMasterDetailRows({
    ...shared,
    itemFields: { resolveItemFields: makeActionResolver('actions') },
    fieldName: 'actions',
    editor: sections.editors.actions,
    rowTitle: actionRowTitle,
  })
  const bonusRows = useEmbeddedMasterDetailRows({
    ...shared,
    itemFields: { resolveItemFields: makeActionResolver('bonusActions') },
    fieldName: 'bonusActions',
    editor: sections.editors.bonusActions,
    rowTitle: bonusRowTitle,
  })
  const reactionRows = useEmbeddedMasterDetailRows({
    ...shared,
    itemFields: { resolveItemFields: makeActionResolver('reactions') },
    fieldName: 'reactions',
    editor: sections.editors.reactions,
    rowTitle: reactionRowTitle,
  })
  const legendaryRows = useEmbeddedMasterDetailRows({
    ...shared,
    itemFields: { resolveItemFields: makeActionResolver('legendaryActions') },
    fieldName: 'legendaryActions.actions',
    editor: sections.editors.legendaryActions,
    rowTitle: legendaryRowTitle,
  })
  return {
    titlesBySection: {
      actions: actionTitles,
      bonusActions: bonusTitles,
      reactions: reactionTitles,
      legendaryActions: legendaryTitles,
    },
    rowsBySection: {
      actions: actionRows,
      bonusActions: bonusRows,
      reactions: reactionRows,
      legendaryActions: legendaryRows,
    },
    actionRows,
  }
}

function mergeLabeledRowMeta(
  rows: ReturnType<typeof useEmbeddedMasterDetailRows>,
  labeledByFieldId: ReadonlyMap<string, EmbeddedMasterDetailRow>,
): ReturnType<typeof useEmbeddedMasterDetailRows> {
  if (!rows.selectedRow || !rows.selectedIdentity) return rows
  const labeled = labeledByFieldId.get(rows.selectedRow.fieldId)
  if (!labeled) return rows
  return {
    ...rows,
    selectedIdentity: { ...rows.selectedIdentity, meta: labeled.item.meta },
  }
}

function buildActionSectionGroups(
  rowsBySection: ReturnType<typeof useMonsterActionDetailRows>['rowsBySection'],
  visibleIds: ReadonlySet<string>,
) {
  return MONSTER_ACTION_SECTIONS.map((section) => ({
    id: section,
    title: SECTION_HEADINGS[section],
    items: rowsBySection[section].allRows
      .filter((row) => visibleIds.has(row.item.id))
      .map((row) => row.item),
  }))
}

function resolveWeaponPickerItems(
  values: MonsterFormValues,
  ctx: ContentFormCtx,
  weaponGrants: ReturnType<typeof resolveMonsterFormWeaponGrants>,
  section: MonsterActionSection | null,
) {
  if (!section) return []
  return buildMonsterLoadoutPickerItems({
    referenceOptions: ctx.options?.equipment?.forReference() ?? [],
    weaponGrants,
    equipment: values.equipment ?? [],
  }).filter((item) => isWeaponEquipment(item.equipment))
}

export function MonsterActionSections({ ctx }: { ctx: ContentFormCtx }) {
  const beforeSelectActionIdRef = useRef<(actionId: string) => void>(() => {})
  const sections = useMonsterActionSections(ctx.entityId, {
    equipmentCatalogStatus: ctx.equipmentCatalogStatus,
    beforeSelectActionId: (actionId) => beforeSelectActionIdRef.current(actionId),
  })
  const { getValues } = useFormContext<MonsterFormValues>()
  const [weaponPickerSection, setWeaponPickerSection] = useState<MonsterActionSection | null>(null)
  const values = sections.values ?? getValues()
  const catalog = monsterEquipmentCatalog(ctx)
  const provider = monsterMagicPropertyProvider(ctx)
  const located = sections.locate(sections.selectedActionId)
  const allowAddWeapon = ctx.equipmentCatalogStatus === 'ready'
  const weapons = equippedWeaponRows(values, catalog, provider)
  const confirmCopy = pendingConfirmCopy(sections.pending)

  const weaponGrants = resolveMonsterFormWeaponGrants(values)
  const pickerItems = resolveWeaponPickerItems(values, ctx, weaponGrants, weaponPickerSection)
  const actionsFamilyAcquisition = useMemo(
    () => ({
      weapons,
      weaponActions: weaponActionReferences(values),
      allowAddWeapon,
      shapeShiftDisabledReason: shapeShiftDisabledReason(values),
      sectionRows: actionAcquisitionSectionRows(values),
      hasReferenceTargets: ((values.actions ?? []) as MonsterActionDraftRow[]).some(
        isActionReferenceAcquisitionTarget,
      ),
      spellCatalogReady: ctx.spellCatalogStatus === 'ready',
    }),
    [allowAddWeapon, ctx.spellCatalogStatus, values, weapons],
  )

  const { titlesBySection, rowsBySection, actionRows } = useMonsterActionDetailRows(
    ctx,
    sections,
    values,
  )
  const availabilityItems = useMemo(
    () =>
      MONSTER_ACTION_SECTIONS.flatMap((section) =>
        rowsBySection[section].allRows.map((row) => row.availability),
      ),
    [rowsBySection],
  )
  const collection = useMasterDetailCollectionAvailability({
    items: availabilityItems,
    selectedId: sections.selectedActionId,
    onSelectedIdChange: sections.selectAction,
    panelVisibilitySession: ctx.entityId
      ? {
          scopeKey: `${ctx.entityId}:monster-actions`,
          resetEpoch: ctx.masterDetailVisibilityResetEpoch ?? 0,
        }
      : undefined,
  })
  const { ensureRowVisibleForSelection } = collection
  useLayoutEffect(() => {
    beforeSelectActionIdRef.current = (actionId) => ensureRowVisibleForSelection(actionId)
  }, [ensureRowVisibleForSelection])
  const visibleIds = useMemo(
    () => new Set(collection.visibleItems.map((item) => item.rowId)),
    [collection.visibleItems],
  )
  const sectionGroups = useMemo(
    () => buildActionSectionGroups(rowsBySection, visibleIds),
    [rowsBySection, visibleIds],
  )
  const visibleFlatRows = useMemo(
    () =>
      MONSTER_ACTION_SECTIONS.flatMap((section) =>
        rowsBySection[section].allRows.filter((row) => visibleIds.has(row.item.id)),
      ),
    [rowsBySection, visibleIds],
  )
  const labeledFlatRows = useMemo(
    () => assignMasterDetailSectionLabels(visibleFlatRows, sectionGroups),
    [sectionGroups, visibleFlatRows],
  )
  const labeledItemById = useMemo(
    () => new Map(labeledFlatRows.map((row) => [row.item.id, row.item])),
    [labeledFlatRows],
  )
  const labeledRowByFieldId = useMemo(
    () => new Map(labeledFlatRows.map((row) => [row.fieldId, row])),
    [labeledFlatRows],
  )
  const invalidItemCount = MONSTER_ACTION_SECTIONS.reduce(
    (count, section) => count + countMasterDetailRowsWithIssues(rowsBySection[section].allRows),
    0,
  )
  const deleteLocated = sections.locate(sections.deleteTargetId)
  const deleteReferences = deleteLocated
    ? actionsReferencingAction(
        [
          ...((values.actions ?? []) as MonsterActionDraftRow[]),
          ...monsterFormSectionRows(values, 'legendaryActions'),
        ],
        deleteLocated.action.id,
      )
    : []
  const deleteNames = deleteReferences
    .map((action) => {
      const section = monsterFormSectionRows(values, 'legendaryActions').some(
        (row) => row.id === action.id,
      )
        ? 'legendaryActions'
        : 'actions'
      return titlesBySection[section].get(action.id) ?? action.name ?? action.id
    })
    .join(', ')
  const deleteDescription =
    deleteReferences.length > 0 ? formatRemoveReferencedActionBody(deleteNames) : undefined

  return (
    <>
      <MasterDetailGrid>
        <MasterDetailListPanel
          ariaLabel={MONSTER_ACTIONS_HEADING}
          itemNoun={MONSTER_ACTION_ITEM_NOUN}
          selectedItemId={collection.isSelectedVisible ? sections.selectedActionId : null}
          onSelectItem={sections.selectAction}
          countSupplement={collection.countSupplement}
          invalidItemCount={invalidItemCount}
          groups={MONSTER_ACTION_SECTIONS.map((section) => ({
            id: section,
            title: SECTION_HEADINGS[section],
            emptyLabel: monsterActionSectionEmptyLabel(section),
            acquisition: buildMonsterActionAcquisition({
              section,
              weapons,
              weaponActions: weaponActionReferences(values),
              allowAddWeapon,
              values,
              ctx,
              onSelect: (target, choice) => {
                if (choice.type === 'add-weapon') {
                  setWeaponPickerSection(target)
                  return
                }
                sections.addAcquisition(target, choice)
              },
            }),
            recommendation:
              section === 'actions' ? (
                <MonsterActionsFamilyRecommendation
                  ctx={ctx}
                  acquisition={actionsFamilyAcquisition}
                  onSelectChoice={(choice) => {
                    if (choice.type === 'add-weapon') return
                    sections.addAcquisition('actions', choice)
                  }}
                />
              ) : undefined,
            items: rowsBySection[section].allRows
              .filter((row) => visibleIds.has(row.item.id))
              .map((row) => labeledItemById.get(row.item.id) ?? row.item),
          }))}
        />
        <MonsterActionDetail
          ctx={ctx}
          sections={sections}
          located={collection.isSelectedVisible ? located : null}
          rows={mergeLabeledRowMeta(
            located ? rowsBySection[located.section] : actionRows,
            labeledRowByFieldId,
          )}
          weapons={weapons}
          weaponActions={weaponActionReferences(values)}
          allowAddWeapon={allowAddWeapon}
        />
      </MasterDetailGrid>
      <MasterDetailDeleteDialog
        open={sections.deleteTargetId !== null}
        itemNoun={masterDetailItemNounLabel(MONSTER_ACTION_ITEM_NOUN)}
        itemName={deleteLocated?.action.name?.trim() || 'Action'}
        description={deleteDescription}
        onOpenChange={(open) => {
          if (!open) sections.cancelDelete()
        }}
        onConfirm={sections.confirmDelete}
      />
      <ConfirmDialog
        open={sections.pending != null}
        onOpenChange={(open) => {
          if (!open) sections.setPending(null)
        }}
        headline={confirmCopy.headline}
        description={confirmCopy.description}
        confirmLabel={MONSTER_DROP_TRIGGER_CONFIRM}
        cancelLabel={MONSTER_CANCEL_LABEL}
        onConfirm={() => sections.confirmPending()}
        onCancel={() => sections.setPending(null)}
      />
      <EquipmentPickerDrawer
        open={weaponPickerSection !== null}
        onOpenChange={(open) => {
          if (!open) setWeaponPickerSection(null)
        }}
        items={pickerItems}
        allowedKinds={['weapon']}
        workflowMode="loadout"
        showCharacterPreview={false}
        armorClassRules={ctx.armorClassRules}
        browseSortContext={{
          proficientWeaponCategories: weaponGrants.categories,
          preferMartialWeaponBrowseOrder: false,
        }}
        onCommitAdd={(item) => {
          if (!weaponPickerSection) return false
          sections.commitEquippedWeapon(weaponPickerSection, item.equipment.id, item.equipment.name)
          setWeaponPickerSection(null)
          return true
        }}
      />
    </>
  )
}
