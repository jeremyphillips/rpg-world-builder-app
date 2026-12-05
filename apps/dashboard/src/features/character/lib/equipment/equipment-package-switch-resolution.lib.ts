import {
  buildPackageSwitchSelectionPatch,
  copperToWealth,
  formatEquipmentInventoryPriceLine,
  formatWealth,
  normalizeCharacterBuilderDraftPurchases,
  startingEquipmentChoiceSetId,
  type CharacterBuildCatalogIndex,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type ChoiceSet,
  type EquipmentPackageSwitchBlockingReason,
  type EquipmentPackageSwitchEvaluation,
  type EquipmentStepActionIssue,
} from '@rpg/contracts'

import { mergeEquipmentInventoryCatalogReferenceStatus } from '@/features/content'

import {
  EMPTY_SELECTION_ROW_PRESENTATION,
  resolveSelectionRowStatusItems,
} from '../selection-row-status'
import {
  EQUIPMENT_INVENTORY_GROUP_LABELS,
  formatEquipmentInventoryRemoveLabel,
  type EquipmentInventoryRow,
} from './equipment-step.lib'
import type { PurchasedCategoryGroup } from './equipment-inventory-summary.lib'
import {
  deriveEquipmentSelectionFacts,
  EMPTY_EQUIPMENT_SELECTION_FACTS,
  withEquipmentSelectionPresentation,
  type EquipmentSelectionFacts,
} from './equipment-selection-facts.lib'

export const PACKAGE_SWITCH_RESOLUTION_TITLE = 'Adjust purchases before switching'

export const PACKAGE_SWITCH_BLOCKED_TITLE = 'Cannot switch packages'

export const PACKAGE_SWITCH_SAFETY_NOTE = 'Changes apply only when you switch packages.'

export const PACKAGE_SWITCH_STAGED_REMOVAL_LABEL = 'Staged for removal'

export const PACKAGE_SWITCH_STALE_INVENTORY_MESSAGE =
  'Your inventory changed while this dialog was open. The list has been updated.'

export const PACKAGE_SWITCH_CONFIRM_LABEL = 'Switch package'

export const PACKAGE_SELECTION_RESOLUTION_TITLE = 'Adjust purchases for this option'

export const PACKAGE_SELECTION_CONFIRM_LABEL = 'Choose option'

export const PACKAGE_SELECTION_SAFETY_NOTE = 'Changes apply only when you choose this option.'

export const PACKAGE_SWITCH_CANCEL_LABEL = 'Cancel'

export const PACKAGE_SWITCH_BUDGET_CURRENT_PURCHASES_LABEL = 'Current purchases'

export const PACKAGE_SWITCH_BUDGET_AVAILABLE_LABEL = 'Available with this option'

export const PACKAGE_SWITCH_MODAL_CURRENT_PURCHASES_TITLE = 'Current purchases'

export function formatPackageSwitchWealth(costCp: number): string {
  return formatWealth(copperToWealth(costCp))
}

export function mapBlockingReasonToMessage(
  reason: EquipmentPackageSwitchBlockingReason,
  args?: { targetOptionLabel?: string },
): string {
  const targetOptionLabel = args?.targetOptionLabel ?? 'the selected package'

  switch (reason.kind) {
    case 'nonEditableOverBudget':
      return `${formatPackageSwitchWealth(reason.nonEditableRetainedCostCp)} in purchases cannot be changed and exceeds the ${formatPackageSwitchWealth(reason.targetAllowanceCp)} allowed by ${targetOptionLabel}.`
    case 'staleCommittedInventory':
      return PACKAGE_SWITCH_STALE_INVENTORY_MESSAGE
    case 'draftOverBudget':
      return `Remove ${formatPackageSwitchWealth(reason.amountOverBudgetCp)} to continue.`
    case 'invalidDraftQuantity':
      return 'One or more item quantities are invalid. Review your changes and try again.'
    case 'missingTargetOption':
      return 'The selected starting equipment option is no longer available.'
    case 'missingPurchase':
      return 'One or more purchased items are no longer in your inventory. Review the list and try again.'
    default: {
      const exhaustive: never = reason
      return String(exhaustive)
    }
  }
}

export function resolvePackageSwitchCommitErrorFromIssues(
  issues: readonly EquipmentStepActionIssue[],
): EquipmentPackageSwitchBlockingReason | undefined {
  for (const issue of issues) {
    switch (issue.code) {
      case 'package_switch_non_editable_over_budget':
        return {
          kind: 'nonEditableOverBudget',
          nonEditableRetainedCostCp: issue.reference.nonEditableRetainedCostCp,
          targetAllowanceCp: issue.reference.targetAllowanceCp,
        }
      case 'package_switch_stale_inventory':
        return {
          kind: 'staleCommittedInventory',
          expected: { purchases: [] },
          actual: { purchases: [] },
        }
      case 'package_switch_over_budget':
        return {
          kind: 'draftOverBudget',
          amountOverBudgetCp: issue.reference.amountOverBudgetCp,
        }
      case 'package_switch_invalid_quantity':
        return {
          kind: 'invalidDraftQuantity',
          purchaseId: issue.reference.purchaseId,
          committedQuantity: issue.reference.committedQuantity,
          draftQuantity: issue.reference.draftQuantity,
        }
      case 'package_switch_missing_target_option':
        return { kind: 'missingTargetOption' }
      case 'package_switch_missing_purchase':
        return { kind: 'missingPurchase', purchaseId: issue.reference.purchaseId }
      default:
        break
    }
  }

  return undefined
}

export function resolvePackageSwitchDescriptionParts(
  evaluation: EquipmentPackageSwitchEvaluation,
): { lead: string; detail: string } {
  const allowance = formatPackageSwitchWealth(evaluation.budget.targetAllowanceCp)

  return {
    lead: `${evaluation.targetOptionLabel} provides ${allowance} for purchases.`,
    detail: 'Reduce your current purchases to fit this amount.',
  }
}

export function resolvePackageSwitchBudgetStatusLabel(
  evaluation: EquipmentPackageSwitchEvaluation,
  hasDraftEdits: boolean,
): { label: string; tone: 'warning' | 'success' | 'neutral' } {
  const { budget } = evaluation

  if (hasDraftEdits) {
    if (budget.amountOverBudgetCp > 0) {
      return {
        label: 'Still over budget',
        tone: 'warning',
      }
    }

    return {
      label: 'Remaining allowance',
      tone: 'success',
    }
  }

  return {
    label: 'Amount to remove',
    tone: 'warning',
  }
}

function inventoryGroupForEquipment(
  equipment: NonNullable<EquipmentInventoryRow['equipment']>,
): keyof typeof EQUIPMENT_INVENTORY_GROUP_LABELS {
  if (equipment.kind === 'weapon') return 'weapons'
  if (equipment.kind === 'armor') return 'armor'
  if (equipment.kind === 'tool') return 'tools'
  if (equipment.kind === 'vehicle') return 'vehicles'
  if (equipment.kind === 'mount') return 'mounts'
  if (equipment.kind === 'magic_item') return 'magicItems'
  return 'gear'
}

/**
 * The draft after switching to the target option, without the trimmable purchases: what the
 * character keeps regardless of the trim. Trim rows are evaluated against it, so a purchase
 * the target package already covers reads as held rather than as filling a requirement.
 */
export function buildPackageSwitchReconciliationDraft(args: {
  draft: CharacterBuilderDraft
  catalogIndex: CharacterBuildCatalogIndex
  targetOptionId: string
  trimmablePurchaseIds: readonly string[]
  nestedSelections?: CharacterBuilderDraft['choiceSelections']
}): CharacterBuilderDraft | undefined {
  const classId = args.draft.class.classId
  if (!classId) return undefined
  const targetOption = args.catalogIndex.classes
    .get(classId)
    ?.characterCreation?.startingEquipment?.options.find(
      (option) => option.id === args.targetOptionId,
    )
  if (!targetOption) return undefined

  const trimmable = new Set(args.trimmablePurchaseIds)
  const purchases = normalizeCharacterBuilderDraftPurchases(args.draft).equipment?.purchases ?? []
  return {
    ...args.draft,
    ...buildPackageSwitchSelectionPatch({
      draft: args.draft,
      targetOption,
      targetOptionShape: targetOption,
      choiceSetId: startingEquipmentChoiceSetId(classId),
      nestedSelections: args.nestedSelections ?? {},
      purchases: purchases.filter((purchase) => !purchase.id || !trimmable.has(purchase.id)),
    }),
  }
}

/** Equipment facts for trim rows, resolved once per target option against the reconciliation draft. */
export function resolvePackageSwitchSelectionFacts(args: {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
  catalogIndex: CharacterBuildCatalogIndex
  choiceSets: readonly ChoiceSet[]
  rulesetId?: string
  targetOptionId: string
  trimmablePurchaseIds: readonly string[]
  nestedSelections?: CharacterBuilderDraft['choiceSelections']
}): EquipmentSelectionFacts {
  const reconciliationDraft = buildPackageSwitchReconciliationDraft(args)
  if (!reconciliationDraft) return { ...EMPTY_EQUIPMENT_SELECTION_FACTS, rulesetId: args.rulesetId }
  return deriveEquipmentSelectionFacts({
    context: args.context,
    draft: reconciliationDraft,
    catalogIndex: args.catalogIndex,
    choiceSets: args.choiceSets,
    rulesetId: args.rulesetId,
  })
}

export function buildPackageSwitchDraftPurchasedGroups(args: {
  evaluation: EquipmentPackageSwitchEvaluation
  draftQuantitiesByPurchaseId: Record<string, number>
  catalogIndex: CharacterBuildCatalogIndex
  /** From {@link resolvePackageSwitchSelectionFacts}. */
  selectionFacts?: EquipmentSelectionFacts
}): PurchasedCategoryGroup[] {
  const built = args.evaluation.editableItems.flatMap((item) => {
    const equipment = args.catalogIndex.equipment.get(item.equipmentId)
    if (!equipment) return []

    const draftQuantity =
      args.draftQuantitiesByPurchaseId[item.purchaseId] ?? item.committedQuantity
    const stagedRemoval = draftQuantity === 0
    const group = inventoryGroupForEquipment(equipment)

    const row: EquipmentInventoryRow = {
      group,
      groupLabel: EQUIPMENT_INVENTORY_GROUP_LABELS[group],
      entry: {
        equipmentId: item.equipmentId,
        quantity: draftQuantity,
        sources: [],
      },
      equipment,
      equipmentName: item.equipmentName,
      sourceLabel: stagedRemoval
        ? PACKAGE_SWITCH_STAGED_REMOVAL_LABEL
        : 'Purchased with starting gold',
      isStackable: item.isStackable,
      quantityMode: 'editable',
      maxQuantity: item.committedQuantity,
      priceLineLabel:
        draftQuantity > 0
          ? formatEquipmentInventoryPriceLine({
              equipment,
              quantity: draftQuantity,
              priceContext: 'startingGold',
            })
          : formatEquipmentInventoryPriceLine({
              equipment,
              quantity: 1,
              priceContext: 'startingGold',
            }),
      removeLabel: formatEquipmentInventoryRemoveLabel(item.equipmentName, draftQuantity || 1),
      removeTarget: { kind: 'purchase', purchaseId: item.purchaseId },
      quantityTarget: { kind: 'purchase', purchaseId: item.purchaseId },
      stagedRemoval,
    }

    return [row]
  })

  if (built.length === 0) return []

  const rows = withEquipmentSelectionPresentation(
    built,
    args.selectionFacts ?? EMPTY_EQUIPMENT_SELECTION_FACTS,
  )
  return [
    {
      group: 'gear',
      groupLabel: EQUIPMENT_INVENTORY_GROUP_LABELS.gear,
      items: rows.map((row) => ({
        display: { kind: 'single' as const, row },
        status: mergeEquipmentInventoryCatalogReferenceStatus(
          resolveSelectionRowStatusItems(
            row.selectionPresentation ?? EMPTY_SELECTION_ROW_PRESENTATION,
            { context: 'reconciliation' },
          ),
          !row.equipment,
        ),
      })),
    },
  ]
}

export function packageSwitchDraftHasEdits(
  evaluation: EquipmentPackageSwitchEvaluation,
  draftQuantitiesByPurchaseId: Record<string, number>,
): boolean {
  return evaluation.editableItems.some((item) => {
    const draftQuantity = draftQuantitiesByPurchaseId[item.purchaseId] ?? item.committedQuantity
    return draftQuantity !== item.committedQuantity
  })
}

function blockingMessage(
  reason: EquipmentPackageSwitchBlockingReason,
  targetOptionLabel: string,
): string {
  return mapBlockingReasonToMessage(reason, { targetOptionLabel })
}

function resolvePackageSwitchInlineError(
  commitErrorReason: EquipmentPackageSwitchBlockingReason | undefined,
  targetOptionLabel: string,
): string | undefined {
  if (!commitErrorReason || commitErrorReason.kind === 'staleCommittedInventory') {
    return undefined
  }

  return blockingMessage(commitErrorReason, targetOptionLabel)
}

function resolvePackageSwitchStaleMessage(
  staleNotice: boolean | undefined,
  commitErrorReason: EquipmentPackageSwitchBlockingReason | undefined,
): string | undefined {
  if (staleNotice || commitErrorReason?.kind === 'staleCommittedInventory') {
    return PACKAGE_SWITCH_STALE_INVENTORY_MESSAGE
  }

  return undefined
}

function resolvePackageSwitchModalDescription(
  evaluation: EquipmentPackageSwitchEvaluation,
  isBlocked: boolean,
): string | undefined {
  if (!isBlocked) {
    return undefined
  }

  if (!evaluation.blockingReason) {
    return undefined
  }

  return blockingMessage(evaluation.blockingReason, evaluation.targetOptionLabel)
}

function resolvePackageSwitchHelperMessage(
  evaluation: EquipmentPackageSwitchEvaluation,
  confirmDisabled: boolean,
  isBlocked: boolean,
): string | undefined {
  if (!confirmDisabled || isBlocked) {
    return undefined
  }

  return blockingMessage(
    {
      kind: 'draftOverBudget',
      amountOverBudgetCp: evaluation.budget.amountOverBudgetCp,
    },
    evaluation.targetOptionLabel,
  )
}

export function resolvePackageSwitchModalState(args: {
  evaluation: EquipmentPackageSwitchEvaluation
  commitErrorReason?: EquipmentPackageSwitchBlockingReason
  staleNotice?: boolean
  isCommitting?: boolean
  /** No starting option was selected before this request (e.g. after a class change). */
  isInitialSelection?: boolean
}) {
  const { evaluation, isInitialSelection = false } = args
  const isBlocked = evaluation.status === 'blocked'
  const confirmDisabled = !evaluation.budget.isDraftValid || Boolean(args.isCommitting)

  return {
    isBlocked,
    inlineError: resolvePackageSwitchInlineError(
      args.commitErrorReason,
      evaluation.targetOptionLabel,
    ),
    staleMessage: resolvePackageSwitchStaleMessage(args.staleNotice, args.commitErrorReason),
    title: isBlocked
      ? PACKAGE_SWITCH_BLOCKED_TITLE
      : isInitialSelection
        ? PACKAGE_SELECTION_RESOLUTION_TITLE
        : PACKAGE_SWITCH_RESOLUTION_TITLE,
    confirmLabel: isInitialSelection
      ? PACKAGE_SELECTION_CONFIRM_LABEL
      : PACKAGE_SWITCH_CONFIRM_LABEL,
    safetyNote: isInitialSelection ? PACKAGE_SELECTION_SAFETY_NOTE : PACKAGE_SWITCH_SAFETY_NOTE,
    description: resolvePackageSwitchModalDescription(evaluation, isBlocked),
    descriptionParts: !isBlocked ? resolvePackageSwitchDescriptionParts(evaluation) : undefined,
    confirmDisabled,
    helperMessage: resolvePackageSwitchHelperMessage(evaluation, confirmDisabled, isBlocked),
  }
}
