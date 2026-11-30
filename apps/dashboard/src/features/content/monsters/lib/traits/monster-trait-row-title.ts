import type { MonsterBodyDraft } from '@rpg/contracts'

import type {
  MasterDetailRowTitleConfig,
  MasterDetailRowTitleContext,
} from '../../../lib/master-detail/master-detail-row-title'
import { MONSTER_USE_DEFAULT_NAME_LABEL } from '../monster-form-labels'
import {
  monsterCustomTraitFallbacks,
  presetDerivedTitle,
  rowId,
  traitOrdinalLabel,
  templateDerivedName,
} from './monster-trait-editor-title'

type MonsterTraitDraftRow = MonsterBodyDraft['traits'][number]

function isRecord(row: unknown): row is Record<string, unknown> {
  return typeof row === 'object' && row !== null
}

function isTemplateRow(row: unknown): row is { templateId: string; id?: string; config?: unknown } {
  return isRecord(row) && typeof row.templateId === 'string'
}

function isPresetRow(row: unknown): row is { definitionId: string } & Record<string, unknown> {
  return isRecord(row) && typeof row.definitionId === 'string' && !isTemplateRow(row)
}

export function resolveMonsterTraitRowTitleConfig(
  monsterName: string,
): MasterDetailRowTitleConfig<MonsterTraitDraftRow> {
  return {
    resolveRowTitle: (ctx: MasterDetailRowTitleContext<MonsterTraitDraftRow>) => {
      if (isPresetRow(ctx.row)) {
        const row = ctx.row as { definitionId: string } & Record<string, unknown>
        return {
          strategy: 'override',
          field: 'nameOverride',
          resolveDerived: () => presetDerivedTitle(row, monsterName),
          resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
        }
      }
      if (isTemplateRow(ctx.row)) {
        const templateRow = ctx.row as {
          templateId: string
          id?: string
          config?: unknown
          nameOverride?: string
        }
        return {
          strategy: 'override',
          field: 'nameOverride',
          resolveDerived: () => templateDerivedName({ ...templateRow, nameOverride: undefined }),
          resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
        }
      }
      return {
        strategy: 'authored',
        field: 'name',
        resolveFallback: (rowCtx: MasterDetailRowTitleContext<MonsterTraitDraftRow>) => {
          const cleared = rowCtx.rows.map((entry: MonsterTraitDraftRow, entryIndex: number) =>
            entryIndex === rowCtx.index && isRecord(entry) ? { ...entry, name: '' } : entry,
          )
          return (
            monsterCustomTraitFallbacks(cleared, monsterName).get(
              rowId(rowCtx.row, rowCtx.index),
            ) ?? traitOrdinalLabel(rowCtx.index + 1)
          )
        },
      }
    },
  } as unknown as MasterDetailRowTitleConfig<MonsterTraitDraftRow>
}
