import { useMemo } from 'react'
import type { SkillProficiency } from '@rpg/contracts'

import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { deriveMonsterFormDraft } from '../lib/form/monster-form-derivation'
import type { MonsterFormValues } from '../lib/form/monster-form-values'

function visibleMonsterSkillProficiencies(ctx: ContentFormCtx): SkillProficiency[] {
  if (ctx.skillCatalogStatus !== 'ready' || !ctx.skillCatalogBySlug) return []
  return [...ctx.skillCatalogBySlug.values()]
}

export function useMonsterSkillCatalogSlotData(
  ctx: ContentFormCtx,
  values: MonsterFormValues | undefined,
) {
  const skillsReady = ctx.skillCatalogStatus === 'ready'
  const skillOptions = visibleMonsterSkillProficiencies(ctx)
  const skillBySlug = ctx.skillCatalogBySlug
  const skillRows = values?.proficiencies?.skills ?? []
  const selected = useMemo(() => new Set(skillRows.map((row) => row.skill)), [skillRows])

  const derived = skillsReady && values ? deriveMonsterFormDraft(values, ctx) : null
  const proficiencyBonus =
    derived?.challenge.status === 'resolved' ? derived.challenge.value.proficiencyBonus : undefined

  const addOptions = useMemo(
    () =>
      skillOptions
        .filter((skill) => !selected.has(skill.slug))
        .map((skill) => ({
          value: skill.slug,
          label: skill.name,
          description: skill.description,
        })),
    [skillOptions, selected],
  )

  const passivePerception =
    skillsReady && derived?.passivePerception.status === 'resolved'
      ? derived.passivePerception.value
      : undefined

  return {
    skillsReady,
    skillOptions,
    skillBySlug,
    derived,
    proficiencyBonus,
    addOptions,
    passivePerception,
  }
}
