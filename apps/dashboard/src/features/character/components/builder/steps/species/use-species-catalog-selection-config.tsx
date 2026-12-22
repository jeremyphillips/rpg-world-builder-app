import { useCallback, useMemo } from 'react'

import {
  characterBuilderDependentChoiceMessages,
  characterBuilderStepSelectionMessages,
  createSpellCatalogContext,
  createEquipmentCatalogContext,
  formatFieldMessage,
  heritageChoiceKey,
  indexCharacterBuildCatalog,
  type CharacterBuilderDraft,
  resolutionChoiceSets,
  resolveBuilderHeritageLabels,
  resolvePlayableBuilderContent,
  resolveSelectedHeritageOptionId,
} from '@rpg/contracts'
import { formatCatalogInvalidChildRepairCopy } from '../../../../lib/builder/format-catalog-invalid-child-repair.lib'
import { Text } from '@rpg/ui'

import {
  buildSpeciesContentDisplayImageInput,
  buildSpeciesDetailViewModel,
  getContentDisplayImage,
} from '@/features/content'
import {
  findVocabularyLabel,
  useDamageTypeVocabulary,
  useSenseVocabulary,
} from '@/features/vocabulary'

import {
  findSpeciesHeritageChoiceSet,
  mapHeritageOptionsToDependentCardOptions,
} from '../../../../lib/builder/builder-dependent-choice.lib'
import {
  buildSpeciesDetailsSheetContent,
  formatSpeciesCardOption,
} from '../../../../lib/builder/builder-option-display.lib'
import { buildBuilderSpeciesVocabulary } from '../../../../lib/builder/builder-species-option-display.lib'
import type { BuilderStepResolvedProps } from '../../../../lib/builder/builder-step-props.types'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'

import type {
  BuilderCatalogSelectionConfig,
  BuilderCatalogSelectionOptionModel,
} from '../shared/catalog-selection/builder-catalog-selection.types'

type BuilderSessionGraphResult = ReturnType<BuilderStepSessionMutations['applyGraphChange']>
import { BuilderOptionSheetHeroImage } from '../shared/builder-option-sheet-hero-image'
import { OptionCardImage } from '../../../option-card-image/option-card-image'

const unchanged: BuilderSessionGraphResult = { kind: 'unchanged' }

/** Stored heritage id for repair UI — includes unsupported multi-choice drafts. */
function resolveAdapterStoredHeritageOptionId(
  draft: CharacterBuilderDraft,
  speciesId: string,
  choose: number | undefined,
): string | undefined {
  if (speciesId !== draft.species.speciesId) return undefined
  if (draft.species.heritageId) return draft.species.heritageId
  const selected = draft.choiceSelections[heritageChoiceKey(speciesId)]
  if (!selected?.length) return undefined
  if (choose === 1) return selected.length === 1 ? selected[0] : undefined
  return selected[0]
}

export function useSpeciesCatalogSelectionConfig({
  resolution,
  applyGraphChange,
}: BuilderStepResolvedProps &
  Pick<BuilderStepSessionMutations, 'applyGraphChange'>): BuilderCatalogSelectionConfig {
  const { draft, context } = resolution
  const resolvedChoiceSets = useMemo(() => resolutionChoiceSets(resolution) ?? [], [resolution])
  const campaignId =
    context.rulesScope.type === 'campaign' ? context.rulesScope.campaignId : undefined

  const { vocabulary: campaignDamageTypes } = useDamageTypeVocabulary(campaignId)
  const { vocabulary: campaignSenses } = useSenseVocabulary(campaignId)

  const grantReferences = useMemo(() => {
    const scope = { rulesetId: context.rulesetId, campaignId: campaignId ?? '' }
    return {
      resolveDamageTypeLabel: campaignId
        ? (id: string) => findVocabularyLabel(campaignDamageTypes, id)
        : undefined,
      resolveSenseLabel: campaignId
        ? (type: string) => findVocabularyLabel(campaignSenses, type)
        : undefined,
      equipmentReferences: {
        scope,
        catalog: createEquipmentCatalogContext({
          status: 'ready',
          scope,
          equipmentById: new Map(context.catalog.equipment.map((item) => [item.id, item])),
        }),
      },
      resolveSkillName: (slug: string) =>
        context.catalog.skillProficiencies.find((skill) => skill.slug === slug)?.name,
    }
  }, [
    campaignDamageTypes,
    campaignId,
    campaignSenses,
    context.catalog.equipment,
    context.catalog.skillProficiencies,
    context.rulesetId,
  ])

  const spellCatalog = useMemo(() => {
    const spellsById = indexCharacterBuildCatalog(context.catalog).spells
    return createSpellCatalogContext({ status: 'ready', spellsById })
  }, [context.catalog])

  const speciesList = useMemo(() => resolvePlayableBuilderContent(context).species, [context])

  const committedParentId = draft.species.speciesId
  const selectedSpecies = useMemo(
    () => speciesList.find((entry) => entry.id === committedParentId) ?? null,
    [committedParentId, speciesList],
  )

  const heritageChoiceSet = useMemo(() => {
    if (!committedParentId) return undefined
    return findSpeciesHeritageChoiceSet(resolvedChoiceSets, committedParentId)
  }, [committedParentId, resolvedChoiceSets])

  const heritageLabels = useMemo(
    () => resolveBuilderHeritageLabels(heritageChoiceSet?.label ?? selectedSpecies?.heritage?.name),
    [heritageChoiceSet?.label, selectedSpecies?.heritage?.name],
  )

  const parentCopy = useMemo(
    () => ({
      emptyPoolMessage: formatFieldMessage(characterBuilderStepSelectionMessages.emptySpecies()),
      parentSelectLabel: formatFieldMessage(characterBuilderStepSelectionMessages.selectSpecies()),
      parentChangeLabel: formatFieldMessage(characterBuilderStepSelectionMessages.changeSpecies()),
      parentComparisonHeading: formatFieldMessage(
        characterBuilderStepSelectionMessages.changeSpecies(),
      ),
      comparisonListHeading: formatFieldMessage(
        characterBuilderStepSelectionMessages.availableSpecies(),
      ),
    }),
    [],
  )

  const buildParentOption = useCallback(
    (entry: (typeof speciesList)[number]): BuilderCatalogSelectionOptionModel => {
      const card = formatSpeciesCardOption(entry)
      const display = getContentDisplayImage(buildSpeciesContentDisplayImageInput(entry))
      const sheet = buildSpeciesDetailsSheetContent(
        entry,
        context.catalog.languages,
        spellCatalog,
        grantReferences,
      )
      return {
        id: entry.id,
        entity: {
          heading: card.label,
          description: card.description,
          supportingMetadata: card.summaryLines,
        },
        leadMedia: display ? <OptionCardImage display={display} /> : undefined,
        sheet: {
          title: sheet.title,
          eyebrow: sheet.eyebrow,
          descriptionHtml: sheet.descriptionHtml,
          metadata: sheet.metadata,
          sections: sheet.sections,
          heroImage: display ? <BuilderOptionSheetHeroImage display={display} /> : undefined,
          selectLabel: parentCopy.parentSelectLabel,
        },
      }
    },
    [context.catalog.languages, grantReferences, parentCopy.parentSelectLabel, spellCatalog],
  )

  const parentOptions = useMemo(
    () => speciesList.map((entry) => buildParentOption(entry)),
    [buildParentOption, speciesList],
  )

  const childSelectLabel = formatFieldMessage(
    characterBuilderStepSelectionMessages.selectChildWithAction({
      action: heritageLabels.action,
    }),
  )
  const childChangeLabel = formatFieldMessage(
    characterBuilderStepSelectionMessages.changeChildWithAction({
      action: heritageLabels.action,
    }),
  )
  const childRemoveDirectLabel = formatFieldMessage(
    characterBuilderStepSelectionMessages.removeDirect(),
  )
  const childRemoveOverflowLabel = formatFieldMessage(
    characterBuilderStepSelectionMessages.removeChildWithAction({
      action: heritageLabels.action,
    }),
  )

  const childOptions = useMemo((): BuilderCatalogSelectionOptionModel[] => {
    if (!selectedSpecies || !heritageChoiceSet || selectedSpecies.heritage?.choose !== 1) return []
    const cardOptions = mapHeritageOptionsToDependentCardOptions(
      selectedSpecies,
      context.catalog.languages,
      spellCatalog,
      grantReferences,
    )
    const vocabulary = buildBuilderSpeciesVocabulary(
      context.catalog.languages,
      spellCatalog,
      grantReferences,
    )
    const detailVm = buildSpeciesDetailViewModel(selectedSpecies, vocabulary)
    const heritageItems =
      detailVm.sections.find((section) => section.id === 'heritage')?.items ?? []

    return heritageChoiceSet.options
      .map((playable) => {
        const card = cardOptions.find((row) => row.value === playable.id)
        const detail = heritageItems.find((item) => item.id === playable.id)
        if (!card) return null
        return {
          id: playable.id,
          entity: {
            heading: card.label,
            description: card.summaryLines?.join(' '),
          },
          sheet: {
            title: detail?.title ?? card.label,
            eyebrow: heritageLabels.group,
            descriptionHtml: undefined,
            sections: detail
              ? [
                  {
                    title: heritageLabels.group,
                    items: [
                      {
                        title: detail.title,
                        body: detail.summaryLines?.length
                          ? detail.summaryLines.join(' ')
                          : undefined,
                      },
                    ],
                  },
                ]
              : undefined,
            selectLabel: childSelectLabel,
          },
        } satisfies BuilderCatalogSelectionOptionModel
      })
      .filter((row): row is BuilderCatalogSelectionOptionModel => row != null)
  }, [
    childSelectLabel,
    context.catalog.languages,
    grantReferences,
    heritageChoiceSet,
    heritageLabels.group,
    selectedSpecies,
    spellCatalog,
  ])

  const storedHeritageId = useMemo(() => {
    if (!selectedSpecies) return undefined
    return resolveAdapterStoredHeritageOptionId(
      draft,
      selectedSpecies.id,
      selectedSpecies.heritage?.choose,
    )
  }, [draft, selectedSpecies])

  const playableHeritageId = useMemo(() => {
    if (!selectedSpecies) return undefined
    return resolveSelectedHeritageOptionId(draft, selectedSpecies, context)
  }, [context, draft, selectedSpecies])

  const invalidCommittedChild = useMemo(() => {
    if (!selectedSpecies || !storedHeritageId || playableHeritageId) return undefined
    const hasAlternatives = childOptions.length > 0
    if (!heritageChoiceSet) {
      return formatCatalogInvalidChildRepairCopy({
        variant: 'group_verification_failed',
        group: heritageLabels.group,
      })
    }
    return formatCatalogInvalidChildRepairCopy({
      variant: 'verified_unavailable',
      kind: heritageLabels.action,
      hasAlternatives,
    })
  }, [
    childOptions.length,
    heritageChoiceSet,
    heritageLabels.action,
    heritageLabels.group,
    playableHeritageId,
    selectedSpecies,
    storedHeritageId,
  ])

  const childHeading = formatFieldMessage(
    characterBuilderStepSelectionMessages.childOptionalHeading({
      label: heritageLabels.group,
    }),
  )

  const onSelectParent = useCallback(
    (speciesId: string) => applyGraphChange({ type: 'setSpecies', speciesId }),
    [applyGraphChange],
  )

  const onSelectChild = useCallback(
    (heritageId: string) => {
      if (!committedParentId) return unchanged
      return applyGraphChange({
        type: 'setHeritage',
        heritageId,
        choiceSetId: heritageChoiceKey(committedParentId),
      })
    },
    [applyGraphChange, committedParentId],
  )

  const onClearChild = useCallback(() => {
    if (!committedParentId) return unchanged
    return applyGraphChange({
      type: 'setHeritage',
      heritageId: undefined,
      choiceSetId: heritageChoiceKey(committedParentId),
    })
  }, [applyGraphChange, committedParentId])

  const unsupportedNotice =
    selectedSpecies?.heritage && selectedSpecies.heritage.choose > 1 ? (
      <Text variant="supporting">
        {formatFieldMessage(
          characterBuilderDependentChoiceMessages.multipleUnsupported({
            group: heritageLabels.group,
          }),
        )}
      </Text>
    ) : undefined

  const childCopy = useMemo(
    () => ({
      heading: childHeading,
      changeLabel: childChangeLabel,
      removeLabel: childRemoveDirectLabel,
      removeOverflowLabel: childRemoveOverflowLabel,
      selectLabel: childSelectLabel,
      comparisonHeading: childChangeLabel,
    }),
    [
      childChangeLabel,
      childHeading,
      childRemoveDirectLabel,
      childRemoveOverflowLabel,
      childSelectLabel,
    ],
  )

  const childState = useMemo((): BuilderCatalogSelectionConfig['child'] => {
    const repairOnlyRegion =
      invalidCommittedChild != null
        ? {
            kind: 'region' as const,
            copy: childCopy,
            options: [] as BuilderCatalogSelectionOptionModel[],
            committedOptionId: storedHeritageId,
            invalidCommittedChild,
          }
        : undefined

    if (!selectedSpecies || !selectedSpecies.heritage) {
      return repairOnlyRegion ?? { kind: 'hidden' }
    }
    if (selectedSpecies.heritage.choose !== 1) {
      return repairOnlyRegion ?? { kind: 'hidden' }
    }
    if (!heritageChoiceSet && storedHeritageId == null) {
      return { kind: 'hidden' }
    }
    if (childOptions.length === 0 && storedHeritageId == null) {
      return { kind: 'hidden' }
    }

    return {
      kind: 'region',
      copy: childCopy,
      options: childOptions,
      committedOptionId: storedHeritageId,
      invalidCommittedChild,
    }
  }, [
    childCopy,
    childOptions,
    heritageChoiceSet,
    invalidCommittedChild,
    selectedSpecies,
    storedHeritageId,
  ])

  return {
    stepId: 'species',
    parentCopy,
    parentOptions,
    committedParentId,
    child: childState,
    unsupportedNotice,
    onSelectParent,
    onSelectChild,
    onClearChild,
  }
}
