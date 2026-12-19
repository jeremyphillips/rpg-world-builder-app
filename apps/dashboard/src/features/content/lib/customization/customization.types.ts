import type {
  CatalogOverlayListFailure,
  ContentCustomizationSummary,
  ContentUsageBlocker,
  OverlayChangeCounts,
  OverlayChangeSet,
  OverlayChangeSetIdentityContext,
} from '@rpg/contracts'

import type { ContentFormCtx } from '../forms/registry/content-form-registry'

export type ContentCustomizationPathOwners = Readonly<Record<string, string>>

export type ContentCustomizationFormatValue = (
  path: string,
  value: unknown,
  ctx: ContentFormCtx,
) => string | undefined

export type CustomizationRowTitleSide = 'seed' | 'campaign'

export type ResolveCustomizationRowTitleInput = {
  collectionPath: string
  row: unknown
  rowId: string
  siblingRows: readonly unknown[]
  rowIndex: number
  ctx: ContentFormCtx
  side: CustomizationRowTitleSide
  identityContext?: OverlayChangeSetIdentityContext
  collectionLabel: string
}

export type ResolveCustomizationRowTitle = (
  input: ResolveCustomizationRowTitleInput,
) => string | undefined

export type ContentFormCustomizationConfig = {
  /** Maps top-level or nested path prefixes to tab ids for section grouping. */
  pathOwners?: ContentCustomizationPathOwners
  /** Optional per-path value presenter; return undefined to fall back to default formatting. */
  formatValue?: ContentCustomizationFormatValue
  /** Optional row title resolver for array overlay entries. */
  resolveRowTitle?: ResolveCustomizationRowTitle
}

export type ContentCustomizationQueryData =
  | {
      status: 'resolved'
      entityId: string
      summary: ContentCustomizationSummary
      changeSet: OverlayChangeSet
    }
  | {
      status: 'unresolved'
      entityId: string
      summary: ContentCustomizationSummary
      failure: CatalogOverlayListFailure
    }

export type CustomizationEntryKind = 'changed' | 'added' | 'removed'

export type DescribedCustomizationComparison = {
  seedText: string
  campaignText: string
}

export type DescribedCustomizationFieldComparison = {
  fieldLabel: string
  comparison: DescribedCustomizationComparison
  nestingLevel: 1 | 2
}

export type DescribedCustomizationEntry = {
  title: string
  caption?: string
  kind: CustomizationEntryKind
  comparison?: DescribedCustomizationComparison
  /** Populated for `order` overlay entries — render as numbered lists in the drawer. */
  orderedListComparison?: {
    seedLines: readonly string[]
    campaignLines: readonly string[]
  }
  fieldComparisons?: DescribedCustomizationFieldComparison[]
}

export const CUSTOMIZATION_UNOWNED_SECTION_ID = '__unowned__' as const

export type CustomizationSection = {
  sectionId: string
  /** Tab label for disclosure triggers; omitted for tabless flat layouts and the unowned bucket. */
  title?: string
  count: number
  entries: DescribedCustomizationEntry[]
}

export type ContentOverlayResetMutationSuccess<TEntity extends { id: string }> = {
  status: 'success'
  entity: TEntity
  postResetReferences: ContentUsageBlocker[]
  postResetReferenceScanFailed?: true
  postResetWriteProjectionFailed?: true
}

export type ContentOverlayResetMutationBlocked = {
  status: 'reset_blocked'
  blockers: ContentUsageBlocker[]
}

export type ContentOverlayResetMutationResult<TEntity extends { id: string }> =
  | ContentOverlayResetMutationSuccess<TEntity>
  | ContentOverlayResetMutationBlocked

export type { OverlayChangeCounts }
