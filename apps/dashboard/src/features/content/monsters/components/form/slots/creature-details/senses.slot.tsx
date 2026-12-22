import { useCallback, useMemo, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { getSenseLabel, nounFromTerm, SENSE_SET_ID, SENSE_TERM, type SenseId } from '@rpg/contracts'
import { ComboboxField, JoinedPairFieldForm } from '@rpg/ui'
import { toComboboxFieldOptions } from '@rpg/ui/form'

import { buildLabelDescriptionActiveVocabulary, useVocabularySet } from '@/features/vocabulary'

import { useEntityCardUtilityControlSizes } from '../../../../../lib/entity/surfaces/cards/content/entity-card-utility-field-size.lib'
import { EntityCard } from '@/features/content'
import { senseRangeJoinedPairParts } from '../../../../../lib/forms/fields/content-sense-range-form-fields'
import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import {
  MONSTER_ADD_SENSE_LABEL,
  MONSTER_SPECIAL_SENSE_SUPPORTING_LABEL,
} from '../../../../lib/creature-details/monster-creature-details-form-labels'
import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'
import { MonsterCreatureDetailsRemoveRowButton } from '../../creature-details/slot-parts'
import { appendMonsterSense } from '../../../../lib/creature-details/append-monster-sense.lib'
import {
  resolveMonsterCreatureTypeComboboxAddRecommendation,
  resolveMonsterCreatureTypeChoiceRecommendation,
  resolveMonsterCreatureTypeSource,
} from '../../../../lib/creature-details/monster-creature-type-recommendations.lib'

function MonsterSenseRangeRowTrailing({
  row,
  index,
  label,
  values,
}: {
  row: MonsterFormValues['senses'][number]
  index: number
  label: string
  values: MonsterFormValues
}) {
  const form = useFormContext<MonsterFormValues>()
  const { fieldSize } = useEntityCardUtilityControlSizes()
  const rangeParts = senseRangeJoinedPairParts()

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <JoinedPairFieldForm
        id={`monster-sense-range-${row.type}`}
        label={`${label} range`}
        labelVisibility="srOnly"
        width="auto"
        size={fieldSize}
        chrome={{ variant: 'none' }}
        start={{
          kind: 'select',
          id: `monster-sense-range-${row.type}-amount`,
          value: row.range,
          options: rangeParts.amountOptions,
          digits: rangeParts.digits,
          placeholder: rangeParts.placeholder,
          clearable: true,
          ariaLabel: `${label} range value`,
          onChange: (next) => {
            form.setValue(`senses.${index}.range`, typeof next === 'number' ? next : undefined, {
              shouldDirty: true,
            })
          },
        }}
        end={{
          kind: 'select',
          id: `monster-sense-range-${row.type}-unit`,
          value: rangeParts.unitDefault,
          options: rangeParts.unitOptions,
          sizingLabels: [rangeParts.unitLabel],
          ariaLabel: `${label} range unit`,
          onChange: () => undefined,
        }}
        startOccupant={{
          kind: 'select',
          name: 'amount',
          options: rangeParts.amountOptions,
          digits: rangeParts.digits,
          placeholder: rangeParts.placeholder,
          clearable: true,
          ariaLabel: `${label} range value`,
        }}
        endOccupant={{
          kind: 'select',
          name: 'unit',
          options: rangeParts.unitOptions,
          defaultValue: rangeParts.unitDefault,
          sizingLabels: [rangeParts.unitLabel],
          ariaLabel: `${label} range unit`,
        }}
      />
      <MonsterCreatureDetailsRemoveRowButton
        label={label}
        onRemove={() =>
          form.setValue(
            'senses',
            (values.senses ?? []).filter((entry) => entry.type !== row.type),
            { shouldDirty: true },
          )
        }
      />
    </div>
  )
}

export function MonsterCreatureDetailsSensesSlot({ ctx }: { ctx: ContentFormCtx }) {
  const form = useFormContext<MonsterFormValues>()
  const values = useWatch<MonsterFormValues>() as MonsterFormValues | undefined
  const senseRows = values?.senses ?? []
  const selected = useMemo(() => new Set(senseRows.map((row) => row.type)), [senseRows])
  const senseSetQuery = useVocabularySet(ctx.campaignId, SENSE_SET_ID)
  const senseDescriptions = useMemo(
    () =>
      senseSetQuery.data
        ? buildLabelDescriptionActiveVocabulary(senseSetQuery.data).descriptionById
        : {},
    [senseSetQuery.data],
  )
  const senseOptions = useMemo(
    () =>
      [...(ctx.senseVocabulary?.activeIds ?? [])]
        .filter((id) => !selected.has(id))
        .map((id) => ({
          value: id,
          label: ctx.senseVocabulary?.labelById[id] ?? id,
          description: senseDescriptions[id],
        })),
    [ctx.senseVocabulary, selected, senseDescriptions],
  )
  const [addSenseKey, setAddSenseKey] = useState(0)
  const creatureType = values?.creatureType
  const selectedSenseIds = useMemo(() => senseRows.map((row) => row.type), [senseRows])

  const appendSense = useCallback(
    (senseId: string) => {
      appendMonsterSense(form, values?.senses, senseId)
      setAddSenseKey((key) => key + 1)
    },
    [form, values?.senses],
  )

  const { options: senseOptionsWithRecommendation, recommendation: senseRecommendation } =
    useMemo(() => {
      const source = resolveMonsterCreatureTypeSource(ctx, creatureType)
      if (!source) {
        return { options: senseOptions, recommendation: null }
      }
      const choice = resolveMonsterCreatureTypeChoiceRecommendation({
        ctx,
        creatureTypeId: creatureType,
        field: 'senseIds',
      })
      const configuredIds = source.recommendations?.senseIds ?? []
      return resolveMonsterCreatureTypeComboboxAddRecommendation({
        options: senseOptions,
        selectedIds: selectedSenseIds,
        choice,
        configuredIds,
        creatureTypeLabel: source.creatureTypeLabel,
        onAdd: appendSense,
      })
    }, [appendSense, creatureType, ctx, selectedSenseIds, senseOptions])

  if (!values) return null

  return (
    <div className="flex flex-col gap-2">
      {senseOptionsWithRecommendation.length > 0 ? (
        <ComboboxField
          key={addSenseKey}
          id="monster-add-sense"
          label={MONSTER_ADD_SENSE_LABEL}
          labelVisibility="srOnly"
          options={toComboboxFieldOptions(senseOptionsWithRecommendation)}
          recommendation={senseRecommendation}
          multiple={false}
          enableSearch={false}
          noun={nounFromTerm(SENSE_TERM)}
          closedPlaceholderIntent="add"
          value=""
          onChange={(next) => {
            if (typeof next !== 'string' || !next) return
            appendSense(next)
          }}
        />
      ) : null}
      {(values.senses ?? []).map((row, index) => {
        const label = getSenseLabel(row.type as SenseId)
        return (
          <EntityCard
            density="compact"
            key={row.type}
            entity={{
              heading: label,
              description: MONSTER_SPECIAL_SENSE_SUPPORTING_LABEL,
            }}
            trailing={{
              kind: 'utility',
              content: (
                <MonsterSenseRangeRowTrailing
                  row={row}
                  index={index}
                  label={label}
                  values={values}
                />
              ),
            }}
          />
        )
      })}
    </div>
  )
}
