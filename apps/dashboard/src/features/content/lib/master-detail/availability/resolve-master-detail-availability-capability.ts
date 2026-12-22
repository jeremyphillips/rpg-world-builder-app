import type { ResolvedContentCampaignAccess } from '@rpg/contracts'
import type { UseFormGetValues, UseFormSetValue } from 'react-hook-form'

import {
  mapBodyRowAvailableFromForm,
  mapBodyRowAvailableToForm,
} from '../../campaign-access/body-row-availability-form.lib'
import type { ContentFormCtx } from '../../forms/registry/content-form-registry'
import type { FormEmbeddedMasterDetailAccessConfig } from '../embedded/master-detail-access.types'
import type { MasterDetailAvailabilityPresentation } from '../collection-availability/master-detail-availability.types'
import {
  MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY,
  type MasterDetailAvailabilityCapability,
  type MasterDetailAvailabilityCapabilityAccessSettings,
  type MasterDetailAvailabilityCapabilityBoolean,
} from './master-detail-availability-capability.types'
import {
  resolveBooleanAvailabilityRecovery,
  resolveCampaignAccessAvailabilityRecovery,
} from './resolve-master-detail-availability-recovery.lib'

export const MASTER_DETAIL_ROW_AVAILABLE_IN_CAMPAIGN_LABEL = 'Available in campaign'

export const MASTER_DETAIL_ROW_CAMPAIGN_AVAILABILITY_COMMAND_LABEL = 'Campaign availability'

type EmbeddedCapabilityInput = {
  access?: FormEmbeddedMasterDetailAccessConfig
  formCtx?: ContentFormCtx
  presentation?: MasterDetailAvailabilityPresentation
  namePrefix?: string
  usesSpecializedAccessDialog: boolean
  openAccessDialog: () => void
  openAccessDialogForEnable?: () => void
  /** Prefer for render-time reads — avoids RHF getter refs during render. */
  readFieldValue?: (absolutePath: string) => unknown
  getValues: UseFormGetValues<Record<string, unknown>>
  setValue: UseFormSetValue<Record<string, unknown>>
}

export function resolveEmbeddedMasterDetailAvailabilityCapability(
  input: EmbeddedCapabilityInput,
): MasterDetailAvailabilityCapability {
  if (!input.access || !input.presentation || !input.namePrefix) {
    return MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY
  }

  const readField =
    input.readFieldValue ?? ((absolutePath: string) => input.getValues(absolutePath as never))

  if (input.access.kind === 'campaignAccess') {
    const campaignAccessPrefix = `${input.namePrefix}.${input.access.fieldName}`
    const rowValues = readField(campaignAccessPrefix) as Record<string, unknown>
    const parentAccess =
      input.formCtx != null
        ? input.access.resolveParentAccess({ formCtx: input.formCtx })
        : undefined
    const capability = accessSettingsCapability(input.presentation, input.openAccessDialog)
    if (!parentAccess) return capability
    const makeAvailable = () => {
      input.setValue(`${campaignAccessPrefix}.available` as never, true as never, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      })
    }
    return {
      ...capability,
      recovery: resolveCampaignAccessAvailabilityRecovery({
        isAvailable: input.presentation.isAvailable,
        parentAccess,
        rowValues,
        onMakeAvailable: makeAvailable,
        onConfigure: input.openAccessDialogForEnable ?? input.openAccessDialog,
      }),
    }
  }

  if (input.access.kind === 'availability') {
    if (input.usesSpecializedAccessDialog) {
      return accessSettingsCapability(input.presentation, input.openAccessDialog)
    }
    return booleanBodyRowCapability({
      presentation: input.presentation,
      namePrefix: input.namePrefix,
      fieldName: input.access.fieldName,
      readField,
      setValue: input.setValue,
    })
  }

  return MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY
}

export function resolveNestedResourceAvailabilityCapability(input: {
  presentation?: MasterDetailAvailabilityPresentation
  openAccessDialog?: () => void
  openAccessDialogForEnable?: () => void
  parentAccess?: ResolvedContentCampaignAccess
  getRowValues?: () => Record<string, unknown>
  onMakeAvailable?: () => void
}): MasterDetailAvailabilityCapability {
  if (!input.presentation || !input.openAccessDialog) {
    return MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY
  }
  const capability = accessSettingsCapability(input.presentation, input.openAccessDialog)
  if (!input.parentAccess || !input.getRowValues || !input.onMakeAvailable) {
    return capability
  }
  return {
    ...capability,
    recovery: resolveCampaignAccessAvailabilityRecovery({
      isAvailable: input.presentation.isAvailable,
      parentAccess: input.parentAccess,
      rowValues: input.getRowValues(),
      onMakeAvailable: input.onMakeAvailable,
      onConfigure: input.openAccessDialogForEnable ?? input.openAccessDialog,
    }),
  }
}

function accessSettingsCapability(
  presentation: MasterDetailAvailabilityPresentation,
  openAccessDialog: () => void,
): MasterDetailAvailabilityCapabilityAccessSettings {
  return {
    kind: 'access-settings',
    presentation,
    onOpenSettings: openAccessDialog,
  }
}

function booleanBodyRowCapability(input: {
  presentation: MasterDetailAvailabilityPresentation
  namePrefix: string
  fieldName: 'available'
  readField: (absolutePath: string) => unknown
  setValue: UseFormSetValue<Record<string, unknown>>
}): MasterDetailAvailabilityCapabilityBoolean {
  const fieldPath = `${input.namePrefix}.${input.fieldName}` as const
  const raw = input.readField(fieldPath)
  const checked = mapBodyRowAvailableToForm(typeof raw === 'boolean' ? raw : undefined)
  const enable = () => {
    input.setValue(fieldPath, mapBodyRowAvailableFromForm(true) as never, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    })
  }

  return {
    kind: 'boolean',
    presentation: input.presentation,
    checked,
    onCheckedChange: (next) => {
      input.setValue(fieldPath, mapBodyRowAvailableFromForm(next) as never, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      })
    },
    recovery: resolveBooleanAvailabilityRecovery({
      isAvailable: input.presentation.isAvailable,
      onEnable: enable,
    }),
  }
}
