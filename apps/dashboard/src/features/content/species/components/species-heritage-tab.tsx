import { createSpellCatalogContext } from '@rpg/contracts'
import { useCallback, useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import {
  Button,
  InsetPanel,
  fieldGroupFlexStackClasses,
  emptyStateWellSupportingClasses,
  emptyStateWellTitleLgClasses,
  Text,
} from '@rpg/ui'
import { FormItems } from '@rpg/ui/form'

import { useSpeciesTraitFacingHost } from '../../facing/use-species-trait-facing-host'
import { FormEmbeddedMasterDetailEditor } from '../../components/master-detail'
import { DetailOverflowMenu } from '../../lib/detail/detail-overflow-menu'
import { detailOverflowDeleteAction } from '../../lib/detail/detail-overflow-actions'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { isEmbeddedRowSystemLocked } from '../../lib/master-detail/embedded/is-embedded-row-system-locked'
import { useMasterDetailArray } from '../../lib/master-detail/field-array/use-master-detail-array'
import { useHeritageRemovalFlow } from '../hooks/use-heritage-removal-flow'
import {
  ADD_HERITAGE_OPTION_LABEL,
  HERITAGE_EMPTY_DESCRIPTION,
  HERITAGE_EMPTY_TITLE,
  HERITAGE_GROUP_OVERFLOW_LABEL,
  HERITAGE_OPTIONS_LIST_TITLE,
  HERITAGE_OPTION_MASTER_DETAIL_ITEM_NOUN,
  REMOVE_HERITAGE_GROUP_ACTION,
  SET_UP_HERITAGE_LABEL,
} from '../lib/species-heritage-form-labels'
import { heritageDefaultValues } from '../lib/species-heritage-form-values'
import { heritageScalarFields, type HeritageForm } from '../lib/species-heritage-form-fields'
import { heritageOptionItemFields } from '../lib/species-trait-form-fields'
import { HERITAGE_OPTION_ROW_TITLE } from '../lib/species-trait-row-title'
import { useCampaignAccessForm } from '../../lib/campaign-access/campaign-access-form-state'
import { resolveSpeciesParentCampaignAccess } from '../lib/resolve-species-parent-campaign-access'
import { heritageOptionItemDefaultValues } from '../lib/species-trait-form-values'
import type { MasterDetailItemFieldSections } from '../../lib/master-detail/detail-body/master-detail-item-field-sections.types'

const HERITAGE_FIELD_NAME = 'heritage'
const OPTIONS_FIELD_NAME = 'heritage.options'

export interface SpeciesHeritageTabProps {
  formCtx: ContentFormCtx
}

function HeritageEmptyState({ formCtx }: { formCtx: ContentFormCtx }) {
  const { setValue } = useFormContext()

  return (
    <InsetPanel
      borderStyle="dashed"
      size="lg"
      align="center"
      className="flex flex-col items-center"
    >
      <div className="flex max-w-md flex-col items-center gap-3" role="status">
        <Text as="p" className={emptyStateWellTitleLgClasses}>
          {HERITAGE_EMPTY_TITLE}
        </Text>
        <Text as="p" className={emptyStateWellSupportingClasses}>
          {HERITAGE_EMPTY_DESCRIPTION}
        </Text>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setValue(HERITAGE_FIELD_NAME, heritageDefaultValues(formCtx), { shouldDirty: true })
          }}
        >
          {SET_UP_HERITAGE_LABEL}
        </Button>
      </div>
    </InsetPanel>
  )
}

function HeritageScalarSection({
  formCtx,
  heritage,
  onRemove,
}: {
  formCtx: ContentFormCtx
  heritage: HeritageForm | undefined
  onRemove: () => void
}) {
  const scalarFields = useMemo(() => heritageScalarFields(formCtx), [formCtx])
  const heritageOriginIds =
    formCtx.entityCatalogLayer === 'system' && heritage?.id ? new Set([heritage.id]) : undefined
  const heritageLocked = isEmbeddedRowSystemLocked(
    heritage,
    formCtx.entityCatalogLayer,
    heritageOriginIds,
  )
  const showRemovalAction = formCtx.entityCatalogLayer === 'homebrew' && !heritageLocked

  const { handleRemoveClick, removePending, removeError, dialogs } = useHeritageRemovalFlow({
    campaignId: formCtx.campaignId,
    speciesId: formCtx.entityId,
    heritageName: heritage?.name,
    onRemoved: onRemove,
  })

  return (
    <div className="relative">
      {showRemovalAction ? (
        <div className="absolute right-0 top-0 z-10">
          <DetailOverflowMenu
            triggerLabel={HERITAGE_GROUP_OVERFLOW_LABEL}
            actions={[detailOverflowDeleteAction(REMOVE_HERITAGE_GROUP_ACTION, handleRemoveClick)]}
          />
        </div>
      ) : null}
      <FormItems
        items={scalarFields}
        idPrefix="species-heritage"
        namePrefix={HERITAGE_FIELD_NAME}
      />
      {removeError ? (
        <Text variant="destructive" role="alert">
          {removeError}
        </Text>
      ) : null}
      {removePending ? (
        <Text variant="muted" aria-live="polite">
          Checking whether heritage can be removed…
        </Text>
      ) : null}
      {dialogs}
    </div>
  )
}

function HeritageEditor({ formCtx }: { formCtx: ContentFormCtx }) {
  const { setValue } = useFormContext()
  const { pendingAccess } = useCampaignAccessForm()
  const traitFields = useMemo(() => heritageOptionItemFields(formCtx), [formCtx])
  const makeOptionDefaults = useCallback(
    () => heritageOptionItemDefaultValues(traitFields),
    [traitFields],
  )
  const editor = useMasterDetailArray(OPTIONS_FIELD_NAME, makeOptionDefaults)
  const facing = useSpeciesTraitFacingHost({
    fieldName: OPTIONS_FIELD_NAME,
    selectedIndex: editor.selectedIndex,
    hostId: 'heritage-options',
    spellCatalog: createSpellCatalogContext({
      status: formCtx.spellCatalogStatus ?? 'pending',
      spellsById: formCtx.spellCatalogById,
    }),
  })
  const heritage = useWatch({ name: HERITAGE_FIELD_NAME }) as HeritageForm | undefined
  const resolveParentAccess = useCallback(
    () => resolveSpeciesParentCampaignAccess(pendingAccess),
    [pendingAccess],
  )
  const accessConfig = useMemo(
    () => ({
      kind: 'campaignAccess' as const,
      fieldName: 'campaignAccess' as const,
      resolveParentAccess: () => resolveParentAccess(),
    }),
    [resolveParentAccess],
  )

  const handleRemoveHeritage = useCallback(() => {
    setValue(HERITAGE_FIELD_NAME, undefined, { shouldDirty: true })
    editor.cancelRemove()
  }, [editor, setValue])

  const resolveFieldSections = useCallback(
    (): MasterDetailItemFieldSections => ({
      primary: traitFields,
    }),
    [traitFields],
  )

  return (
    <div className={fieldGroupFlexStackClasses}>
      <HeritageScalarSection
        formCtx={formCtx}
        heritage={heritage}
        onRemove={handleRemoveHeritage}
      />
      <FormEmbeddedMasterDetailEditor
        facing={facing}
        formCtx={formCtx}
        fieldName={OPTIONS_FIELD_NAME}
        itemFields={traitFields}
        itemNoun={HERITAGE_OPTION_MASTER_DETAIL_ITEM_NOUN}
        listTitle={HERITAGE_OPTIONS_LIST_TITLE}
        ariaLabel="Heritage options"
        addLabel={ADD_HERITAGE_OPTION_LABEL}
        idPrefix="species-heritage-option"
        editor={editor}
        rowTitle={HERITAGE_OPTION_ROW_TITLE}
        resolveFieldSections={resolveFieldSections}
        access={accessConfig}
      />
    </div>
  )
}

/**
 * Heritage tab: scalar name/description at the top, master-detail over
 * `heritage.options` below. Empty state offers **Set up heritage**; once present,
 * options use the same trait editor as the Traits tab.
 */
export function SpeciesHeritageTab({ formCtx }: SpeciesHeritageTabProps) {
  const heritage = useWatch({ name: HERITAGE_FIELD_NAME }) as HeritageForm | undefined
  const hasHeritage = heritage != null && typeof heritage === 'object'

  if (!hasHeritage) {
    return <HeritageEmptyState formCtx={formCtx} />
  }

  return <HeritageEditor formCtx={formCtx} />
}
