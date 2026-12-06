import { resolveClassFeatureCaptionFacts } from '../../../classes/lib/class-feature-row-title'
import { resolveStartingEquipmentCaptionFacts } from '../../../classes/lib/character-creation/class-starting-equipment-row-title'
import { resolveMonsterDefinedFormCaptionFacts } from '../../../monsters/lib/creature-forms/monster-defined-form-list-meta'
import type { MonsterDefinedFormDraft } from '../../../monsters/lib/creature-forms/monster-forms-form-values'
import { resolveMonsterActionCaptionFacts } from '../../../monsters/lib/actions/list/monster-action-row-title'
import { resolveTraitCaptionFacts } from '../../../species/lib/species-trait-row-title'
import type { MasterDetailListItem } from '../master-detail-list-item.types'
import type { MasterDetailItemNounTerm } from '../master-detail-item-noun'
import {
  resolveMasterDetailRowTitle,
  type MasterDetailRowTitleConfig,
  type MasterDetailTitleResolution,
} from '../metadata/master-detail-row-title'
import type { FormEmbeddedMasterDetailMapListItemContext } from './use-embedded-master-detail-rows'
import { isEmbeddedFieldArrayRowReady } from './resolve-embedded-field-array-row'
import type { MasterDetailCaptionFacts } from '../metadata/master-detail-caption-facts'
import type { MasterDetailItemMeta } from '../metadata/master-detail-item-meta'
import { resolveContentRowClassificationLabel } from '../../../facing/resolve-content-row-classification-label'

export type EmbeddedListDisplay = Pick<MasterDetailListItem, 'title'> &
  Pick<MasterDetailItemMeta, 'captionContentKey' | 'captionFacts'> & {
    /** Title is already display-ready from `resolveMasterDetailRowTitle`. */
    pipelineTitle: true
    resolution?: MasterDetailTitleResolution
  }

function resolveCaptionFactsForContentKey(
  contentKey: MasterDetailRowTitleConfig['contentKey'],
  row: unknown,
  env: MasterDetailRowTitleConfig['env'],
): MasterDetailCaptionFacts | undefined {
  switch (contentKey) {
    case 'class-features':
      return resolveClassFeatureCaptionFacts(row)
    case 'class-starting-equipment-options':
      return resolveStartingEquipmentCaptionFacts(row)
    case 'species-traits':
    case 'species-heritage-options':
    case 'monster-traits':
      return resolveTraitCaptionFacts(row)
    case 'monster-actions':
      return resolveMonsterActionCaptionFacts(row)
    case 'monster-defined-forms':
      return resolveMonsterDefinedFormCaptionFacts(env.monsterForms, row as MonsterDefinedFormDraft)
    default: {
      const _exhaustive: never = contentKey
      return _exhaustive
    }
  }
}

export function resolveEmbeddedListDisplay<TRow>(input: {
  rowTitle: MasterDetailRowTitleConfig<TRow>
  mapCtx: FormEmbeddedMasterDetailMapListItemContext
  rows: readonly TRow[]
  itemNoun: MasterDetailItemNounTerm
  lastAddedFieldId: string | null
}): EmbeddedListDisplay {
  const rowReady = isEmbeddedFieldArrayRowReady(input.mapCtx.row)
  const row = (rowReady ? input.mapCtx.row : {}) as TRow
  const resolution = resolveMasterDetailRowTitle(input.rowTitle, {
    row,
    index: input.mapCtx.index,
    fieldId: input.mapCtx.field.id,
    rows: input.rows,
    itemNoun: input.itemNoun,
    lastAddedFieldId: input.lastAddedFieldId,
    rowReady,
  })
  const baseCaptionFacts = rowReady
    ? resolveCaptionFactsForContentKey(input.rowTitle.contentKey, row, input.rowTitle.env)
    : undefined
  const classificationLabel = rowReady
    ? resolveContentRowClassificationLabel({
        contentKey: input.rowTitle.contentKey,
        row,
        env: input.rowTitle.env,
        itemNoun: input.itemNoun,
      })
    : undefined
  const captionFacts =
    baseCaptionFacts || classificationLabel
      ? ({
          ...(baseCaptionFacts ?? {}),
          ...(classificationLabel ? { classificationLabel } : {}),
        } as MasterDetailCaptionFacts)
      : undefined
  return {
    ...(captionFacts ? { captionContentKey: input.rowTitle.contentKey, captionFacts } : {}),
    title: resolution.displayTitle,
    pipelineTitle: true,
    resolution,
  }
}
