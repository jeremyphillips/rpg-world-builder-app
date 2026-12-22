import { useCallback, useMemo, useRef, useState } from 'react'
import { Alert, ConfirmDialog, Text } from '@rpg/ui'

import type { ResolvedSubclass } from '@rpg/contracts'

import { AvailabilityAlert, resolveAvailability } from '@/lib/availability'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { campaignRulesFromCtx } from '../../lib/form-options/content-campaign-rules'
import { CampaignAccessFormProvider } from '../../lib/campaign-access/campaign-access-form-context'
import type { SubclassAvailabilityControl } from '../lib/subclasses/subclass-campaign-access.lib'
import {
  MasterDetailDeleteDialog,
  NestedResourceMasterDetailEditor,
} from '../../components/master-detail'
import { masterDetailItemNounLabel } from '../../lib/master-detail/master-detail-constants'
import { useMasterDetailCollectionAvailability } from '../../lib/master-detail/collection-availability/use-master-detail-collection-availability'
import { useClassSubclassesTabState, useSubclassTabSave } from '../hooks/use-class-subclasses-tab'
import { useSubclassDeleteFlow } from '../hooks/use-subclass-delete-flow'
import type { SubclassEditorState } from '../hooks/use-subclass-editor-state'
import { buildSubclassMasterDetailListItem } from '../lib/subclasses/build-subclass-master-detail-list-item'
import { buildSubclassAvailabilityPresentations } from '../lib/subclasses/subclass-availability.lib'
import { isDraftSubclassId } from '../lib/subclasses/subclass-editor-constants'
import { buildSubclassSelectedIdentity } from '../lib/subclasses/subclass-master-detail.lib'
import { SUBCLASS_MASTER_DETAIL_ITEM_NOUN } from '../lib/subclasses/subclass-form-labels'
import type { SubclassTabGateKind } from '../lib/subclasses/subclass-tab-state.lib'
import {
  SubclassChoiceLevelGate,
  SubclassCreateGate,
  SubclassLoadingGate,
} from './subclasses/class-subclasses-tab-gates'
import { SubclassDetailEditor } from './subclasses/subclass-detail-editor'

export interface ClassSubclassesTabProps {
  campaignId?: string
  classId?: string
  mode?: 'create' | 'edit'
  formCtx?: ContentFormCtx
  /** Test/story override — skips the subclasses query when provided. */
  subclassesOverride?: ResolvedSubclass[]
}

function renderSubclassTabGate(gate: SubclassTabGateKind) {
  switch (gate) {
    case 'create':
      return <SubclassCreateGate />
    case 'choice-level':
      return <SubclassChoiceLevelGate />
    case 'loading':
      return <SubclassLoadingGate />
  }
}

function SubclassesDisabledAlert({
  campaignId,
  formCtx,
}: {
  campaignId: string
  formCtx: ContentFormCtx
}) {
  const campaignRules = campaignRulesFromCtx(formCtx)
  if (campaignRules.subclassing.enabled) return null

  return (
    <AvailabilityAlert
      availability={resolveAvailability([
        {
          code: 'subclasses-disabled',
          settingId: 'characterCreation.subclasses.enabled',
        },
      ])}
      context={{ campaignId }}
    />
  )
}

function ClassSubclassesTabBody({
  campaignId,
  classId,
  formCtx,
  editor,
  defaultFeatureLevel,
}: {
  campaignId: string
  classId: string
  formCtx: ContentFormCtx
  editor: SubclassEditorState
  defaultFeatureLevel: number
}) {
  const {
    handleSave,
    saveError,
    campaignAccessDeferredError,
    savePending,
    isBodyDirty,
    isAccessDirty,
  } = useSubclassTabSave({
    campaignId,
    classId,
    editor,
    rulesetId: formCtx.rulesetId,
  })
  const [switchTargetId, setSwitchTargetId] = useState<string | null>(null)
  const [accessOverrides, setAccessOverrides] = useState<Record<string, boolean>>({})
  const campaignAccessDialogRef = useRef<HTMLDivElement>(null)
  const accessDialogEnableIntentRef = useRef(false)
  const availabilityControlRef = useRef<SubclassAvailabilityControl | null>(null)
  const [availabilityControl, setAvailabilityControl] =
    useState<SubclassAvailabilityControl | null>(null)
  const handleAvailabilityControlChange = useCallback(() => {
    setAvailabilityControl(availabilityControlRef.current)
  }, [])

  const availabilityItems = useMemo(
    () =>
      buildSubclassAvailabilityPresentations(editor.listItems, editor.subclasses, accessOverrides),
    [accessOverrides, editor.listItems, editor.subclasses],
  )

  const panelVisibilitySession = useMemo(
    () =>
      classId
        ? {
            scopeKey: `${classId}:subclasses`,
            resetEpoch: formCtx.masterDetailVisibilityResetEpoch ?? 0,
          }
        : undefined,
    [classId, formCtx.masterDetailVisibilityResetEpoch],
  )

  const { visibleItems, isSelectedVisible, countSupplement } =
    useMasterDetailCollectionAvailability({
      items: availabilityItems,
      selectedId: editor.selectedId,
      onSelectedIdChange: editor.setSelectedId,
      panelVisibilitySession,
    })

  const listItems = useMemo(() => {
    const byId = new Map(editor.listItems.map((item) => [item.id, item]))
    return visibleItems.flatMap((entry) => {
      const item = byId.get(entry.rowId)
      if (!item) return []
      return [
        buildSubclassMasterDetailListItem({
          item,
          isModified: editor.modifiedIds.has(item.id),
          isAvailable: entry.isAvailable,
        }),
      ]
    })
  }, [editor.listItems, editor.modifiedIds, visibleItems])

  const selectedAvailability = useMemo(
    () => availabilityItems.find((item) => item.rowId === editor.selectedId),
    [availabilityItems, editor.selectedId],
  )

  const selectedListItem = useMemo(
    () => editor.listItems.find((item) => item.id === editor.selectedId),
    [editor.listItems, editor.selectedId],
  )

  const selectedIdentity = useMemo(() => {
    return buildSubclassSelectedIdentity({
      selectedId: editor.selectedId,
      selectedValues: editor.selectedValues,
      selectedListItem,
      selectedEntity: editor.selectedEntity,
      selectedAvailability,
      modifiedIds: editor.modifiedIds,
      availabilityControl,
    })
  }, [
    availabilityControl,
    editor.modifiedIds,
    editor.selectedEntity,
    editor.selectedId,
    editor.selectedValues,
    selectedAvailability,
    selectedListItem,
  ])

  const handleAvailabilityChange = useCallback((subclassId: string, isAvailable: boolean) => {
    setAccessOverrides((current) => ({ ...current, [subclassId]: isAvailable }))
  }, [])

  const otherSubclassEdits = useMemo(() => {
    for (const id of editor.modifiedIds) {
      if (id !== editor.selectedId) return true
    }
    return editor.listItems.some(
      (item) => item.catalogLayer === 'unsaved' && item.id !== editor.selectedId,
    )
  }, [editor.listItems, editor.modifiedIds, editor.selectedId])

  const deleteFlow = useSubclassDeleteFlow({
    campaignId,
    classId,
    onDeleted: (subclassId) => {
      editor.removeLocalRow(subclassId)
    },
  })

  const handleDeleteRequest = useCallback(
    (id: string) => {
      const item = editor.listItems.find((entry) => entry.id === id)
      if (!item) return

      if (item.catalogLayer === 'unsaved' || isDraftSubclassId(id)) {
        editor.handleDeleteRequest(id)
        return
      }

      if (item.catalogLayer === 'homebrew') {
        void deleteFlow.handleDeleteClick(id, item.name, item.catalogLayer)
      }
    },
    [deleteFlow, editor],
  )

  const handleSelect = useCallback(
    (id: string) => {
      if (
        editor.selectedId &&
        editor.selectedId !== id &&
        editor.modifiedIds.has(editor.selectedId)
      ) {
        setSwitchTargetId(id)
        return
      }
      editor.setSelectedId(id)
    },
    [editor],
  )

  return (
    <>
      <div className="space-y-6">
        <SubclassesDisabledAlert campaignId={campaignId} formCtx={formCtx} />
        {saveError ? (
          <Text variant="destructive" role="alert">
            {saveError}
          </Text>
        ) : null}
        {campaignAccessDeferredError ? (
          <Text variant="warning" role="status">
            {campaignAccessDeferredError}
          </Text>
        ) : null}

        <NestedResourceMasterDetailEditor
          items={listItems}
          selectedRowId={isSelectedVisible ? editor.selectedId : null}
          onSelectRow={handleSelect}
          onAdd={editor.handleAdd}
          listTitle="Subclasses"
          ariaLabel="Subclasses"
          addLabel="Add subclass"
          itemNoun={SUBCLASS_MASTER_DETAIL_ITEM_NOUN}
          countSupplement={countSupplement}
          selectedIdentity={isSelectedVisible ? selectedIdentity : undefined}
          onDelete={editor.selectedId ? () => handleDeleteRequest(editor.selectedId!) : undefined}
          renderDetail={({ rowId, renderShell }) => {
            const listItem = editor.listItems.find((item) => item.id === rowId)
            if (listItem?.overlayResolveFailure) {
              return renderShell(
                <Alert variant="destructive" role="alert">
                  {listItem.overlayResolveFailure.message}
                </Alert>,
              )
            }
            return editor.selectedValues ? (
              <SubclassDetailEditor
                key={rowId}
                renderShell={renderShell}
                subclassId={rowId}
                classId={classId}
                campaignId={campaignId}
                entity={editor.selectedEntity}
                defaultValues={editor.selectedValues}
                defaultFeatureLevel={defaultFeatureLevel}
                formCtx={formCtx}
                savePending={savePending}
                isBodyDirty={isBodyDirty}
                isAccessDirty={isAccessDirty}
                isRowCampaignExcluded={selectedAvailability?.isAvailable === false}
                rowTitle={selectedListItem?.name}
                campaignAccessDialogRef={campaignAccessDialogRef}
                accessDialogEnableIntentRef={accessDialogEnableIntentRef}
                availabilityControlRef={availabilityControlRef}
                onAvailabilityControlChange={handleAvailabilityControlChange}
                onValuesChange={editor.handleValuesChange}
                onAvailabilityChange={handleAvailabilityChange}
                onSave={handleSave}
                otherSubclassEdits={otherSubclassEdits}
              />
            ) : null
          }}
        />
      </div>

      <ConfirmDialog
        open={switchTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setSwitchTargetId(null)
        }}
        headline="Discard subclass changes?"
        description="This subclass has unsaved changes. Switching rows will lose them."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        confirmVariant="destructive"
        onConfirm={() => {
          const discardedId = editor.selectedId
          if (discardedId) {
            editor.clearEditsFor(discardedId)
            setAccessOverrides(({ [discardedId]: _discarded, ...remaining }) => remaining)
          }
          if (switchTargetId) editor.setSelectedId(switchTargetId)
          setSwitchTargetId(null)
        }}
        onCancel={() => setSwitchTargetId(null)}
      />

      <MasterDetailDeleteDialog
        open={
          editor.deleteTargetId !== null &&
          (editor.deleteTargetItem?.catalogLayer === 'unsaved' ||
            isDraftSubclassId(editor.deleteTargetId))
        }
        itemNoun={masterDetailItemNounLabel(SUBCLASS_MASTER_DETAIL_ITEM_NOUN)}
        itemName={editor.deleteTargetItem?.name ?? 'Unnamed Subclass'}
        onOpenChange={(open) => {
          if (!open) editor.handleDeleteDismiss()
        }}
        onConfirm={editor.handleDeleteConfirmLocal}
      />

      {deleteFlow.dialogs}
    </>
  )
}

export function ClassSubclassesTab(props: ClassSubclassesTabProps) {
  const state = useClassSubclassesTabState(props)

  if (state.kind === 'gate') {
    return renderSubclassTabGate(state.gate)
  }

  return (
    <CampaignAccessFormProvider>
      <ClassSubclassesTabBody
        campaignId={state.campaignId}
        classId={state.classId}
        formCtx={state.formCtx}
        editor={state.editor}
        defaultFeatureLevel={state.defaultFeatureLevel}
      />
    </CampaignAccessFormProvider>
  )
}
