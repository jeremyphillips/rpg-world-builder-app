import type { ReactNode, RefObject } from 'react'
import { FormProvider } from 'react-hook-form'
import { Alert, Button, Text } from '@rpg/ui'
import {
  disableFormItems,
  FormItems,
  FormRhythmStack,
  FormSessionBaselineProvider,
  FormUiProvider,
  useFormBodyUnsaved,
} from '@rpg/ui/form'
import type { ContentCampaignAccessPatch, ResolvedSubclass } from '@rpg/contracts'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { MASTER_DETAIL_ROW_EXCLUDED_EDIT_NOTICE } from '../../../lib/master-detail/availability/master-detail-availability-copy'
import { wrapMasterDetailDetailFields } from '../../../lib/master-detail/detail-body/wrap-master-detail-detail-fields'
import { useSubclassDetailEditor } from '../../hooks/use-subclass-detail-editor'
import type { SubclassFormValues } from '../../lib/subclasses/subclass-form-fields'
import type { SubclassAvailabilityControl } from '../../lib/subclasses/subclass-campaign-access.lib'
import { SubclassStagedCampaignAccessDialog } from './subclass-editor-campaign-access-field'
import { SubclassUsageReferencesSection } from './subclass-usage-references-section'
import { useReportSubclassUnsavedEdits } from '../../hooks/use-subclass-unsaved-edits'

function SubclassLeaveDirtyReporter({ otherSubclassEdits }: { otherSubclassEdits: boolean }) {
  const bodyUnsaved = useFormBodyUnsaved()
  useReportSubclassUnsavedEdits(otherSubclassEdits || bodyUnsaved)
  return null
}

export interface SubclassDetailEditorProps {
  renderShell: (body: ReactNode) => ReactNode
  subclassId: string
  classId: string
  campaignId: string
  entity?: ResolvedSubclass
  defaultValues: SubclassFormValues
  defaultFeatureLevel?: number
  formCtx: ContentFormCtx
  savePending?: boolean
  isBodyDirty?: boolean
  isAccessDirty?: boolean
  isRowCampaignExcluded?: boolean
  rowTitle?: string
  campaignAccessDialogRef: RefObject<HTMLDivElement | null>
  accessDialogEnableIntentRef?: RefObject<boolean>
  availabilityControlRef?: RefObject<SubclassAvailabilityControl | null>
  onAvailabilityControlChange?: () => void
  onValuesChange: (values: SubclassFormValues) => void
  onAvailabilityChange: (subclassId: string, isAvailable: boolean) => void
  onSave: (
    values: SubclassFormValues,
    options?: { campaignAccessDraft?: ContentCampaignAccessPatch | null; accessOnly?: boolean },
  ) => Promise<void>
  otherSubclassEdits?: boolean
}

export function SubclassDetailEditor(props: SubclassDetailEditorProps) {
  const {
    subclassId,
    classId,
    campaignId,
    savePending = false,
    campaignAccessDialogRef,
    accessDialogEnableIntentRef,
    availabilityControlRef,
    rowTitle,
    formCtx,
    isRowCampaignExcluded = false,
  } = props
  const panel = useSubclassDetailEditor({
    ...props,
    campaignId,
    campaignAccessDialogRef,
    accessDialogEnableIntentRef,
    availabilityControlRef,
    rowTitle,
  })

  const { ProducerBoundary } = panel

  const otherSubclassEdits = props.otherSubclassEdits ?? false
  const bodyFields = panel.fields.filter((field) => !('name' in field && field.name === 'name'))
  const detailFields = isRowCampaignExcluded ? disableFormItems(bodyFields) : bodyFields

  const body = (
    <>
      <SubclassStagedCampaignAccessDialog
        dialogRef={campaignAccessDialogRef}
        campaignId={campaignId}
        classId={classId}
        subclassId={subclassId}
        enableIntentRef={accessDialogEnableIntentRef}
        rowTitle={rowTitle}
        formCtx={formCtx}
      />

      <FormRhythmStack>
        {panel.formError ? (
          <Alert variant="destructive" role="alert">
            {panel.formError}
          </Alert>
        ) : null}
        {isRowCampaignExcluded ? (
          <Text as="p" variant="supporting">
            {MASTER_DETAIL_ROW_EXCLUDED_EDIT_NOTICE}
          </Text>
        ) : null}
        <fieldset disabled={isRowCampaignExcluded} className="contents">
          <FormItems
            items={wrapMasterDetailDetailFields(detailFields)}
            idPrefix={`subclass-editor-${subclassId}`}
          />
        </fieldset>
      </FormRhythmStack>
      <SubclassLeaveDirtyReporter otherSubclassEdits={otherSubclassEdits} />

      <SubclassUsageReferencesSection
        campaignId={campaignId}
        classId={classId}
        subclassId={subclassId}
      />

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
        <Button variant="primary" type="button" disabled={savePending} onClick={panel.handleSave}>
          Save subclass
        </Button>
      </div>
    </>
  )

  return (
    <FormProvider {...panel.form}>
      <FormSessionBaselineProvider value={panel.sessionBaseline}>
        <FormUiProvider fields={panel.fields} uiStateKey={`subclass-editor-${subclassId}`}>
          <ProducerBoundary>{props.renderShell(body)}</ProducerBoundary>
        </FormUiProvider>
      </FormSessionBaselineProvider>
    </FormProvider>
  )
}
