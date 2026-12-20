import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import {
  contentCampaignAccessPatchSchema,
  getErrorMessage,
  type ContentCampaignAccessPatch,
  type ResolvedContentCampaignAccess,
} from '@rpg/contracts'

import { updateContentCampaignAccess } from '../../lib/campaign-access/campaign-access-api'
import {
  useCampaignAccessParticipantUpdater,
  type CampaignAccessSaveResult,
} from '../../lib/campaign-access/campaign-access-form-state'
import {
  campaignAccessPatchRegistrationKey,
  campaignAccessPatchesEqual,
  campaignAccessResolvedBaselineKey,
  resolvedToCampaignAccessPatch,
} from '../../lib/campaign-access/campaign-access-state'
import type { SubclassFormValues } from '../lib/subclasses/subclass-form-fields'
import { SUBCLASS_CAMPAIGN_ACCESS_FIELD } from '../lib/subclasses/subclass-campaign-access.lib'
import { isDraftSubclassId } from '../lib/subclasses/subclass-editor-constants'

type UseSubclassCampaignAccessParticipantOptions = {
  form: UseFormReturn<SubclassFormValues>
  campaignId: string
  classId: string
  subclassId: string
  persistedAccess: ResolvedContentCampaignAccess
  onPersistedChange: (access: ResolvedContentCampaignAccess) => void
  onPreviewAvailabilityChange: (available: boolean) => void
}

export function useSubclassCampaignAccessParticipant({
  form,
  campaignId,
  classId,
  subclassId,
  persistedAccess,
  onPersistedChange,
  onPreviewAvailabilityChange,
}: UseSubclassCampaignAccessParticipantOptions) {
  const entityIdRef = useRef(subclassId)
  const persistedKey = campaignAccessResolvedBaselineKey(persistedAccess)
  const lastPersistedKey = useRef(persistedKey)
  const [persistedBaseline, setPersistedBaseline] = useState<ContentCampaignAccessPatch>(() =>
    resolvedToCampaignAccessPatch(persistedAccess),
  )
  const [pending, setPending] = useState(false)
  const [persistError, setPersistError] = useState<string | null>(null)

  useEffect(() => {
    entityIdRef.current = subclassId
  }, [subclassId])

  useEffect(() => {
    if (lastPersistedKey.current === persistedKey) return
    lastPersistedKey.current = persistedKey
    const next = resolvedToCampaignAccessPatch(persistedAccess)
    setPersistedBaseline(next)
    form.setValue(SUBCLASS_CAMPAIGN_ACCESS_FIELD, next, { shouldDirty: false })
  }, [persistedKey, persistedAccess, form])

  const watchedAccess = useWatch({
    control: form.control,
    name: SUBCLASS_CAMPAIGN_ACCESS_FIELD,
  }) as ContentCampaignAccessPatch | undefined

  const pendingAccess = (watchedAccess ??
    form.getValues(SUBCLASS_CAMPAIGN_ACCESS_FIELD) ??
    persistedBaseline) as ContentCampaignAccessPatch

  const isDirty = !campaignAccessPatchesEqual(pendingAccess, persistedBaseline)

  useEffect(() => {
    onPreviewAvailabilityChange(pendingAccess.available)
  }, [onPreviewAvailabilityChange, pendingAccess.available])

  const save = useCallback(async (): Promise<CampaignAccessSaveResult> => {
    if (!isDirty) {
      return { status: 'skipped' }
    }

    const parsed = contentCampaignAccessPatchSchema.safeParse(pendingAccess)
    if (!parsed.success) {
      return { status: 'invalid', message: 'Campaign access values are invalid.' }
    }

    if (isDraftSubclassId(entityIdRef.current)) {
      return { status: 'skipped' }
    }

    setPersistError(null)
    setPending(true)
    try {
      const result = await updateContentCampaignAccess(
        campaignId,
        'subclasses',
        entityIdRef.current,
        parsed.data,
        { classId },
      )

      if (result.status === 'blocked') {
        form.setValue(`${SUBCLASS_CAMPAIGN_ACCESS_FIELD}.available`, persistedBaseline.available, {
          shouldDirty: true,
        })
        return { status: 'blocked', blockers: result.blockers }
      }

      const nextPatch = resolvedToCampaignAccessPatch(result.campaignAccess)
      setPersistedBaseline(nextPatch)
      form.setValue(SUBCLASS_CAMPAIGN_ACCESS_FIELD, nextPatch, { shouldDirty: false })
      onPersistedChange(result.campaignAccess)
      return { status: 'updated', campaignAccess: result.campaignAccess }
    } catch (err) {
      const message = getErrorMessage(err, 'Could not update campaign access.')
      setPersistError(message)
      return { status: 'invalid', message }
    } finally {
      setPending(false)
    }
  }, [
    campaignId,
    classId,
    form,
    isDirty,
    onPersistedChange,
    pendingAccess,
    persistedBaseline.available,
  ])

  const reset = useCallback(() => {
    form.setValue(SUBCLASS_CAMPAIGN_ACCESS_FIELD, persistedBaseline, { shouldDirty: false })
    setPersistError(null)
  }, [form, persistedBaseline])

  useCampaignAccessParticipantUpdater(
    useMemo(
      () => ({
        isDirty,
        isPending: pending,
        pendingAccess,
        save,
        reset,
        readPendingAvailable: () => pendingAccess.available,
        readAccessAvailabilityChanged: () =>
          pendingAccess.available !== persistedBaseline.available,
      }),
      [isDirty, pending, pendingAccess, persistedBaseline.available, reset, save],
    ),
  )

  return { persistError, pendingAccessKey: campaignAccessPatchRegistrationKey(pendingAccess) }
}
