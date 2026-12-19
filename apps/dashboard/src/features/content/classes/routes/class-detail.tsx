import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import {
  CLASS_PROGRESSION_TABLE_LABEL,
  createEquipmentCatalogContext,
  type CharacterClass,
  type SkillProficiency,
  type Subclass,
} from '@rpg/contracts'

import {
  formatContentNotFoundMessage,
  formatContentListLoadErrorMessage,
} from '@/features/content/lib/content-type-labels'
import { useCampaignRules } from '@/features/campaign'
import { useRulesetPatch } from '@/features/homebrew'
import { resolveCampaignSpellcastingProgression } from '@/lib/campaign-spellcasting-progression.lib'
import { useSetBreadcrumbLabel } from '@/components/layout/breadcrumb/use-breadcrumb-label'
import { useClasses } from '../hooks/use-classes'
import { useSubclasses } from '../hooks/use-subclasses'
import { useSkillProficiencies } from '../../skill-proficiencies/hooks/use-skill-proficiencies'
import { ContentStatusNameBadge } from '../../lib/overview/content-status-name-badge'
import { ContentDetailResolver } from '../../lib/detail/page/content-detail-resolver'
import { contentEditHref } from '../../lib/detail/page/content-edit-href'
import {
  getContentDisplayImage,
  resolveDashboardDetailDisplayFallback,
} from '../../lib/detail/page/content-display-image'
import { buildClassContentDisplayImageInput } from '../../lib/detail/page/content-display-image-input'
import { ContentUsageReferencesSection } from '../../lib/usage/content-usage-references-section'
import { ClassProgressionTable } from '../components/detail/class-progression-table'
import { ClassDetailBody } from '../components/detail/class-detail-body'
import { ContentDetailSection } from '../../lib/detail/page/content-detail-section'
import {
  buildClassDetailViewModel,
  buildClassEquipmentVocabulary,
  projectVisibleClassFeatures,
} from '../lib/class-display'
import { useEquipment } from '../../equipment/hooks/use-equipment'
import { useSpells } from '../../spells/hooks/use-spells'

type ClassDetailContentProps = {
  characterClass: CharacterClass
  campaignId: string
  classId: string
  subclasses: Subclass[]
  subclassesPending?: boolean
  subclassesLoadingError?: boolean
  skillProficiencies: SkillProficiency[]
  skillsPending: boolean
  skillsLoadingError?: boolean
  showProgressionTable?: boolean
}

export function ClassDetailContent({
  characterClass,
  campaignId,
  classId,
  subclasses,
  subclassesPending = false,
  subclassesLoadingError = false,
  skillProficiencies,
  skillsPending,
  skillsLoadingError = false,
  showProgressionTable = true,
}: ClassDetailContentProps) {
  useSetBreadcrumbLabel(characterClass.name)
  const campaignRules = useCampaignRules(campaignId)
  const { data: rulesetPatch } = useRulesetPatch(campaignId)
  const spellcastingProgression = useMemo(
    () =>
      resolveCampaignSpellcastingProgression(
        characterClass.rulesetId,
        rulesetPatch?.characterCreation.progression.spellcasting,
      ),
    [characterClass.rulesetId, rulesetPatch?.characterCreation.progression.spellcasting],
  )
  const subclassingEnabled = campaignRules.subclassing.enabled
  const spellsQuery = useSpells(campaignId)
  const spellsById = useMemo(
    () => new Map(spellsQuery.data?.map((spell) => [spell.id, spell]) ?? []),
    [spellsQuery.data],
  )
  const visibleFeatures = projectVisibleClassFeatures(characterClass.features, {
    subclassingEnabled,
  })

  const equipmentQuery = useEquipment(campaignId)
  const vocabulary = useMemo(() => {
    const scope = { rulesetId: characterClass.rulesetId, campaignId }
    const catalog = createEquipmentCatalogContext({
      status: equipmentQuery.isError ? 'error' : equipmentQuery.isPending ? 'pending' : 'ready',
      scope,
      equipmentById: new Map(equipmentQuery.data?.map((item) => [item.id, item])),
    })
    return {
      ...buildClassEquipmentVocabulary(catalog, scope),
      resolveSkillName: (id: string) => skillProficiencies.find((skill) => skill.slug === id)?.name,
    }
  }, [
    campaignId,
    characterClass.rulesetId,
    equipmentQuery.data,
    equipmentQuery.isError,
    equipmentQuery.isPending,
    skillProficiencies,
  ])

  const viewModel = buildClassDetailViewModel(characterClass, vocabulary, {
    surface: 'content-detail',
    features: visibleFeatures,
    characterClass,
    spellcastingProgression,
    spellCatalogStatus: spellsQuery.isError ? 'error' : spellsQuery.isPending ? 'pending' : 'ready',
    spellsById,
  })

  return (
    <ClassDetailBody
      name={characterClass.name}
      nameBadge={<ContentStatusNameBadge status={characterClass.status} />}
      displayImage={getContentDisplayImage(
        buildClassContentDisplayImageInput(characterClass, 'detail'),
      )}
      displayFallback={resolveDashboardDetailDisplayFallback('class')}
      imageName={characterClass.name}
      viewModel={viewModel}
      subclasses={subclasses}
      subclassesPending={subclassesPending}
      subclassesLoadingError={subclassesLoadingError}
      subclassingEnabled={subclassingEnabled}
      campaignId={campaignId}
      skillProficiencies={skillProficiencies}
      skillsPending={skillsPending}
      skillsLoadingError={skillsLoadingError}
      vocabulary={vocabulary}
      editHref={contentEditHref('classes', campaignId, classId)}
      progressionTable={
        showProgressionTable ? (
          <ContentDetailSection
            heading={CLASS_PROGRESSION_TABLE_LABEL}
            headingId="progression-heading"
            bodyLayout="flush"
          >
            <ClassProgressionTable
              characterClass={characterClass}
              spellcastingProgression={spellcastingProgression}
              campaignRules={campaignRules}
            />
          </ContentDetailSection>
        ) : null
      }
    >
      <ContentUsageReferencesSection
        campaignId={campaignId}
        routeKey="classes"
        entityId={classId}
      />
    </ClassDetailBody>
  )
}

export function ClassDetail() {
  const { campaignId = '', classId = '' } = useParams<{ campaignId: string; classId: string }>()
  const { data: classes = [], isPending, isError } = useClasses(campaignId)
  const subclassesQuery = useSubclasses(campaignId, classId)
  const skillsQuery = useSkillProficiencies(campaignId)

  return (
    <ContentDetailResolver
      isPending={isPending}
      isError={isError}
      items={classes}
      itemId={classId}
      contentTypeKey="classes"
      campaignId={campaignId}
      loadErrorLabel={formatContentListLoadErrorMessage('classes')}
      notFoundLabel={formatContentNotFoundMessage('classes')}
    >
      {(characterClass) => (
        <ClassDetailContent
          characterClass={characterClass}
          campaignId={campaignId}
          classId={classId}
          subclasses={subclassesQuery.data ?? []}
          subclassesPending={subclassesQuery.isPending}
          subclassesLoadingError={subclassesQuery.isLoadingError}
          skillProficiencies={skillsQuery.data ?? []}
          skillsPending={skillsQuery.isPending}
          skillsLoadingError={skillsQuery.isError}
        />
      )}
    </ContentDetailResolver>
  )
}
