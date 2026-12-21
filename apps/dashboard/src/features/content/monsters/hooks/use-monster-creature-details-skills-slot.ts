import { useCallback, useMemo, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import {
  resolveMonsterCreatureTypeComboboxAddRecommendation,
  resolveMonsterCreatureTypeChoiceRecommendation,
  resolveMonsterCreatureTypeSource,
} from '../lib/creature-details/monster-creature-type-recommendations.lib'
import type { MonsterFormValues } from '../lib/form/monster-form-values'
import { useMonsterSkillCatalogSlotData } from './use-monster-skill-catalog-slot-data'

export function useMonsterCreatureDetailsSkillsSlot(ctx: ContentFormCtx) {
  const form = useFormContext<MonsterFormValues>()
  const values = useWatch<MonsterFormValues>() as MonsterFormValues | undefined
  const catalog = useMonsterSkillCatalogSlotData(ctx, values)
  const [addSkillKey, setAddSkillKey] = useState(0)

  const addSkill = useCallback(
    (skillSlug: string) => {
      if (!values?.proficiencies) return
      form.setValue(
        'proficiencies.skills',
        [{ skill: skillSlug, rank: 'proficient' as const }, ...values.proficiencies.skills],
        { shouldDirty: true },
      )
      setAddSkillKey((key) => key + 1)
    },
    [form, values],
  )

  const creatureType = values?.creatureType
  const selectedSkillSlugs = useMemo(
    () => (values?.proficiencies?.skills ?? []).map((row) => row.skill),
    [values?.proficiencies?.skills],
  )

  const { options: skillAddOptions, recommendation: skillRecommendation } = useMemo(() => {
    const source = resolveMonsterCreatureTypeSource(ctx, creatureType)
    if (!source) {
      return { options: catalog.addOptions, recommendation: null }
    }
    const choice = resolveMonsterCreatureTypeChoiceRecommendation({
      ctx,
      creatureTypeId: creatureType,
      field: 'skillRefs',
    })
    const configuredIds = source.recommendations?.skillRefs ?? []
    return resolveMonsterCreatureTypeComboboxAddRecommendation({
      options: catalog.addOptions,
      selectedIds: selectedSkillSlugs,
      choice,
      configuredIds,
      creatureTypeLabel: source.creatureTypeLabel,
      onAdd: addSkill,
    })
  }, [addSkill, catalog.addOptions, creatureType, ctx, selectedSkillSlugs])

  if (!values?.proficiencies) return null

  return {
    form,
    values,
    ctx,
    addSkillKey,
    addSkill,
    skillRecommendation,
    ...catalog,
    addOptions: skillAddOptions,
  }
}

export type MonsterCreatureDetailsSkillsSlotState = NonNullable<
  ReturnType<typeof useMonsterCreatureDetailsSkillsSlot>
>
