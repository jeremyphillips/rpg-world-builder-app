import * as React from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { type UseFormReturn } from 'react-hook-form'

import type { ArmorClassRules, CharacterBuildContext } from '@rpg/contracts'
import { Button, Text } from '@rpg/ui'
import { SetupSummaryRows, type SetupSummaryEditTarget } from '@/lib/create-setup'
import { useCreateFlowFormDensity, CREATE_FLOW_FORM_DENSITY } from '@/lib/create-flow'
import {
  FormShellSubmitButton,
  TabbedForm,
  type TabbedFormTab,
  type TrailingFieldActionConfig,
} from '@rpg/ui/form'

import { useAdoptedFormSubmit } from '@/lib/form-validation-adoption.lib'

import { useSpeciesNameTrailingAction } from '../../../hooks/use-species-name-trailing-action'
import { useCreateNpc } from '../../hooks/use-create-npc'
import { useRulesetPatch } from '@/features/homebrew'
import {
  isQuickNpcSetupStillValid,
  normalizeQuickNpcSetupForValidation,
  QUICK_NPC_AUTHORING_SETUP_INVALID_MESSAGE,
} from '../../lib/quick-npc/quick-npc-authoring-validation.lib'
import { formatQuickNpcCreationError } from '../../lib/quick-npc/quick-npc-create'
import { reconcileQuickNpcAuthoringRequirementValues } from '../../lib/quick-npc/quick-npc-authoring-requirements-reconcile.lib'
import {
  buildQuickNpcDetailsFields,
  buildQuickNpcRequirementsFields,
  buildQuickNpcTabs,
  QUICK_NPC_GENERATE_NARRATIVE_FIELD_NAME,
  quickNpcAuthoringTabDefaultValues,
  quickNpcAuthoringTabSchema,
  type QuickNpcAuthoringTabFormValues,
  type QuickNpcSetupValues,
} from '../../lib/quick-npc/quick-npc-form-fields'
import { type QuickNpcEquipmentSeedContext } from '../../lib/quick-npc/quick-npc-equipment-selections.lib'
import { resolveQuickNpcSetupChangeAuthoringState } from '../../lib/quick-npc/quick-npc-class-change.lib'
import { pruneQuickNpcStartingChoiceOverrides } from '../../lib/quick-npc/quick-npc-starting-choices.lib'
import { readQuickNpcClassPackage } from '../../lib/quick-npc/quick-npc-package-customization.lib'
import { useQuickNpcEditingLock } from './use-quick-npc-editing-lock'
import {
  QUICK_NPC_BUILD_EXTERNAL_DECISION_ID,
  QUICK_NPC_SETUP_CHANGE_LABEL,
  QUICK_NPC_SETUP_SUMMARY_EYEBROW,
  resolveQuickNpcSetupSummaryRows,
} from '../../lib/quick-npc/quick-npc-create-modal-setup.lib'
import { resolveCharacterSpeciesNameGenerationSupport } from '../../../lib/naming/character-species-name-generation.lib'
import { generateNameActionIcon } from '../../../lib/naming/species-name-generation-action-icon'
import { GENERATE_NAME_ACTION_LABEL } from '../../../lib/naming/species-name-generation-labels'
import { resolveQuickNpcAdditionalEquipmentOptions } from '../../lib/quick-npc/quick-npc-additional-equipment.lib'
import { buildQuickNpcRequirementOptionSets } from '../../lib/quick-npc/quick-npc-requirement-options.lib'
import {
  isQuickNpcNarrativeGenerationFailedError,
  resolveQuickNpcAuthoringCreateInput,
} from '../../lib/quick-npc/quick-npc-narrative-on-create.lib'
import { QuickNpcStartingChoices } from './quick-npc-starting-choices'
import { QuickNpcAuthoringPreviewButton } from './quick-npc-authoring-preview-button'
import {
  QuickNpcPreparedBuildProvider,
  QuickNpcPreparedBuildSync,
} from './quick-npc-prepared-build-context'
import { useCharacterBuildAdvisoryConfirm } from '../../../hooks/use-character-build-advisory-confirm'
import { prepareQuickNpcAuthoringCreate } from '../../lib/quick-npc/quick-npc-authoring-submit.lib'
import {
  QUICK_NPC_CREATE_SUBMIT_LABEL,
  type QuickNpcCreateContext,
} from '../../lib/quick-npc/quick-npc-create-context'

export { QUICK_NPC_CREATE_SUBMIT_LABEL } from '../../lib/quick-npc/quick-npc-create-context'
export type { QuickNpcCreateFormOrganization } from '../../lib/quick-npc/quick-npc-create-context'

export const QUICK_NPC_CREATE_FALLBACK_ERROR = 'Could not create this NPC.' as const

export const QUICK_NPC_NARRATIVE_RETRY_LABEL = 'Retry narrative' as const
export const QUICK_NPC_CREATE_WITHOUT_NARRATIVE_LABEL = 'Create without narrative' as const

export type QuickNpcAuthoringFormProps = {
  campaignId: string
  buildContext: CharacterBuildContext
  createContext: QuickNpcCreateContext
  setup: QuickNpcSetupValues
  initialValues?: Partial<QuickNpcAuthoringTabFormValues> | undefined
  equipmentBaseline?: QuickNpcEquipmentSeedContext
  onCancel: () => void
  onChangeSetup: (authoringValues?: Partial<QuickNpcAuthoringTabFormValues>) => void
  onSetupSummaryEdit: (
    target: SetupSummaryEditTarget,
    authoringValues: Partial<QuickNpcAuthoringTabFormValues>,
  ) => void
  onCreated: (result: { contentType: 'npcs'; id: string }) => void | Promise<void>
  onPendingChange?: (pending: boolean) => void
  previewButtonRef?: React.RefObject<HTMLButtonElement | null>
}

function buildQuickNpcAuthoringTabs(args: {
  setup: QuickNpcSetupValues
  buildContext: CharacterBuildContext
  createContext: QuickNpcCreateContext
  armorClassRules?: ArmorClassRules
  nameTrailingAction?: TrailingFieldActionConfig
  nameHint?: string
}): TabbedFormTab[] {
  const optionSets = buildQuickNpcRequirementOptionSets({
    setup: args.setup,
    context: args.buildContext,
    armorClassRules: args.armorClassRules,
  })
  const additionalEquipmentOptions = resolveQuickNpcAdditionalEquipmentOptions({
    setup: args.setup,
    context: args.buildContext,
    armorClassRules: args.armorClassRules,
  })
  const generationSupport = resolveCharacterSpeciesNameGenerationSupport({
    speciesId: args.setup.speciesId,
    context: args.buildContext,
  })

  const nameTrailingAction =
    args.nameTrailingAction ??
    ({
      label: GENERATE_NAME_ACTION_LABEL,
      icon: generateNameActionIcon,
      onAction: () => {},
      disabled: !args.setup.speciesId || !generationSupport.enabled,
    } satisfies TrailingFieldActionConfig)

  const nameHint =
    args.nameHint ??
    (generationSupport.disabledReason && !generationSupport.enabled
      ? generationSupport.disabledReason
      : undefined)

  return buildQuickNpcTabs({
    detailsFields: buildQuickNpcDetailsFields({
      nameTrailingAction,
      nameHint,
    }),
    requirementsFields: buildQuickNpcRequirementsFields(),
    requirementsHeader: (
      <QuickNpcStartingChoices
        armorClassRules={args.armorClassRules}
        setup={args.setup}
        buildContext={args.buildContext}
        createContext={args.createContext}
        optionSets={optionSets}
        additionalEquipmentOptions={additionalEquipmentOptions}
      />
    ),
  })
}

function QuickNpcAuthoringTabsSync({
  form,
  setup,
  buildContext,
  createContext,
  armorClassRules,
  onTabsChange,
}: {
  form: UseFormReturn<QuickNpcAuthoringTabFormValues>
  setup: QuickNpcSetupValues
  buildContext: CharacterBuildContext
  createContext: QuickNpcCreateContext
  armorClassRules?: ArmorClassRules
  onTabsChange: (tabs: TabbedFormTab[]) => void
}) {
  const { trailingAction, nameHint } = useSpeciesNameTrailingAction({
    speciesId: setup.speciesId,
    buildContext,
    form,
  })

  const tabs = React.useMemo(
    () =>
      buildQuickNpcAuthoringTabs({
        setup,
        buildContext,
        createContext,
        armorClassRules,
        nameTrailingAction: trailingAction,
        nameHint,
      }),
    [armorClassRules, buildContext, createContext, nameHint, setup, trailingAction],
  )

  React.useLayoutEffect(() => {
    onTabsChange(tabs)
  }, [onTabsChange, tabs])

  return null
}

function QuickNpcSubmitPendingSync({
  form,
  createPending,
  onPendingChange,
}: {
  form: UseFormReturn<QuickNpcAuthoringTabFormValues>
  createPending: boolean
  onPendingChange?: (pending: boolean) => void
}) {
  const isSubmitting = form.formState.isSubmitting

  React.useEffect(() => {
    onPendingChange?.(isSubmitting || createPending)
  }, [createPending, isSubmitting, onPendingChange])

  return null
}

/**
 * Quick NPC authoring body — TabbedForm Details / Starting choices after setup.
 */
export function QuickNpcAuthoringForm({
  campaignId,
  buildContext,
  createContext,
  setup,
  initialValues,
  equipmentBaseline,
  onCancel,
  onChangeSetup,
  onSetupSummaryEdit,
  onCreated,
  onPendingChange,
  previewButtonRef,
}: QuickNpcAuthoringFormProps) {
  const queryClient = useQueryClient()
  const rulesetPatch = useRulesetPatch(campaignId).data
  const armorClassRules = rulesetPatch?.mechanics.armorClass
  const createFlowDensity = useCreateFlowFormDensity()
  const { mutateAsync, isSuccess, isPending: createPending } = useCreateNpc()
  const organization =
    createContext.kind === 'organization-member' ? createContext.organization : undefined
  const skipNarrativeGenerationRef = React.useRef(false)
  const [showNarrativeRecovery, setShowNarrativeRecovery] = React.useState(false)
  const [tabs, setTabs] = React.useState<TabbedFormTab[]>(() =>
    buildQuickNpcAuthoringTabs({
      setup,
      buildContext,
      createContext,
      armorClassRules,
    }),
  )

  const schema = React.useMemo(() => quickNpcAuthoringTabSchema(), [])
  const { confirmAdvisories, dialog: advisoryConfirmDialog } = useCharacterBuildAdvisoryConfirm({
    characterKind: buildContext.characterKind,
  })
  const editingLock = useQuickNpcEditingLock()

  const defaultValues = React.useMemo(() => {
    const reconciled = resolveQuickNpcSetupChangeAuthoringState({
      classPackage: readQuickNpcClassPackage(initialValues?.classPackage),
      overrides: initialValues?.startingChoiceOverrides ?? {},
      equipmentSelections: initialValues?.equipmentSelections ?? [],
      previous: equipmentBaseline ?? { level: setup.level },
      next: {
        templateId: setup.npcTemplateId,
        classId: setup.classId,
        level: setup.level,
        rulesetId: buildContext.rulesetId,
      },
      context: buildContext,
    })
    const prunedOverrides = pruneQuickNpcStartingChoiceOverrides({
      setup,
      context: buildContext,
      createContext,
      overrides: reconciled.startingChoiceOverrides,
    })
    const requirementValues = reconcileQuickNpcAuthoringRequirementValues({
      setup,
      context: buildContext,
      equipmentSelections: reconciled.equipmentSelections,
      requiredSpellIds: initialValues?.requiredSpellIds ?? [],
    })

    return {
      ...quickNpcAuthoringTabDefaultValues,
      ...initialValues,
      equipmentSelections: requirementValues.equipmentSelections,
      startingChoiceOverrides: prunedOverrides,
      classPackage: reconciled.classPackage,
      requiredSpellIds: requirementValues.requiredSpellIds,
    }
  }, [buildContext, createContext, equipmentBaseline, initialValues, setup])

  const requirementCategoryKey = React.useMemo(() => {
    const optionSets = buildQuickNpcRequirementOptionSets({
      setup,
      context: buildContext,
      armorClassRules,
    })
    return `${optionSets.weapons.length}:${optionSets.spells.length}`
  }, [buildContext, setup])

  const setupSummaryRows = React.useMemo(
    () =>
      resolveQuickNpcSetupSummaryRows({
        createContext,
        values: setup,
        context: buildContext,
        titles: organization?.members?.titles ?? [],
      }),
    [buildContext, createContext, organization?.members?.titles, setup],
  )

  const { onSubmit, formError } = useAdoptedFormSubmit<QuickNpcAuthoringTabFormValues>(
    async (tabValues) => {
      const validatedSetup = normalizeQuickNpcSetupForValidation(setup, organization)
      if (
        !isQuickNpcSetupStillValid(validatedSetup, buildContext, {
          organization,
        })
      ) {
        onChangeSetup({
          equipmentSelections: tabValues.equipmentSelections,
          requiredSpellIds: tabValues.requiredSpellIds,
          startingChoiceOverrides: tabValues.startingChoiceOverrides,
          classPackage: tabValues.classPackage,
        })
        throw new Error(QUICK_NPC_AUTHORING_SETUP_INVALID_MESSAGE)
      }

      const parsed = schema.parse(tabValues)
      const skipNarrativeGeneration = skipNarrativeGenerationRef.current
      skipNarrativeGenerationRef.current = false

      try {
        const prepared = prepareQuickNpcAuthoringCreate({
          createContext,
          setup: validatedSetup,
          tabValues: parsed,
          buildContext,
        })
        const confirmed = await confirmAdvisories(prepared.advisories)
        if (!confirmed) return

        const input = await resolveQuickNpcAuthoringCreateInput({
          prepared,
          buildContext,
          campaignId,
          queryClient,
          generateNarrativeOnCreate: parsed[QUICK_NPC_GENERATE_NARRATIVE_FIELD_NAME],
          skipNarrativeGeneration,
        })

        setShowNarrativeRecovery(false)
        const npc = await mutateAsync({ campaignId, input })
        await onCreated({ contentType: 'npcs', id: npc.character.id })
      } catch (error) {
        if (isQuickNpcNarrativeGenerationFailedError(error)) {
          setShowNarrativeRecovery(true)
        }
        throw error
      }
    },
    QUICK_NPC_CREATE_FALLBACK_ERROR,
    (error) => {
      if (isQuickNpcNarrativeGenerationFailedError(error)) return error.message
      return formatQuickNpcCreationError(error)
    },
  )

  return (
    <QuickNpcPreparedBuildProvider>
      {advisoryConfirmDialog}
      <TabbedForm<QuickNpcAuthoringTabFormValues>
        onBeforeActiveTabChange={() => {
          if (!editingLock.isLocked) return true
          editingLock.requestFocus()
          return false
        }}
        key={`${setup.npcTemplateId}:${setup.speciesId}:${setup.classId}:${setup.level}:${requirementCategoryKey}`}
        density={createFlowDensity ?? CREATE_FLOW_FORM_DENSITY}
        schema={schema}
        tabs={tabs}
        defaultValues={defaultValues}
        onSubmit={(values, form) => {
          if (editingLock.isLocked) {
            editingLock.requestFocus()
            return
          }
          return onSubmit(values, form)
        }}
        formError={formError ?? null}
        stickyChrome={false}
        externalFooter
        header={(form) => (
          <>
            <QuickNpcAuthoringTabsSync
              form={form}
              armorClassRules={armorClassRules}
              setup={setup}
              buildContext={buildContext}
              createContext={createContext}
              onTabsChange={setTabs}
            />
            <QuickNpcSubmitPendingSync
              form={form}
              createPending={createPending}
              onPendingChange={onPendingChange}
            />
            <QuickNpcPreparedBuildSync
              form={form}
              setup={setup}
              buildContext={buildContext}
              createContext={createContext}
            />
            <SetupSummaryRows
              eyebrow={QUICK_NPC_SETUP_SUMMARY_EYEBROW}
              rows={setupSummaryRows}
              changeLabel={QUICK_NPC_SETUP_CHANGE_LABEL}
              onNavigate={(targetSetId) => {
                if (editingLock.isLocked) {
                  editingLock.requestFocus()
                  return
                }
                onSetupSummaryEdit(
                  targetSetId === QUICK_NPC_BUILD_EXTERNAL_DECISION_ID
                    ? { type: 'external', id: targetSetId }
                    : { type: 'set', id: targetSetId },
                  form.getValues(),
                )
              }}
            />
          </>
        )}
        footer={(form) => {
          const isSubmitting = form.formState.isSubmitting

          return (
            <>
              {showNarrativeRecovery ? (
                <div className="flex flex-col gap-2 pb-2">
                  <Text variant="supporting">
                    Narrative generation failed. Retry or create this NPC without a generated
                    narrative.
                  </Text>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isSubmitting}
                      onClick={() => {
                        setShowNarrativeRecovery(false)
                        void form.handleSubmit((values) => onSubmit(values, form))()
                      }}
                    >
                      {QUICK_NPC_NARRATIVE_RETRY_LABEL}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSubmitting}
                      onClick={() => {
                        skipNarrativeGenerationRef.current = true
                        setShowNarrativeRecovery(false)
                        void form.handleSubmit((values) => onSubmit(values, form))()
                      }}
                    >
                      {QUICK_NPC_CREATE_WITHOUT_NARRATIVE_LABEL}
                    </Button>
                  </div>
                </div>
              ) : null}
              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                <QuickNpcAuthoringPreviewButton
                  buttonRef={previewButtonRef}
                  buildContext={buildContext}
                  createContext={createContext}
                  setup={setup}
                  getAuthoringValues={() => form.getValues()}
                  disabled={isSubmitting}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSubmitting || createPending}
                    onClick={onCancel}
                  >
                    Cancel
                  </Button>
                  <FormShellSubmitButton
                    disabled={isSubmitting || createPending || isSuccess}
                    pending={isSubmitting || createPending}
                    pendingLabel="Creating…"
                  >
                    {QUICK_NPC_CREATE_SUBMIT_LABEL}
                  </FormShellSubmitButton>
                </div>
              </div>
            </>
          )
        }}
      />
    </QuickNpcPreparedBuildProvider>
  )
}
