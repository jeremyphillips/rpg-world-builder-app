import type { ReactNode, RefObject } from 'react'
import { useFormContext } from 'react-hook-form'
import { cn, panelVariants } from '@rpg/ui'

import { DetailOverflowMenu } from '../../lib/detail/detail-overflow-menu'
import {
  detailOverflowAvailabilityAction,
  detailOverflowDeleteAction,
  detailOverflowDuplicateAction,
  type DetailOverflowMenuEntry,
} from '../../lib/detail/detail-overflow-actions'
import { projectMasterDetailCaption } from '../../lib/master-detail/metadata/master-detail-item-meta'
import { masterDetailItemNounLabel } from '../../lib/master-detail/master-detail-constants'
import type { MasterDetailItemNounTerm } from '../../lib/master-detail/master-detail-item-noun'
import { MasterDetailEditorEmptyState } from './master-detail-editor-empty-state'
import { MasterDetailEditorStatusRow } from './master-detail-editor-status-row'
import type { MasterDetailEditorIdentity } from '../../lib/master-detail/metadata/master-detail-editor-identity.types'
import type { MasterDetailInlineTitle } from '../../lib/master-detail/metadata/master-detail-inline-title.types'
import { MasterDetailInlineTitleEditor } from './master-detail-inline-title'

export type { MasterDetailEditorIdentity, MasterDetailInlineTitle }

export interface MasterDetailEditorShellProps {
  itemNoun: MasterDetailItemNounTerm
  selectedIdentity?: MasterDetailEditorIdentity
  /** RHF prefix for the selected row, required when `inlineTitle` is set. */
  namePrefix?: string
  onDelete?: () => void
  /** Copies the selected row as a new homebrew row. */
  onDuplicate?: () => void
  /** Extra overflow entries, rendered after availability and duplicate. */
  overflowActions?: readonly DetailOverflowMenuEntry[]
  bodyRef?: RefObject<HTMLDivElement | null>
  /** RHF field id for the selected row; required when `inlineTitle` is set. */
  selectedFieldId?: string
  onAcquisitionEditApplied?: (fieldId: string) => void
  children?: ReactNode
}

function MasterDetailEditorIdentityChrome({
  identity,
  itemNoun,
  onDelete,
  onDuplicate,
  overflowActions,
  nameActions,
  title,
}: {
  identity: MasterDetailEditorIdentity
  itemNoun: MasterDetailItemNounTerm
  onDelete?: () => void
  onDuplicate?: () => void
  overflowActions?: readonly DetailOverflowMenuEntry[]
  nameActions?: readonly DetailOverflowMenuEntry[]
  title: ReactNode
}) {
  const metaLine = identity.meta
    ? projectMasterDetailCaption(identity.meta, identity.sourceName).detailCaption
    : undefined
  const deletable = identity.deletable !== false && Boolean(onDelete)
  const itemNounLabel = masterDetailItemNounLabel(itemNoun)
  const leadingActions: DetailOverflowMenuEntry[] = [
    ...(nameActions ?? []),
    ...(identity.onAvailabilityChange
      ? [detailOverflowAvailabilityAction(identity.onAvailabilityChange)]
      : []),
    ...(onDuplicate
      ? [detailOverflowDuplicateAction(`Duplicate ${itemNounLabel}`, onDuplicate)]
      : []),
    ...(overflowActions ?? []),
  ]
  const menuActions: DetailOverflowMenuEntry[] = [
    ...leadingActions,
    ...(deletable && onDelete
      ? [
          {
            ...detailOverflowDeleteAction(`Delete ${itemNounLabel}`, onDelete),
            separatorBefore: leadingActions.length > 0,
          },
        ]
      : []),
  ]

  return (
    <div className="flex items-start justify-between gap-3 border-b ui-border--subtle px-4 py-3">
      <div className="min-w-0 flex-1 space-y-0.5">
        {title}
        {metaLine ? <div className="truncate text-style-caption">{metaLine}</div> : null}
        <MasterDetailEditorStatusRow
          availability={identity.availability}
          onAvailabilityChange={identity.onAvailabilityChange}
          issueCount={identity.issueCount}
          headerIssues={identity.headerIssues}
        />
      </div>
      {menuActions.length > 0 ? (
        <DetailOverflowMenu triggerLabel={`Actions for ${identity.title}`} actions={menuActions} />
      ) : null}
    </div>
  )
}

function MasterDetailEditableIdentityHeader({
  identity,
  namePrefix,
  inlineTitle,
  selectedFieldId,
  onAcquisitionEditApplied,
  itemNoun,
  onDelete,
  onDuplicate,
  overflowActions,
}: {
  identity: MasterDetailEditorIdentity
  namePrefix: string
  inlineTitle: MasterDetailInlineTitle
  selectedFieldId: string
  onAcquisitionEditApplied?: (fieldId: string) => void
  itemNoun: MasterDetailItemNounTerm
  onDelete?: () => void
  onDuplicate?: () => void
  overflowActions?: readonly DetailOverflowMenuEntry[]
}) {
  const { getValues, setValue } = useFormContext()
  const parentPath = namePrefix
  const resetAction = inlineTitle.resetLabel
    ? {
        id: 'use-default-name',
        label: inlineTitle.resetLabel,
        onSelect: () => {
          const path = `${namePrefix}.${inlineTitle.field}`
          const fieldParentPath = path.slice(0, path.lastIndexOf('.'))
          const parent = getValues(fieldParentPath)
          if (parent && typeof parent === 'object' && !Array.isArray(parent)) {
            const copy = { ...(parent as Record<string, unknown>) }
            delete copy[inlineTitle.field]
            setValue(fieldParentPath, copy, {
              shouldDirty: true,
              shouldTouch: true,
              shouldValidate: true,
            })
            return
          }
          setValue(path, undefined, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
          })
        },
      }
    : undefined
  const detachAction = inlineTitle.detachLabel
    ? {
        id: 'use-family-name',
        label: inlineTitle.detachLabel,
        onSelect: () => {
          const parent = getValues(parentPath)
          if (parent && typeof parent === 'object' && !Array.isArray(parent)) {
            const copy = { ...(parent as Record<string, unknown>) }
            delete copy.recognizedPresetId
            setValue(parentPath, copy, {
              shouldDirty: true,
              shouldTouch: true,
              shouldValidate: true,
            })
          }
        },
      }
    : undefined
  const nameActions: DetailOverflowMenuEntry[] = [detachAction, resetAction].filter(
    (action): action is NonNullable<typeof detachAction> => action !== undefined,
  )

  return (
    <MasterDetailEditorIdentityChrome
      identity={identity}
      itemNoun={itemNoun}
      onDelete={onDelete}
      onDuplicate={onDuplicate}
      overflowActions={overflowActions}
      nameActions={nameActions}
      title={
        <MasterDetailInlineTitleEditor
          key={selectedFieldId}
          namePrefix={namePrefix}
          titleInputId={selectedFieldId}
          title={inlineTitle}
          selectedFieldId={selectedFieldId}
          onAcquisitionEditApplied={onAcquisitionEditApplied}
        />
      }
    />
  )
}

function MasterDetailEditorIdentityHeader({
  identity,
  namePrefix,
  selectedFieldId,
  onAcquisitionEditApplied,
  itemNoun,
  onDelete,
  onDuplicate,
  overflowActions,
}: {
  identity: MasterDetailEditorIdentity
  namePrefix?: string
  selectedFieldId?: string
  onAcquisitionEditApplied?: (fieldId: string) => void
  itemNoun: MasterDetailItemNounTerm
  onDelete?: () => void
  onDuplicate?: () => void
  overflowActions?: readonly DetailOverflowMenuEntry[]
}) {
  if (identity.inlineTitle && namePrefix && selectedFieldId) {
    return (
      <MasterDetailEditableIdentityHeader
        identity={identity}
        namePrefix={namePrefix}
        inlineTitle={identity.inlineTitle}
        selectedFieldId={selectedFieldId}
        onAcquisitionEditApplied={onAcquisitionEditApplied}
        itemNoun={itemNoun}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        overflowActions={overflowActions}
      />
    )
  }

  return (
    <MasterDetailEditorIdentityChrome
      identity={identity}
      itemNoun={itemNoun}
      onDelete={onDelete}
      onDuplicate={onDuplicate}
      overflowActions={overflowActions}
      title={<div className="truncate text-lg font-medium text-foreground">{identity.title}</div>}
    />
  )
}

/**
 * Bordered detail rail shell: identity header with overflow delete, and a body slot.
 * Renders the shared empty state when nothing is selected.
 */
export function MasterDetailEditorShell({
  itemNoun,
  selectedIdentity,
  namePrefix,
  selectedFieldId,
  onAcquisitionEditApplied,
  onDelete,
  onDuplicate,
  overflowActions,
  bodyRef,
  children,
}: MasterDetailEditorShellProps) {
  const hasSelectedRow = Boolean(selectedIdentity)

  return (
    <div
      className={
        hasSelectedRow
          ? cn(
              panelVariants({ tone: 'quiet', density: 'comfortable', bleed: true }),
              'self-start overflow-hidden text-foreground md:col-span-2',
            )
          : 'flex min-h-48 flex-col self-start bg-transparent md:col-span-2'
      }
    >
      {hasSelectedRow && selectedIdentity ? (
        <>
          <MasterDetailEditorIdentityHeader
            identity={selectedIdentity}
            namePrefix={namePrefix}
            selectedFieldId={selectedFieldId}
            onAcquisitionEditApplied={onAcquisitionEditApplied}
            itemNoun={itemNoun}
            onDelete={onDelete}
            onDuplicate={onDuplicate}
            overflowActions={overflowActions}
          />
          <div ref={bodyRef} className="px-4 py-4">
            {children}
          </div>
        </>
      ) : (
        <MasterDetailEditorEmptyState itemNoun={itemNoun} />
      )}
    </div>
  )
}
