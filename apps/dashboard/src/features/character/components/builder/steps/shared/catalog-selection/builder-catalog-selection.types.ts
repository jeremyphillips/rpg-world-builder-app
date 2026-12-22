import type { ReactNode } from 'react'

import type { EntitySummaryModel } from '@/features/content'
import type { BuilderOptionDetailsSection } from '@rpg/ui'

import type { BuilderStepSessionMutations } from '../../../../../session/builder-step-session-mutations.types'

type BuilderSessionGraphResult = ReturnType<BuilderStepSessionMutations['applyGraphChange']>

type CatalogSelectionEntity = Pick<
  EntitySummaryModel,
  'heading' | 'description' | 'supportingMetadata' | 'status'
>

export type BuilderCatalogSelectionSheetModel = {
  title: string
  eyebrow?: string
  descriptionHtml?: string
  metadata?: Array<{ label: string; value: string }>
  sections?: BuilderOptionDetailsSection[]
  heroImage?: ReactNode
  readOnly?: boolean
  selectLabel: string
}

export type BuilderCatalogSelectionOptionModel = {
  id: string
  entity: CatalogSelectionEntity
  leadMedia?: ReactNode
  sheet: BuilderCatalogSelectionSheetModel
}

export type BuilderCatalogSelectionParentCopy = {
  emptyPoolMessage: string
  parentSelectLabel: string
  parentChangeLabel: string
  parentComparisonHeading: string
  comparisonListHeading: string
}

export type BuilderCatalogSelectionChildCopy = {
  heading: string
  changeLabel: string
  removeLabel: string
  removeOverflowLabel: string
  selectLabel: string
  comparisonHeading: string
}

export type BuilderCatalogInvalidCommittedChild = {
  title: string
  description: string
}

export type BuilderCatalogSelectionChildState =
  | { kind: 'hidden' }
  | {
      kind: 'region'
      copy: BuilderCatalogSelectionChildCopy
      options: BuilderCatalogSelectionOptionModel[]
      committedOptionId?: string
      invalidCommittedChild?: BuilderCatalogInvalidCommittedChild
      loadFailure?: { message: string; onRetry?: () => void }
      supplement?: ReactNode
    }

export type BuilderCatalogSubclassExploreModel = {
  unlockLevel: number
  discoveryOptions: BuilderCatalogSelectionOptionModel[]
}

export type BuilderCatalogSelectionConfig = {
  stepId: 'class' | 'species'
  parentCopy: BuilderCatalogSelectionParentCopy
  parentOptions: BuilderCatalogSelectionOptionModel[]
  committedParentId?: string
  /** Shown under the parent name in parent comparison (class + subclass name). */
  parentComparisonSubtitle?: string
  child: BuilderCatalogSelectionChildState
  /** Pre-unlock subclass discovery (class step only). */
  subclassExplore?: BuilderCatalogSubclassExploreModel
  unsupportedNotice?: ReactNode
  /** Main-owned Class/Species feat-source disclosure, shown after a committed parent. */
  parentSupplement?: ReactNode
  onSelectParent: (parentId: string) => BuilderSessionGraphResult
  onSelectChild: (childId: string) => BuilderSessionGraphResult
  onClearChild: () => BuilderSessionGraphResult
}

export type BuilderCatalogSelectionDetailsTarget =
  | { surface: 'parent'; optionId: string }
  | { surface: 'child'; optionId: string }
  | { surface: 'explore-subclasses' }
  | { surface: 'explore-subclass-detail'; optionId: string }
