import type { z } from 'zod'
import { addCustomRefinementIssue } from '@rpg/contracts'

import { proficiencyGrantValidationMessages } from './proficiency-grant-validation-messages'
import type { TOOL_PROFICIENCY_POOL_SOURCES } from './proficiency-grant-form-schema'

export type ToolProficiencyPoolFormRow = {
  poolSource: (typeof TOOL_PROFICIENCY_POOL_SOURCES)[number]
  poolToolSlugs?: string[]
  poolToolCategories?: string[]
  poolFilteredToolSlugs?: string[]
  toolProficiencyPoolSlugs?: string[]
  toolProficiencyPoolCategories?: string[]
  toolProficiencyPoolFilteredToolSlugs?: string[]
}

type RefineToolPoolFormRowOptions = {
  slugPath: 'poolToolSlugs' | 'toolProficiencyPoolSlugs'
  categoriesPath: 'poolToolCategories' | 'toolProficiencyPoolCategories'
  filteredSlugsPath?: 'poolFilteredToolSlugs' | 'toolProficiencyPoolFilteredToolSlugs'
  skipWhenChooseZero?: boolean
  choose?: number
}

function refineExplicitToolPoolSlugs(
  row: ToolProficiencyPoolFormRow,
  ctx: z.RefinementCtx,
  slugPath: RefineToolPoolFormRowOptions['slugPath'],
): void {
  if (row.poolSource !== 'explicit' || row[slugPath]?.length) return

  addCustomRefinementIssue(ctx, proficiencyGrantValidationMessages.explicitPoolSlugsRequired(), [
    slugPath,
  ])
}

function refineFilteredToolPoolTargets(
  row: ToolProficiencyPoolFormRow,
  ctx: z.RefinementCtx,
  categoriesPath: RefineToolPoolFormRowOptions['categoriesPath'],
  filteredSlugsPath: NonNullable<RefineToolPoolFormRowOptions['filteredSlugsPath']>,
): void {
  if (row.poolSource !== 'filtered') return

  const hasCategories = (row[categoriesPath]?.length ?? 0) > 0
  const hasSlugs = (row[filteredSlugsPath]?.length ?? 0) > 0
  if (hasCategories || hasSlugs) return

  addCustomRefinementIssue(
    ctx,
    proficiencyGrantValidationMessages.filteredPoolCategoriesRequired(),
    [categoriesPath],
  )
}

/** Shared Zod superRefine for tool proficiency pool form rows (grants + character creation). */
export function refineToolProficiencyPoolFormRow(
  row: ToolProficiencyPoolFormRow,
  ctx: z.RefinementCtx,
  options: RefineToolPoolFormRowOptions,
): void {
  if (options.skipWhenChooseZero && (options.choose ?? 0) <= 0) return

  refineExplicitToolPoolSlugs(row, ctx, options.slugPath)

  const filteredSlugsPath = options.filteredSlugsPath ?? 'toolProficiencyPoolFilteredToolSlugs'
  refineFilteredToolPoolTargets(row, ctx, options.categoriesPath, filteredSlugsPath)
}
