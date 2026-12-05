import { ConfirmDialog } from '@rpg/ui'

import type { BuilderStepReadinessState, CharacterBuilderDraft } from '@rpg/contracts'

import {
  EQUIPMENT_STEP_SWITCH_CONFIRM_DESCRIPTION,
  EQUIPMENT_STEP_SWITCH_CONFIRM_HEADLINE,
  resolveEquipmentInventoryEmptyMessage,
} from '../../../../lib/equipment/equipment-step.lib'
import { showsBuilderStepReviewMessage } from '../../../../lib/builder/builder-step-readiness.lib'
import { EquipmentAcquisitionGuidance } from '../../../equipment/acquisition/equipment-acquisition-guidance'
import { EquipmentPackageSwitchResolutionModal } from './package-switch/equipment-package-switch-resolution-modal'
import { EquipmentPickerDrawer } from '../../../equipment/picker/drawer/equipment-picker-drawer'
import { EquipmentSelectionFactsProvider } from '../../../equipment/selection-facts/equipment-selection-facts-provider'
import { StartingEquipmentOptionSection } from '../../../equipment/starting-package/starting-equipment-option-section'
import {
  EquipmentStepFallback,
  EquipmentStepInventorySection,
  EquipmentStepReplacedClassOptionsNotice,
} from './equipment-step-sections'
import { BuilderStepReadinessPanel } from '../shared/builder-step-readiness-panel'
import type { EquipmentStepProps } from './equipment-step.types'
import type { useEquipmentStep } from '../../../../hooks/use-equipment-step'
import { useEquipmentPickerAcquisition } from '../../../../hooks/use-equipment-picker-acquisition'

type EquipmentStepInteractiveProps = Pick<
  EquipmentStepProps,
  'applyChoiceSelection' | 'applyEquipmentAction'
> & {
  draft: CharacterBuilderDraft
  step: ReturnType<typeof useEquipmentStep>
  readiness: BuilderStepReadinessState
}

type EquipmentStepModel = ReturnType<typeof useEquipmentStep>

function EquipmentStepStartingOptions({
  draft,
  step,
}: {
  draft: CharacterBuilderDraft
  step: EquipmentStepModel
}) {
  if (step.classOptionsReplaced) {
    return <EquipmentStepReplacedClassOptionsNotice tierLabel={step.tierLabel} />
  }

  if (step.showFallback) {
    return <EquipmentStepFallback onContinueWithout={step.skipStartingEquipment} />
  }

  if (step.equipmentChoiceSets.length === 0 || step.summaries.length === 0) {
    return null
  }

  return (
    <StartingEquipmentOptionSection
      characterClass={step.characterClass!}
      catalogIndex={step.catalogIndex}
      summaries={step.summaries}
      draft={draft}
      resolvedChoiceSets={step.resolvedChoiceSets}
      selectedOptionId={step.selectedOptionId}
      isPackageChooserExpanded={step.isPackageChooserExpanded}
      onSelectOption={step.requestSelection}
      onNestedPoolChange={step.onNestedPoolChange}
      onChoiceSelectionChange={step.onChoiceSelectionChange}
      onChangePackage={step.expandPackageChooser}
      onCollapseChooser={step.collapsePackageChooser}
    />
  )
}

function scrollToStartingEquipmentOptions() {
  const el = document.getElementById('starting-equipment-options')
  el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  el?.focus()
}

// fallow-ignore-next-line complexity
export function EquipmentStepInteractive({
  draft,
  applyEquipmentAction,
  step,
  readiness,
}: EquipmentStepInteractiveProps) {
  const {
    catalogIndex,
    selectedOptionId,
    showFallback,
    showBudget,
    showShopping,
    budget,
    pickerBrowseSortContext,
    characterPreviewContext,
    pendingSelection,
    setPendingSelection,
    pendingPackageSwitch,
    packageSwitchEvaluation,
    dismissPackageSwitch,
    handleDraftPackageSwitchQuantity,
    handleCommitPackageSwitch,
    isPackageSwitchCommitting,
    pickerOpen,
    setPickerOpen,
    handleAddItem,
    handleSetPurchaseQuantity,
    applySelection,
    onRemoveItem,
  } = step

  const pickerAcquisition = useEquipmentPickerAcquisition({
    draft,
    context: step.context,
    catalogIndex: step.catalogIndex,
    budget,
    showBudget: Boolean(showBudget),
    workflowMode: step.pickerWorkflowMode,
    focusedAllowanceId: step.focusedAllowanceId,
    applyEquipmentAction,
    onFallbackAdd: handleAddItem,
  })

  const showAcquisitionGuidance =
    !showFallback &&
    (step.fundingState.kind === 'unresolved' ||
      (selectedOptionId !== undefined && (step.showPurchaseWorkflow || step.showMagicItemGrants)))

  const inventoryEmptyMessage = resolveEquipmentInventoryEmptyMessage({
    classOptionsReplaced: step.classOptionsReplaced,
    showFallback,
    equipmentChoiceSetCount: step.equipmentChoiceSets.length,
    summaryCount: step.summaries.length,
    selectedOptionId,
  })

  return (
    <EquipmentSelectionFactsProvider facts={step.selectionFacts}>
      <div className="space-y-8">
        {showsBuilderStepReviewMessage(readiness) ? (
          <BuilderStepReadinessPanel state={readiness} />
        ) : null}

        <EquipmentStepStartingOptions draft={draft} step={step} />

        {showAcquisitionGuidance ? (
          <EquipmentAcquisitionGuidance
            showPurchaseWorkflow={step.showPurchaseWorkflow}
            fundingState={step.fundingState}
            onOpenPurchasePicker={() => step.openPicker('purchase')}
            showMagicItemGrants={step.showMagicItemGrants}
            magicItemAllowances={step.acquisition.allowances}
            magicItemProgress={step.acquisition.progress}
            onOpenMagicItemsPicker={() => step.openPicker('magic_items')}
          />
        ) : null}

        <EquipmentStepInventorySection
          draft={draft}
          catalogIndex={catalogIndex}
          context={step.context}
          budget={budget}
          goldOptionFunding={step.goldOptionFunding}
          classOptionPolicy={step.classOptionPolicy}
          conversionEditorOpen={step.conversionEditorOpen}
          selectedPackageItemKeys={step.selectedPackageItemKeys}
          conversionCommitStatusMessage={step.conversionCommitStatusMessage}
          emptyMessage={inventoryEmptyMessage}
          onRemoveItem={onRemoveItem}
          onSetPurchaseQuantity={handleSetPurchaseQuantity}
          onReleaseGrant={pickerAcquisition.handleReleaseGrant}
          onRemovePurchase={pickerAcquisition.handleRemovePurchase}
          onApplyMagicItemAcquisition={pickerAcquisition.handleApplyMagicItemAcquisition}
          onCustomizePackage={() => step.openConversionEditor()}
          onChangeEquipmentOption={() => {
            step.expandPackageChooser()
            scrollToStartingEquipmentOptions()
          }}
          onSelectedPackageItemKeysChange={step.setSelectedPackageItemKeys}
          onCancelConversion={() => step.setConversionEditorOpen(false)}
          onCommitConversion={step.handleCommitConversion}
        />
      </div>

      <EquipmentPickerDrawer
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        items={step.pickerItems}
        browseSortContext={pickerBrowseSortContext}
        budget={budget}
        showCharacterPreview
        characterPreviewContext={characterPreviewContext}
        armorClassRules={characterPreviewContext?.armorClassRules}
        ownership={pickerAcquisition.ownership}
        workflowMode={step.pickerWorkflowMode}
        workflowSwitcher={
          step.pickerWorkflowModes.length === 2
            ? {
                modes: step.pickerWorkflowModes,
                onChange: step.setPickerWorkflowMode,
              }
            : undefined
        }
        magicItemGrantProgress={step.showMagicItemGrants ? step.acquisition.progress : undefined}
        magicItemAllowances={step.showMagicItemGrants ? step.acquisition.allowances : undefined}
        focusedAllowanceId={step.focusedAllowanceId}
        onFocusedAllowanceIdChange={step.setFocusedAllowanceId}
        matchesMagicItemAllowance={step.matchesMagicItemAllowance}
        isGoldShoppingPath={showShopping}
        resolveRowActionViewModel={pickerAcquisition.resolveRowActionViewModel}
        onCommitAdd={pickerAcquisition.handleCommitAdd}
        onSetPurchasedQuantity={pickerAcquisition.handleSetPurchasedQuantity}
        onReleaseChoice={pickerAcquisition.handleReleaseChoice}
        onRemovePurchaseOne={pickerAcquisition.handleRemovePurchaseOne}
      />

      <ConfirmDialog
        open={pendingSelection !== null}
        onOpenChange={(open) => {
          if (!open) setPendingSelection(null)
        }}
        headline={EQUIPMENT_STEP_SWITCH_CONFIRM_HEADLINE}
        headlineClassName="mb-3 heading-style-subsection"
        description={EQUIPMENT_STEP_SWITCH_CONFIRM_DESCRIPTION}
        confirmLabel="Switch equipment"
        cancelLabel="Keep current selection"
        onConfirm={() => {
          if (!pendingSelection) return
          applySelection(pendingSelection)
          setPendingSelection(null)
        }}
        onCancel={() => setPendingSelection(null)}
      />

      {pendingPackageSwitch && packageSwitchEvaluation ? (
        <EquipmentPackageSwitchResolutionModal
          open
          catalogIndex={catalogIndex}
          draft={draft}
          context={step.context}
          choiceSets={step.resolvedChoiceSets}
          evaluation={packageSwitchEvaluation}
          nestedSelections={pendingPackageSwitch.nestedSelections}
          draftQuantitiesByPurchaseId={pendingPackageSwitch.draftQuantitiesByPurchaseId}
          commitErrorReason={pendingPackageSwitch.commitErrorReason}
          staleNotice={pendingPackageSwitch.staleNotice}
          isCommitting={isPackageSwitchCommitting}
          isInitialSelection={pendingPackageSwitch.isInitialSelection}
          onOpenChange={(open) => {
            if (!open) dismissPackageSwitch()
          }}
          onDraftQuantityChange={handleDraftPackageSwitchQuantity}
          onConfirm={handleCommitPackageSwitch}
        />
      ) : null}
    </EquipmentSelectionFactsProvider>
  )
}
