import type { MonsterBodyDraft } from '@rpg/contracts'

import type { MasterDetailRowTitleConfig } from '../../../lib/master-detail/master-detail-row-title'
import {
  monsterCustomTraitFallbacks,
  monsterTraitResolvedTitle,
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

function isPresetRow(row: unknown): row is { preset: string } & Record<string, unknown> {
  return isRecord(row) && typeof row.preset === 'string' && !isTemplateRow(row)
}

export function resolveMonsterTraitRowTitleConfig(
  monsterName: string,
): MasterDetailRowTitleConfig<MonsterTraitDraftRow> {
  return {
    resolveRowTitle: (ctx) => {
      if (isPresetRow(ctx.row)) {
        return {
          strategy: 'readonly',
          resolveTitle: () => monsterTraitResolvedTitle(ctx.row, monsterName),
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
          strategy: 'readonly',
          resolveTitle: () => templateDerivedName(templateRow),
        }
      }
      return {
        strategy: 'authored',
        field: 'name',
        resolveFallback: (rowCtx) => {
          const cleared = rowCtx.rows.map((entry, entryIndex) =>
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
  } as MasterDetailRowTitleConfig<MonsterTraitDraftRow>
}
