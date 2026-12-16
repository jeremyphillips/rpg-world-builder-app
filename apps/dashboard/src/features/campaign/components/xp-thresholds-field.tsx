import { useMemo, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { DEFAULT_SYSTEM_RULESET_ID, resolveXpThresholdsSummary } from '@rpg/contracts'

import { FeatureTableRow } from '@/features/content'
import { TableBuilderModal } from '@/lib/table-builder/ui'
import type { TableBuilderFormValues } from '@/lib/table-builder/domain'

import {
  buildEffectiveMaxLevel,
  buildXpThresholdsDraft,
  buildXpThresholdsHostConfig,
  mapXpThresholdsDraftToOverrides,
  resolveSystemXpEntries,
  type XpThresholdOverrideFormEntry,
} from '../lib/rules/character-configuration/xp-thresholds-field.lib'

type XpThresholdsFormSlice = {
  maxCharacterLevel: number
  extendedProgressionEnabled: boolean
  extendedMaxLevel?: number
  extendedTierName?: string
  xpThresholdOverrides: XpThresholdOverrideFormEntry[]
}

export function XpThresholdsField() {
  const form = useFormContext<XpThresholdsFormSlice>()
  const [modalOpen, setModalOpen] = useState(false)

  const maxCharacterLevel = useWatch({ control: form.control, name: 'maxCharacterLevel' }) ?? 20
  const extendedProgressionEnabled =
    useWatch({ control: form.control, name: 'extendedProgressionEnabled' }) ?? false
  const extendedMaxLevel = useWatch({ control: form.control, name: 'extendedMaxLevel' })
  const extendedTierName = useWatch({ control: form.control, name: 'extendedTierName' })
  const xpThresholdOverrides =
    useWatch({ control: form.control, name: 'xpThresholdOverrides' }) ?? []

  const effectiveMaxLevel = buildEffectiveMaxLevel({
    maxCharacterLevel,
    extendedProgressionEnabled,
    extendedMaxLevel,
  })
  const systemEntries = useMemo(() => resolveSystemXpEntries(DEFAULT_SYSTEM_RULESET_ID), [])

  const summary = useMemo(
    () =>
      resolveXpThresholdsSummary({
        systemEntries,
        overrides: xpThresholdOverrides,
        effectiveMaxLevel,
      }),
    [systemEntries, xpThresholdOverrides, effectiveMaxLevel],
  )

  const hostConfig = useMemo(
    () =>
      buildXpThresholdsHostConfig({
        effectiveMaxLevel,
        systemEntries,
        dormantOverrides: xpThresholdOverrides.filter((entry) => entry.level > effectiveMaxLevel),
        extendedProgressionEnabled,
        maxCharacterLevel,
        extendedTierName: typeof extendedTierName === 'string' ? extendedTierName : undefined,
      }),
    [
      effectiveMaxLevel,
      systemEntries,
      xpThresholdOverrides,
      extendedProgressionEnabled,
      maxCharacterLevel,
      extendedTierName,
    ],
  )

  const initialDraft = useMemo(
    () =>
      buildXpThresholdsDraft({
        effectiveMaxLevel,
        systemEntries,
        overrides: xpThresholdOverrides,
        extendedProgressionEnabled,
        maxCharacterLevel,
        extendedTierName: typeof extendedTierName === 'string' ? extendedTierName : undefined,
      }),
    [
      effectiveMaxLevel,
      systemEntries,
      xpThresholdOverrides,
      extendedProgressionEnabled,
      maxCharacterLevel,
      extendedTierName,
    ],
  )

  function handleSaveDraft(draft: TableBuilderFormValues) {
    const nextOverrides = mapXpThresholdsDraftToOverrides(
      draft,
      systemEntries,
      xpThresholdOverrides,
      effectiveMaxLevel,
    )
    form.setValue('xpThresholdOverrides', nextOverrides, { shouldDirty: true })
  }

  return (
    <>
      <FeatureTableRow
        title={summary.label}
        editLabel="Edit table"
        onEdit={() => setModalOpen(true)}
      />

      <TableBuilderModal
        open={modalOpen}
        mode="edit"
        config={hostConfig}
        initialDraft={initialDraft}
        onOpenChange={setModalOpen}
        onSaveDraft={handleSaveDraft}
      />
    </>
  )
}
