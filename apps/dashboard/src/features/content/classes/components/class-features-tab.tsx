import { parseSelectNumberInput } from '@rpg/contracts'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  useFormContext,
  useWatch,
  type Control,
  type FieldValues,
  type UseFormReturn,
} from 'react-hook-form'
import { ConfirmDialog } from '@rpg/ui'
import { buildItemDefaultValues, useOptionalFormSessionBaseline } from '@rpg/ui/form'

import { FormEmbeddedMasterDetailEditor } from '../../components/master-detail'
import { campaignRulesFromCtx } from '../../lib/form-options/content-campaign-rules'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { useMasterDetailArray } from '../../lib/master-detail/field-array/use-master-detail-array'
import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from '../lib/class-feature-form-labels'
import {
  classFeatureItemFields,
  resolveClassFeatureFieldSections,
  resolveClassFeatureItemFields,
  type FeatureRowForm,
} from '../lib/class-feature-form-fields'
import { createClassFeatureRowTitleConfig } from '../lib/class-feature-row-title'
import { isSubclassChoiceFeatureRow } from '../lib/class-subclass-choice-features'
import type { ClassFormValues } from '../lib/class-form-fields'
import { CLASS_SPELLCASTING_REMOVE_CONFIRM } from '../lib/class-spellcasting-confirm-copy'
import {
  isSpellcastingGrantingFeatureRow,
  removeSpellcastingFromFormValues,
} from '../lib/class-spellcasting-lifecycle'
import { buildSpellcastingFeatureAvailabilityFormFields } from '../lib/class-spellcasting-feature-availability-form-fields'
import { buildClassFeatureAcquisition } from '../lib/class-feature-acquisition'
import { useClassFeatureFacingHost } from '../../facing/use-class-feature-facing-host'
import {
  getContentFormPersistAcknowledgedResetDocument,
  hasContentFormPersistAcknowledgedResetEpochActive,
} from '../../lib/forms/shells/submit/content-form-persist-baseline-reset.lib'

const FEATURES_FIELD_NAME = 'features'

function readPersistAcknowledgedFeatureLevel(
  acknowledged: Record<string, unknown>,
  featureRow: FeatureRowForm | undefined,
): number | string | undefined {
  if (!featureRow || !Array.isArray(acknowledged.features)) return undefined
  const rowId = featureRow.id
  const match =
    rowId !== undefined
      ? (acknowledged.features as FeatureRowForm[]).find((row) => row.id === rowId)
      : undefined
  return match?.level
}

function shouldSkipLevelNormalizeAfterPersistReset(
  form: UseFormReturn<ClassFormValues>,
  selectedIndex: number,
  selectedLevel: number | string,
): boolean {
  if (!hasContentFormPersistAcknowledgedResetEpochActive(form)) return false
  const acknowledged = getContentFormPersistAcknowledgedResetDocument(form)
  if (!acknowledged) return false
  const liveRow = form.getValues(`${FEATURES_FIELD_NAME}.${selectedIndex}`) as
    | FeatureRowForm
    | undefined
  const acknowledgedLevel = readPersistAcknowledgedFeatureLevel(acknowledged, liveRow)
  if (acknowledgedLevel === undefined) return false
  return String(selectedLevel) === String(acknowledgedLevel)
}

function readSessionBaselineFeatureLevel(
  sessionBaseline: unknown,
  featureRowId: string | undefined,
): number | string | undefined {
  if (!featureRowId || !sessionBaseline || typeof sessionBaseline !== 'object') return undefined
  const features = (sessionBaseline as ClassFormValues).features
  if (!Array.isArray(features)) return undefined
  const match = features.find((row) => row.id === featureRowId)
  return match?.level
}

/** Gates level-driven reorder so reset- or baseline-shaped watch noise does not resort features. */
export function shouldSkipFeatureLevelNormalizeOrder(
  form: UseFormReturn<ClassFormValues>,
  input: {
    sessionBaseline: unknown
    selectedIndex: number
    selectedLevel: number | string
    featureRowId: string
    liveRow?: FeatureRowForm
  },
): boolean {
  if (shouldSkipLevelNormalizeAfterPersistReset(form, input.selectedIndex, input.selectedLevel)) {
    return true
  }
  const levelFieldName =
    `${FEATURES_FIELD_NAME}.${input.selectedIndex}.level` as `features.${number}.level`
  if (!form.getFieldState(levelFieldName).isTouched) {
    return true
  }
  const rowId = input.liveRow?.id ?? input.featureRowId
  const baselineLevel = readSessionBaselineFeatureLevel(input.sessionBaseline, rowId)
  if (baselineLevel !== undefined && String(baselineLevel) === String(input.selectedLevel)) {
    return true
  }
  return false
}

/** True when post-baseline-resync ref level matches live `getValues` for the selected row. */
export function isFeatureLevelNormalizeSettled(
  levelByFieldId: Map<string, number | string>,
  selectedFieldId: string,
  liveLevel: number | string | undefined,
): boolean {
  if (liveLevel === undefined) return false
  const refLevel = levelByFieldId.get(selectedFieldId)
  if (refLevel === undefined) return false
  return String(refLevel) === String(liveLevel)
}

export function compareFeaturesByLevel(left: unknown, right: unknown): number {
  const readLevel = (row: unknown) => {
    const level = parseSelectNumberInput((row as FeatureRowForm | undefined)?.level)
    return level ?? Number.POSITIVE_INFINITY
  }

  return readLevel(left) - readLevel(right)
}

export interface ClassFeaturesTabProps {
  formCtx: ContentFormCtx
}

/** Master-detail editor for the class `features` field array. */
export function ClassFeaturesTab({ formCtx }: ClassFeaturesTabProps) {
  const form = useFormContext<ClassFormValues>()
  const { control, getValues, setValue } = form
  const session = useOptionalFormSessionBaseline(control as unknown as Control<FieldValues>)
  const baselineGeneration = session?.generation ?? 0
  const fields = useMemo(() => classFeatureItemFields(formCtx), [formCtx])
  const campaignRules = campaignRulesFromCtx(formCtx)
  const makeItemDefaults = useCallback(
    () => ({ ...buildItemDefaultValues(fields), available: true }),
    [fields],
  )
  const baseEditor = useMasterDetailArray(FEATURES_FIELD_NAME, makeItemDefaults)
  const [spellcastingRemoveOpen, setSpellcastingRemoveOpen] = useState(false)

  const features = useWatch({ name: FEATURES_FIELD_NAME }) as FeatureRowForm[] | undefined
  const className = useWatch({ name: 'name' }) as string | undefined
  const classSlug = useWatch({ name: 'slug' }) as string | undefined

  const handleRequestRemove = useCallback(
    (index: number) => {
      const row = (features ?? getValues(FEATURES_FIELD_NAME))?.[index]
      if (isSpellcastingGrantingFeatureRow(row)) {
        setSpellcastingRemoveOpen(true)
        return
      }
      baseEditor.requestRemove(index)
    },
    [baseEditor, features, getValues],
  )

  const editor = useMemo(
    () => ({
      ...baseEditor,
      requestRemove: handleRequestRemove,
    }),
    [baseEditor, handleRequestRemove],
  )

  const handleAddFeatureRows = useCallback(
    (rows: FeatureRowForm[]) => {
      for (const row of rows) {
        editor.appendRow(row)
      }
    },
    [editor],
  )

  const previousFieldsLengthRef = useRef(editor.fields.length)
  const levelByFieldIdRef = useRef<Map<string, number | string>>(new Map())
  const lastLevelNormalizeBaselineGenerationRef = useRef(baselineGeneration)
  const levelNormalizeSettleLatchRef = useRef(false)

  const resyncLevelByFieldIdFromLive = useCallback(() => {
    const rows = getValues(FEATURES_FIELD_NAME) as FeatureRowForm[] | undefined
    const map = levelByFieldIdRef.current
    map.clear()
    for (let index = 0; index < editor.fields.length; index += 1) {
      const field = editor.fields[index]
      const level = rows?.[index]?.level
      if (field && level !== undefined) {
        map.set(field.id, level)
      }
    }
  }, [editor.fields, getValues])

  useLayoutEffect(() => {
    if (lastLevelNormalizeBaselineGenerationRef.current === baselineGeneration) return
    levelNormalizeSettleLatchRef.current = true
    resyncLevelByFieldIdFromLive()
    lastLevelNormalizeBaselineGenerationRef.current = baselineGeneration
  }, [baselineGeneration, resyncLevelByFieldIdFromLive])

  const selectedIndex = editor.selectedIndex
  const selectedFieldId = editor.selectedFieldId
  const selectedLevel = useWatch({
    name: `${FEATURES_FIELD_NAME}.${selectedIndex ?? 0}.level`,
  }) as number | string | undefined

  useEffect(() => {
    if (editor.fields.length <= previousFieldsLengthRef.current) {
      previousFieldsLengthRef.current = editor.fields.length
      return
    }

    const addedField = editor.fields[editor.fields.length - 1]
    if (addedField) {
      editor.normalizeOrder(compareFeaturesByLevel, { appendFieldId: addedField.id })
    }
    previousFieldsLengthRef.current = editor.fields.length
  }, [editor, editor.fields])

  useEffect(() => {
    if (selectedIndex === null || !selectedFieldId) return

    const liveLevel = getValues(`${FEATURES_FIELD_NAME}.${selectedIndex}.level`) as
      | number
      | string
      | undefined
    if (liveLevel === undefined) return

    if (levelNormalizeSettleLatchRef.current) {
      if (isFeatureLevelNormalizeSettled(levelByFieldIdRef.current, selectedFieldId, liveLevel)) {
        levelNormalizeSettleLatchRef.current = false
      }
      return
    }

    const previousLevel = levelByFieldIdRef.current.get(selectedFieldId)
    if (previousLevel !== undefined && String(previousLevel) !== String(liveLevel)) {
      const liveRow = form.getValues(`${FEATURES_FIELD_NAME}.${selectedIndex}`) as
        | FeatureRowForm
        | undefined
      if (
        !shouldSkipFeatureLevelNormalizeOrder(form, {
          sessionBaseline: session?.baseline,
          selectedIndex,
          selectedLevel: liveLevel,
          featureRowId: selectedFieldId,
          liveRow,
        })
      ) {
        editor.normalizeOrder(compareFeaturesByLevel, { appendFieldId: selectedFieldId })
      }
    }

    levelByFieldIdRef.current.set(selectedFieldId, liveLevel)
  }, [editor, form, getValues, selectedFieldId, selectedIndex, selectedLevel, session?.baseline])

  const resolveRowReasons = useCallback(
    ({ row }: { row: unknown }) => {
      if (
        isSubclassChoiceFeatureRow(row as FeatureRowForm | undefined) &&
        !campaignRules.subclassing.enabled
      ) {
        return [
          {
            code: 'subclasses-disabled' as const,
            settingId: 'characterCreation.subclasses.enabled' as const,
          },
        ]
      }
      return []
    },
    [campaignRules.subclassing.enabled],
  )

  const resolveAvailabilityFormItems = useCallback(
    ({ row, fieldId, namePrefix }: { row: unknown; fieldId: string; namePrefix: string }) => {
      const featureRow = row as FeatureRowForm | undefined
      if (!isSpellcastingGrantingFeatureRow(featureRow)) return undefined
      return buildSpellcastingFeatureAvailabilityFormFields(fieldId, namePrefix)
    },
    [],
  )

  const rowTitle = useMemo(() => createClassFeatureRowTitleConfig(className ?? ''), [className])

  const resolveItemFields = useCallback(
    (row: unknown) => resolveClassFeatureItemFields(row as FeatureRowForm | undefined, formCtx),
    [formCtx],
  )

  const resolveFieldSections = useCallback(
    (row: unknown) => resolveClassFeatureFieldSections(row as FeatureRowForm | undefined, formCtx),
    [formCtx],
  )

  const facing = useClassFeatureFacingHost({
    formCtx,
    fieldName: FEATURES_FIELD_NAME,
    selectedIndex: editor.selectedIndex,
  })

  const handleConfirmSpellcastingRemove = useCallback(() => {
    const patch = removeSpellcastingFromFormValues(getValues())
    for (const [key, value] of Object.entries(patch)) {
      setValue(key as keyof ClassFormValues, value as ClassFormValues[keyof ClassFormValues], {
        shouldDirty: true,
      })
    }
    baseEditor.cancelRemove()
    setSpellcastingRemoveOpen(false)
  }, [baseEditor, getValues, setValue])

  return (
    <>
      <FormEmbeddedMasterDetailEditor
        formCtx={formCtx}
        fieldName={FEATURES_FIELD_NAME}
        itemFields={fields}
        resolveItemFields={resolveItemFields}
        resolveFieldSections={resolveFieldSections}
        itemNoun={CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN}
        listTitle="Features"
        ariaLabel="Features"
        addLabel="Add feature"
        idPrefix="class-feature"
        editor={editor}
        acquisition={buildClassFeatureAcquisition({
          features,
          classSlug: classSlug ?? '',
          onAddRows: handleAddFeatureRows,
        })}
        rowTitle={rowTitle}
        resolveRowReasons={resolveRowReasons}
        resolveAvailabilityFormItems={resolveAvailabilityFormItems}
        access={{ kind: 'availability', fieldName: 'available' }}
        facing={facing}
      />
      <ConfirmDialog
        open={spellcastingRemoveOpen}
        onOpenChange={setSpellcastingRemoveOpen}
        headline={CLASS_SPELLCASTING_REMOVE_CONFIRM.headline}
        description={CLASS_SPELLCASTING_REMOVE_CONFIRM.description}
        confirmLabel={CLASS_SPELLCASTING_REMOVE_CONFIRM.confirmLabel}
        confirmVariant={CLASS_SPELLCASTING_REMOVE_CONFIRM.confirmVariant}
        onConfirm={handleConfirmSpellcastingRemove}
      />
    </>
  )
}
