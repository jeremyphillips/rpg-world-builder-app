import { useCallback, useMemo, useState } from 'react'

import {
  characterBuilderStepSelectionMessages,
  createSpellCatalogContext,
  createEquipmentCatalogContext,
  formatFieldMessage,
  resolvePlayableBuilderContent,
  indexCharacterBuildCatalog,
  resolutionChoiceSets,
  resolveSelectedHeritageOptionId,
  characterBuilderDependentChoiceMessages,
  resolveBuilderHeritageLabels,
} from '@rpg/contracts'
import { Badge, BuilderOptionDetailsSheet, Button, RadioCard, Text } from '@rpg/ui'

import { buildSpeciesContentDisplayImageInput, getContentDisplayImage } from '@/features/content'
import {
  findVocabularyLabel,
  useDamageTypeVocabulary,
  useSenseVocabulary,
} from '@/features/vocabulary'

import {
  findSpeciesHeritageChoiceSet,
  mapHeritageOptionsToDependentCardOptions,
  resolveDependentChoiceSectionCopy,
} from '../../../../lib/builder/builder-dependent-choice.lib'
import {
  buildSpeciesDetailsSheetContent,
  formatSpeciesCardOption,
} from '../../../../lib/builder/builder-option-display.lib'
import {
  DEPENDENT_KIND_HERITAGE,
  formatParentChoiceTitleMeta,
  CHANGE_HERITAGE_LABEL,
} from '../../../../lib/builder/builder-parent-choice-status.lib'
import { BuilderDependentChoiceSection } from '../../fields/dependent-choice-section'
import { OptionCardImage } from '../../../option-card-image/option-card-image'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import type { BuilderStepResolvedProps } from '../../../../lib/builder/builder-step-props.types'
import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'
import { BuilderFeatsSourceDisclosure } from '../feats/builder-feats-source-disclosure'
import { BuilderOptionSheetHeroImage } from '../shared/builder-option-sheet-hero-image'
import { BuilderStepFrame } from '../shared/builder-step-frame'

const ENABLE_INLINE_HERITAGE_SELECTION = false

const HERITAGE_SECTION_ID_PREFIX = 'character-builder-species-heritage'
const SELECT_SPECIES_ACTION_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.selectSpecies(),
)
const SELECTED_SPECIES_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.selectedBadge(),
)

export type SpeciesStepProps = BuilderStepResolvedProps &
  Pick<BuilderStepSessionMutations, 'applyGraphChange'> & {
    onNavigateToStep?: CharacterBuilderNavigateToStep
  }

// fallow-ignore-next-line complexity
export function SpeciesStep({
  resolution,
  validationIssues,
  applyGraphChange,
  onNavigateToStep = () => {},
}: SpeciesStepProps) {
  const { draft, context } = resolution
  const [detailsSpeciesId, setDetailsSpeciesId] = useState<string | null>(null)
  const [heritagePanelExpanded, setHeritagePanelExpanded] = useState(false)
  const resolvedChoiceSets = useMemo(() => resolutionChoiceSets(resolution) ?? [], [resolution])

  const campaignId =
    context.rulesScope.type === 'campaign' ? context.rulesScope.campaignId : undefined
  const { vocabulary: campaignDamageTypes } = useDamageTypeVocabulary(campaignId)
  const { vocabulary: campaignSenses } = useSenseVocabulary(campaignId)
  const resolveCampaignDamageTypeLabel = useCallback(
    (id: string) => findVocabularyLabel(campaignDamageTypes, id),
    [campaignDamageTypes],
  )
  const grantReferences = useMemo(() => {
    const scope = { rulesetId: context.rulesetId, campaignId: campaignId ?? '' }
    return {
      resolveDamageTypeLabel: campaignId ? resolveCampaignDamageTypeLabel : undefined,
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
    campaignId,
    campaignSenses,
    context.rulesetId,
    context.catalog.equipment,
    context.catalog.skillProficiencies,
    resolveCampaignDamageTypeLabel,
  ])

  const spellCatalog = useMemo(() => {
    const spellsById = indexCharacterBuildCatalog(context.catalog).spells
    return createSpellCatalogContext({ status: 'ready', spellsById })
  }, [context.catalog])

  const species = useMemo(() => resolvePlayableBuilderContent(context).species, [context])

  const selectedSpeciesId = draft.species.speciesId
  const selectedSpecies = useMemo(
    () => species.find((entry) => entry.id === selectedSpeciesId) ?? null,
    [selectedSpeciesId, species],
  )

  const heritageChoiceSet = useMemo(() => {
    if (!selectedSpeciesId) return undefined
    return findSpeciesHeritageChoiceSet(resolvedChoiceSets, selectedSpeciesId)
  }, [resolvedChoiceSets, selectedSpeciesId])

  const selectedHeritageOptionId = useMemo(
    () =>
      selectedSpecies
        ? resolveSelectedHeritageOptionId(draft, selectedSpecies, context)
        : undefined,
    [draft, selectedSpecies, context],
  )

  const selectedHeritageOptionLabel = useMemo(() => {
    if (!selectedHeritageOptionId || !heritageChoiceSet) return undefined
    return heritageChoiceSet.options.find((option) => option.id === selectedHeritageOptionId)?.label
  }, [heritageChoiceSet, selectedHeritageOptionId])

  const heritageRequired = heritageChoiceSet?.required === true

  const handleSpeciesSelect = useCallback(
    (speciesId: string) => {
      applyGraphChange({ type: 'setSpecies', speciesId: speciesId || undefined })
      setHeritagePanelExpanded(false)
    },
    [applyGraphChange],
  )

  const heritageSectionCopy = useMemo(
    () =>
      resolveDependentChoiceSectionCopy({
        required: heritageRequired,
        selectedOptionLabel: selectedHeritageOptionLabel,
      }),
    [heritageRequired, selectedHeritageOptionLabel],
  )

  const heritageEmbeddedContent = useMemo(() => {
    if (!ENABLE_INLINE_HERITAGE_SELECTION) return null
    if (!heritageChoiceSet || !selectedSpecies) return null

    return (
      <BuilderDependentChoiceSection
        embedded
        expanded={heritagePanelExpanded}
        onExpandedChange={setHeritagePanelExpanded}
        idPrefix={HERITAGE_SECTION_ID_PREFIX}
        title={heritageChoiceSet.label}
        sectionCopy={heritageSectionCopy}
        dependentKindLabel={DEPENDENT_KIND_HERITAGE}
        options={mapHeritageOptionsToDependentCardOptions(
          selectedSpecies,
          context.catalog.languages,
          spellCatalog,
          grantReferences,
        )}
        value={selectedHeritageOptionId ?? ''}
        onValueChange={(optionId) => {
          applyGraphChange({
            type: 'setHeritage',
            heritageId: optionId,
            choiceSetId: heritageChoiceSet.id,
          })
        }}
      />
    )
  }, [
    context.catalog.languages,
    spellCatalog,
    grantReferences,
    heritageChoiceSet,
    heritagePanelExpanded,
    heritageSectionCopy,
    applyGraphChange,
    selectedHeritageOptionId,
    selectedSpecies,
  ])

  const options = useMemo(
    () =>
      species.map((entry) => {
        const card = formatSpeciesCardOption(entry)
        const isSelected = selectedSpeciesId === entry.id

        const titleMeta =
          ENABLE_INLINE_HERITAGE_SELECTION && isSelected && entry.heritage
            ? formatParentChoiceTitleMeta({
                dependentKindLabel: DEPENDENT_KIND_HERITAGE,
                required: heritageRequired,
                selectedOptionLabel: selectedHeritageOptionLabel,
              })
            : undefined

        const display = getContentDisplayImage(buildSpeciesContentDisplayImageInput(entry))

        return {
          value: entry.id,
          ...card,
          ...(display ? { media: <OptionCardImage display={display} /> } : {}),
          ...(titleMeta ? { titleMeta } : {}),
          ...(isSelected && entry.heritage && heritageEmbeddedContent
            ? {
                embeddedContent: heritageEmbeddedContent,
                embeddedSlotTone: 'panel' as const,
              }
            : {}),
          onDetails: () => setDetailsSpeciesId(entry.id),
        }
      }),
    [
      heritageEmbeddedContent,
      heritageRequired,
      selectedHeritageOptionLabel,
      selectedSpeciesId,
      species,
    ],
  )

  const detailsSpecies = useMemo(
    () => species.find((entry) => entry.id === detailsSpeciesId) ?? null,
    [detailsSpeciesId, species],
  )

  const detailsContent = useMemo(() => {
    if (!detailsSpecies) return null
    return buildSpeciesDetailsSheetContent(
      detailsSpecies,
      context.catalog.languages,
      spellCatalog,
      grantReferences,
    )
  }, [context.catalog.languages, spellCatalog, grantReferences, detailsSpecies])

  const isDetailsSpeciesSelected =
    detailsSpeciesId != null && draft.species.speciesId === detailsSpeciesId
  const detailsSpeciesHasHeritage = detailsSpecies?.heritage != null

  const detailsHeroDisplay = useMemo(() => {
    if (!detailsSpecies) return null
    return getContentDisplayImage(buildSpeciesContentDisplayImageInput(detailsSpecies))
  }, [detailsSpecies])

  if (options.length === 0) {
    return (
      <BuilderStepFrame stepId="species" validationIssues={validationIssues}>
        <Text variant="muted">No species are available for this ruleset.</Text>
      </BuilderStepFrame>
    )
  }

  return (
    <BuilderStepFrame stepId="species" validationIssues={validationIssues}>
      <RadioCard
        density="compact"
        columns="three"
        copyWidth="content"
        value={selectedSpeciesId ?? ''}
        onValueChange={(speciesId) => {
          if (!speciesId) return
          handleSpeciesSelect(speciesId)
        }}
        options={options}
        idPrefix="character-builder-species"
      />

      {selectedSpeciesId ? (
        <BuilderFeatsSourceDisclosure
          resolution={resolution}
          groupId="origin"
          onNavigateToStep={onNavigateToStep}
        />
      ) : null}

      {selectedSpecies?.heritage && selectedSpecies.heritage.choose > 1 ? (
        <Text variant="supporting">
          {formatFieldMessage(
            characterBuilderDependentChoiceMessages.multipleUnsupported({
              group: resolveBuilderHeritageLabels(selectedSpecies.heritage.name).group,
            }),
          )}
        </Text>
      ) : null}
      {detailsContent ? (
        <BuilderOptionDetailsSheet
          open={detailsSpeciesId != null}
          onOpenChange={(open) => {
            if (!open) setDetailsSpeciesId(null)
          }}
          heroImage={
            detailsHeroDisplay ? (
              <BuilderOptionSheetHeroImage display={detailsHeroDisplay} />
            ) : undefined
          }
          title={detailsContent.title}
          eyebrow={detailsContent.eyebrow}
          descriptionHtml={detailsContent.descriptionHtml}
          metadata={detailsContent.metadata}
          sections={detailsContent.sections}
          primaryAction={
            isDetailsSpeciesSelected ? (
              detailsSpeciesHasHeritage && ENABLE_INLINE_HERITAGE_SELECTION ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge appearance="soft" tone="neutral">
                    {SELECTED_SPECIES_LABEL}
                  </Badge>
                  <Button
                    variant="primary"
                    type="button"
                    onClick={() => {
                      setDetailsSpeciesId(null)
                      setHeritagePanelExpanded(true)
                    }}
                  >
                    {CHANGE_HERITAGE_LABEL}
                  </Button>
                </div>
              ) : (
                <Badge appearance="soft" tone="neutral">
                  {SELECTED_SPECIES_LABEL}
                </Badge>
              )
            ) : (
              <Button
                variant="primary"
                type="button"
                onClick={() => {
                  if (!detailsSpeciesId) return
                  handleSpeciesSelect(detailsSpeciesId)
                  setDetailsSpeciesId(null)
                }}
              >
                {SELECT_SPECIES_ACTION_LABEL}
              </Button>
            )
          }
        />
      ) : null}
    </BuilderStepFrame>
  )
}
