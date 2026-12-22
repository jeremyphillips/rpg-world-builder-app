import type { UseFormGetValues, UseFormSetValue } from 'react-hook-form'

import type { ContentFormCtx } from '../../forms/registry/content-form-registry'
import type { MasterDetailEditorIdentity } from '../metadata/master-detail-editor-identity.types'
import { resolveEmbeddedMasterDetailAvailabilityCapability } from '../availability/resolve-master-detail-availability-capability'
import type { EmbeddedMasterDetailRow } from './build-embedded-master-detail-rows'
import type { FormEmbeddedMasterDetailAccessConfig } from './master-detail-access.types'
import { buildSelectedMasterDetailIdentity } from './build-selected-master-detail-identity'
import type { EmbeddedListDisplay } from './resolve-embedded-list-display'

type BuildEmbeddedMasterDetailSelectedIdentityInput = {
  access?: FormEmbeddedMasterDetailAccessConfig
  formCtx: ContentFormCtx
  selectedRow: EmbeddedMasterDetailRow
  selectedRowNamePrefix: string
  selectedRowUsesSpecializedAvailabilityDialog: boolean
  liveRows: readonly unknown[]
  listDisplay: EmbeddedListDisplay
  showRowBadges: boolean
  lastAddedFieldId: string | null
  getRowHeaderIssues: (index: number) => readonly { path: string; message: string }[]
  openAccessDialog: () => void
  openAccessDialogForEnable: () => void
  getValues: UseFormGetValues<Record<string, unknown>>
  setValue: UseFormSetValue<Record<string, unknown>>
  readEmbeddedRowField: (absolutePath: string) => unknown
}

export function buildEmbeddedMasterDetailSelectedIdentity(
  input: BuildEmbeddedMasterDetailSelectedIdentityInput,
): MasterDetailEditorIdentity {
  const row = input.liveRows[input.selectedRow.formIndex]
  const availabilityCapability = resolveEmbeddedMasterDetailAvailabilityCapability({
    access: input.access,
    formCtx: input.formCtx,
    presentation: input.access ? input.selectedRow.availability : undefined,
    namePrefix: input.selectedRowNamePrefix,
    usesSpecializedAccessDialog: input.selectedRowUsesSpecializedAvailabilityDialog,
    openAccessDialog: input.openAccessDialog,
    openAccessDialogForEnable: input.openAccessDialogForEnable,
    readFieldValue: input.readEmbeddedRowField,
    getValues: input.getValues,
    setValue: input.setValue,
  })

  return buildSelectedMasterDetailIdentity({
    selectedRow: input.selectedRow,
    row,
    listDisplay: input.listDisplay,
    issueCount: input.showRowBadges ? (input.selectedRow.item.issueCount ?? 0) : 0,
    headerIssues: input.getRowHeaderIssues(input.selectedRow.formIndex),
    availabilityCapability,
    lastAddedFieldId: input.lastAddedFieldId,
  })
}
