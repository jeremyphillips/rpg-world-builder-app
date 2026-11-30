import type { MasterDetailInlineTitle } from './master-detail-inline-title.types'
import type { MasterDetailItemMeta } from './master-detail-item-meta'
import type { MasterDetailItemNounTerm } from './master-detail-item-noun'
import type { ContentRowIdentityBinding } from '../../facing/content-row-identity.types'
import {
  resolveContentRowIdentity,
  type ContentRowIdentityEnv,
} from '../../facing/resolve-content-row-identity'
import type { ContentRowIdentityKey } from '../../facing/content-row-identity.types'

export type MasterDetailListMetaInput = Pick<
  MasterDetailItemMeta,
  'eyebrow' | 'kindLabel' | 'summary'
>

export type MasterDetailRowTitleContext<TRow> = {
  row: TRow
  index: number
  fieldId: string
  rows: readonly TRow[]
  itemNoun: MasterDetailItemNounTerm
  lastAddedFieldId: string | null
  /** False while the field-array slot has no materialized row object (e.g. watch lag). */
  rowReady: boolean
}

export type MasterDetailRowTitleConfig<_TRow = unknown> = {
  contentKey: ContentRowIdentityKey
  env: ContentRowIdentityEnv
}

export type MasterDetailTitleResolution = {
  /** Single display string for list row title and static header. */
  displayTitle: string
  inlineTitle?: MasterDetailInlineTitle
  sourceName?: string
}

function storedTrim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function readStoredField(row: unknown, field: 'name' | 'nameOverride'): unknown {
  if (row == null || typeof row !== 'object') return undefined
  return (row as Record<string, unknown>)[field]
}

function bindingForRow<TRow>(
  config: MasterDetailRowTitleConfig,
  ctx: MasterDetailRowTitleContext<TRow>,
): ContentRowIdentityBinding {
  const row = ctx.rowReady ? ctx.row : ({} as TRow)
  return resolveContentRowIdentity({
    contentKey: config.contentKey,
    row,
    index: ctx.index,
    rows: ctx.rows,
    itemNoun: ctx.itemNoun,
    env: config.env,
  })
}

/** Authoritative title + inline header binding for one master-detail row. */
export function resolveMasterDetailRowTitle<TRow>(
  config: MasterDetailRowTitleConfig,
  ctx: MasterDetailRowTitleContext<TRow>,
): MasterDetailTitleResolution {
  const binding = bindingForRow(config, ctx)
  const displayTitle = binding.identity.name

  if (!binding.editField) {
    return { displayTitle }
  }

  const trimmed = storedTrim(readStoredField(ctx.row, binding.editField))
  const derived = binding.identity.defaultName || binding.identity.name
  const resolvedTitle = trimmed || derived

  if (binding.editField === 'name' && binding.identity.source === 'authored') {
    const allowInitial =
      ctx.rowReady &&
      binding.allowInitialEditOnAdd !== false &&
      ctx.lastAddedFieldId === ctx.fieldId &&
      !trimmed
    return {
      displayTitle: resolvedTitle,
      inlineTitle: {
        field: 'name',
        mode: 'authored',
        fallback: derived,
        placeholder: derived,
        ...(allowInitial ? { initialEdit: true } : {}),
        ...(trimmed && binding.resetLabel ? { resetLabel: binding.resetLabel } : {}),
        ...(binding.detachLabel ? { detachLabel: binding.detachLabel } : {}),
      },
    }
  }

  const sourceName = trimmed && trimmed !== derived ? derived : undefined
  return {
    displayTitle: resolvedTitle,
    ...(sourceName ? { sourceName } : {}),
    inlineTitle: {
      field: binding.editField,
      mode: binding.identity.source === 'override' ? 'override' : 'authored',
      fallback: derived,
      placeholder: derived,
      ...(trimmed && binding.resetLabel ? { resetLabel: binding.resetLabel } : {}),
      ...(binding.detachLabel ? { detachLabel: binding.detachLabel } : {}),
    },
  }
}
