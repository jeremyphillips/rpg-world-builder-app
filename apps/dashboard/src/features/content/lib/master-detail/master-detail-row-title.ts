import {
  projectContentRowDisplayTitle,
  resolvedDisplayNameDefaultName,
  resolvedDisplayNameName,
} from '@rpg/contracts'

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

function readStoredField(row: unknown, field: 'name' | 'nameOverride' | 'label'): unknown {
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

function projectRowDisplayTitle(
  binding: ContentRowIdentityBinding,
  itemNoun: MasterDetailItemNounTerm,
): string {
  return projectContentRowDisplayTitle({
    identity: binding.identity,
    itemNoun: itemNoun.label,
  })
}

/** Authoritative title + inline header binding for one master-detail row. */
export function resolveMasterDetailRowTitle<TRow>(
  config: MasterDetailRowTitleConfig,
  ctx: MasterDetailRowTitleContext<TRow>,
): MasterDetailTitleResolution {
  const binding = bindingForRow(config, ctx)
  const displayTitle = projectRowDisplayTitle(binding, ctx.itemNoun)

  if (!binding.editField) {
    return { displayTitle }
  }

  const trimmed = storedTrim(readStoredField(ctx.row, binding.editField))
  const derived = (
    resolvedDisplayNameDefaultName(binding.identity) || resolvedDisplayNameName(binding.identity)
  ).trim()
  const derivedFallback = derived || displayTitle

  if (binding.editField === 'name' && binding.identity.source === 'authored') {
    return {
      displayTitle,
      inlineTitle: {
        field: 'name',
        mode: 'authored',
        fallback: derivedFallback,
        placeholder: derivedFallback,
        ...(trimmed && binding.resetLabel ? { resetLabel: binding.resetLabel } : {}),
        ...(binding.detachLabel ? { detachLabel: binding.detachLabel } : {}),
      },
    }
  }

  const defaultName = resolvedDisplayNameDefaultName(binding.identity).trim()
  const sourceName = trimmed && defaultName && trimmed !== defaultName ? defaultName : undefined
  return {
    displayTitle,
    ...(sourceName ? { sourceName } : {}),
    inlineTitle: {
      field: binding.editField,
      mode:
        binding.editField === 'nameOverride' && binding.identity.source !== 'authored'
          ? 'override'
          : binding.identity.source === 'override'
            ? 'override'
            : 'authored',
      fallback: derivedFallback,
      placeholder: derivedFallback,
      ...(trimmed && binding.resetLabel ? { resetLabel: binding.resetLabel } : {}),
      ...(binding.detachLabel ? { detachLabel: binding.detachLabel } : {}),
    },
  }
}
