import { ContentSaveOperationBlocked } from '../../lib/forms/shells/submit/content-form-submit-types.lib'
import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react'
import { useForm } from 'react-hook-form'
import {
  makeResolver,
  useMountCapturedSchemaFormDefaults,
  useSchemaFormBaseline,
} from '@rpg/ui/form'
import { useRunnerFormSubmit } from '@/lib/runner-form-submit.lib'
import {
  ContentFormSubmitSuperseded,
  ContentFormSubmitValidationFailed,
} from '../../lib/forms/shells/submit/content-form-submit-types.lib'
import type { ContentCampaignAccessPatch, ResolvedSubclass } from '@rpg/contracts'
import { DEFAULT_CONTENT_CAMPAIGN_ACCESS } from '@rpg/contracts'

import { openCampaignAvailabilityDialog } from '../../lib/campaign-access/open-campaign-availability-dialog.lib'
import { resolvedToCampaignAccessPatch } from '../../lib/campaign-access/campaign-access-state'
import { useCampaignAccessForm } from '../../lib/campaign-access/campaign-access-form-state'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import {
  buildSubclassFields,
  type SubclassFormValues,
} from '../lib/subclasses/subclass-form-fields'
import { isSubclassFormValuesLike } from '../lib/subclasses/subclass-form-value-snapshot'
import { isDraftSubclassId } from '../lib/subclasses/subclass-editor-constants'
import { evaluateSubclassFormDocument } from '../lib/subclasses/subclass-form-document-evaluate.lib'
import { subclassFormDef } from '../lib/subclasses/subclass-form-values'
import {
  SUBCLASS_CAMPAIGN_ACCESS_FIELD,
  type SubclassAvailabilityControl,
} from '../lib/subclasses/subclass-campaign-access.lib'
import { useSubclassCampaignAccessParticipant } from './use-subclass-campaign-access-participant'

type UseSubclassDetailEditorOptions = {
  subclassId: string
  classId: string
  campaignId: string
  entity?: ResolvedSubclass
  defaultValues: SubclassFormValues
  defaultFeatureLevel?: number
  formCtx: ContentFormCtx
  isBodyDirty?: boolean
  isAccessDirty?: boolean
  campaignAccessDialogRef: RefObject<HTMLDivElement | null>
  accessDialogEnableIntentRef?: RefObject<boolean>
  availabilityControlRef?: RefObject<SubclassAvailabilityControl | null>
  onAvailabilityControlChange?: () => void
  rowTitle?: string
  onValuesChange: (values: SubclassFormValues) => void
  onAvailabilityChange: (subclassId: string, isAvailable: boolean) => void
  onSave: (
    values: SubclassFormValues,
    options?: {
      campaignAccessDraft?: ContentCampaignAccessPatch | null
      accessOnly?: boolean
      overlayBaseline?: Record<string, unknown> | null
    },
  ) => Promise<void>
  overlayBaselineRef?: RefObject<Record<string, unknown> | null>
}

export function useSubclassDetailEditor({
  subclassId,
  classId,
  campaignId,
  entity,
  defaultValues,
  overlayBaselineRef: externalOverlayBaselineRef,
  defaultFeatureLevel,
  formCtx,
  isBodyDirty = false,
  isAccessDirty = false,
  campaignAccessDialogRef,
  accessDialogEnableIntentRef,
  availabilityControlRef,
  onAvailabilityControlChange,
  rowTitle: _rowTitle,
  onValuesChange,
  onAvailabilityChange,
  onSave,
}: UseSubclassDetailEditorOptions) {
  const campaignAccessForm = useCampaignAccessForm()
  const fields = useMemo(
    () => buildSubclassFields(formCtx, { defaultFeatureLevel }),
    [formCtx, defaultFeatureLevel],
  )
  if (!fields[0]) {
    throw new Error('Subclass fields must include a name field.')
  }

  const internalOverlayBaselineRef = useRef<Record<string, unknown> | null>(null)
  const overlayBaselineRef = externalOverlayBaselineRef ?? internalOverlayBaselineRef

  const persistedAccess = entity?.campaignAccess ?? DEFAULT_CONTENT_CAMPAIGN_ACCESS

  useEffect(() => {
    if (entity?.catalogLayer !== 'system') {
      overlayBaselineRef.current = null
      return
    }
    overlayBaselineRef.current = subclassFormDef.normalizeOverlayBody!(
      evaluateSubclassFormDocument(subclassFormDef.toFormValues(entity), formCtx),
      classId,
      {
        entity,
      },
    )
  }, [classId, entity, formCtx, overlayBaselineRef])

  const onSaveRef = useRef(onSave)
  const onValuesChangeRef = useRef(onValuesChange)
  const onAvailabilityChangeRef = useRef(onAvailabilityChange)

  useEffect(() => {
    onSaveRef.current = onSave
  }, [onSave])

  useEffect(() => {
    onValuesChangeRef.current = onValuesChange
  }, [onValuesChange])

  useEffect(() => {
    onAvailabilityChangeRef.current = onAvailabilityChange
  }, [onAvailabilityChange])

  const valuesWithAccess = useMemo(
    (): SubclassFormValues => ({
      ...defaultValues,
      campaignAccess:
        defaultValues.campaignAccess ?? resolvedToCampaignAccessPatch(persistedAccess),
    }),
    [defaultValues, persistedAccess],
  )

  const formDefaults = useMountCapturedSchemaFormDefaults(fields, valuesWithAccess)

  const form = useForm<SubclassFormValues>({
    resolver: makeResolver<SubclassFormValues>(subclassFormDef.schema, fields),
    defaultValues: formDefaults,
    mode: 'onSubmit',
  })

  const sessionBaseline = useSchemaFormBaseline<SubclassFormValues>(form, formDefaults, fields)

  const handlePreviewAvailabilityChange = useCallback(
    (available: boolean) => {
      onAvailabilityChangeRef.current(subclassId, available)
    },
    [subclassId],
  )

  const handleCampaignAccessPersisted = useCallback(
    (access: ResolvedSubclass['campaignAccess']) => {
      onAvailabilityChangeRef.current(subclassId, access.available)
    },
    [subclassId],
  )

  useSubclassCampaignAccessParticipant({
    form,
    campaignId,
    classId,
    subclassId,
    persistedAccess,
    onPersistedChange: handleCampaignAccessPersisted,
    onPreviewAvailabilityChange: handlePreviewAvailabilityChange,
  })

  const openAccessDialog = useCallback(() => {
    openCampaignAvailabilityDialog(campaignAccessDialogRef.current)
  }, [campaignAccessDialogRef])

  const openAccessDialogForEnable = useCallback(() => {
    if (accessDialogEnableIntentRef) {
      accessDialogEnableIntentRef.current = true
    }
    openAccessDialog()
  }, [accessDialogEnableIntentRef, openAccessDialog])

  const makeAvailable = useCallback(() => {
    form.setValue(`${SUBCLASS_CAMPAIGN_ACCESS_FIELD}.available`, true, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    })
  }, [form])

  const getCampaignAccessRowValues = useCallback((): Record<string, unknown> => {
    const value = form.getValues(SUBCLASS_CAMPAIGN_ACCESS_FIELD)
    if (value == null || typeof value !== 'object' || Array.isArray(value)) return {}
    return { ...(value as Record<string, unknown>) }
  }, [form])

  useEffect(() => {
    if (!availabilityControlRef) return
    availabilityControlRef.current = {
      getCampaignAccessRowValues,
      makeAvailable,
      openAccessDialog,
      openAccessDialogForEnable,
    }
    onAvailabilityControlChange?.()
    return () => {
      availabilityControlRef.current = null
      onAvailabilityControlChange?.()
    }
  }, [
    availabilityControlRef,
    getCampaignAccessRowValues,
    makeAvailable,
    onAvailabilityControlChange,
    openAccessDialog,
    openAccessDialogForEnable,
  ])

  useEffect(() => {
    const subscription = form.watch((values) => {
      if (!isSubclassFormValuesLike(values)) return
      onValuesChangeRef.current(values)
    })
    return () => subscription.unsubscribe()
  }, [form])

  const {
    onSubmit: runSubclassSave,
    ProducerBoundary,
    formError,
  } = useRunnerFormSubmit<SubclassFormValues>({
    schema: subclassFormDef.schema,
    resolverFields: fields,
    formId: `subclass-editor-${subclassId}`,
    fallbackMessage: 'Could not save subclass.',
    mountProducerChrome: true,
    persist: async (values) => {
      if (isDraftSubclassId(subclassId)) {
        await onSaveRef.current(values, {
          campaignAccessDraft: values.campaignAccess ?? null,
        })
        return
      }
      await onSaveRef.current(values, { overlayBaseline: overlayBaselineRef.current })
    },
  })

  const handleSave = () => {
    if (isDraftSubclassId(subclassId)) {
      void runSubclassSave(form.getValues(), form).catch((error) => {
        if (
          error instanceof ContentSaveOperationBlocked ||
          error instanceof ContentFormSubmitValidationFailed ||
          error instanceof ContentFormSubmitSuperseded
        ) {
          return
        }
        throw error
      })
      return
    }

    const hasUnsavedEdits = isBodyDirty || isAccessDirty || campaignAccessForm.isDirty
    if (!hasUnsavedEdits) return

    if (isBodyDirty) {
      void runSubclassSave(form.getValues(), form).catch((error) => {
        if (
          error instanceof ContentSaveOperationBlocked ||
          error instanceof ContentFormSubmitValidationFailed ||
          error instanceof ContentFormSubmitSuperseded
        ) {
          return
        }
        throw error
      })
      return
    }

    void onSaveRef.current(form.getValues(), { accessOnly: true })
  }

  return {
    form,
    sessionBaseline,
    fields,
    handleSave,
    ProducerBoundary,
    formError,
  }
}
