import { useMemo } from 'react'

import {
  resolveBuilderAbilityScoreBreakdown,
  type CharacterBuildCatalogIndex,
  type CharacterBuildContext,
  type CharacterBuildPreview,
  type CharacterBuilderDraft,
  type ChoiceSet,
  type ChoiceSetStatus,
} from '@rpg/contracts'
import { ActionIcon, PreviewRail, type PreviewRailLayout } from '@rpg/ui'
import { ContentPreviewRailMedia } from '@/features/content'
import { resolveCharacterDisplayImageForSurface } from '../../../../../lib/display/resolve-character-display-image'

import { getBuilderDraftNarrative } from '../../../../../lib/builder-preview/character-builder-preview-panel.lib'
import type { BuilderPreviewRailProjection } from '../../../../../lib/builder-preview/builder-preview-projection.lib'
import {
  BUILDER_PREVIEW_HEADER_TITLE,
  BUILDER_PREVIEW_CHARACTER_SHEET_HELPER,
  BUILDER_PREVIEW_CHARACTER_SHEET_LABEL,
  BUILDER_PREVIEW_SECTIONS_DESCRIPTION,
  BUILDER_PREVIEW_SECTIONS_TITLE,
} from '../../../../../lib/builder-preview/builder-preview-rail-copy'
import {
  CharacterBuilderPreviewAbilitiesBody,
  CharacterBuilderPreviewCombatBody,
  CharacterBuilderPreviewEquipmentBody,
  CharacterBuilderPreviewNarrativeBody,
  CharacterBuilderPreviewProficienciesBody,
  CharacterBuilderPreviewSpellsBody,
} from './preview-rail-section-bodies'

export type CharacterBuilderPreviewRailViewProps = {
  chrome: 'card' | 'plain'
  layout?: PreviewRailLayout
  hideHeader?: boolean
  projection: BuilderPreviewRailProjection
  preview: CharacterBuildPreview
  draft: CharacterBuilderDraft
  context: CharacterBuildContext
  catalogIndex: CharacterBuildCatalogIndex
  resolvedChoiceSets: readonly ChoiceSet[]
  choiceSetStatuses: readonly ChoiceSetStatus[]
  openSectionId: string
  onOpenSectionChange: (value: string) => void
  onPreviewCharacterSheet?: () => void
}

function CharacterBuilderPreviewSectionBody({
  sectionId,
  projection,
  preview,
  draft,
  catalogIndex,
  resolvedChoiceSets,
  choiceSetStatuses,
  context,
}: {
  sectionId: string
  projection: BuilderPreviewRailProjection
  preview: CharacterBuildPreview
  draft: CharacterBuilderDraft
  catalogIndex: CharacterBuildCatalogIndex
  resolvedChoiceSets: readonly ChoiceSet[]
  choiceSetStatuses: readonly ChoiceSetStatus[]
  context: CharacterBuildContext
}) {
  const abilityBreakdown = useMemo(
    () => resolveBuilderAbilityScoreBreakdown(draft, catalogIndex, context),
    [catalogIndex, context, draft],
  )

  switch (sectionId) {
    case 'narrative':
      return <CharacterBuilderPreviewNarrativeBody narrative={getBuilderDraftNarrative(draft)} />
    case 'combat':
      return <CharacterBuilderPreviewCombatBody preview={preview} />
    case 'abilities':
      return (
        <CharacterBuilderPreviewAbilitiesBody
          preview={preview}
          abilityBreakdown={abilityBreakdown}
        />
      )
    case 'proficiencies':
      return (
        <CharacterBuilderPreviewProficienciesBody
          preview={preview}
          catalogIndex={catalogIndex}
          resolvedChoiceSets={resolvedChoiceSets}
          choiceSetStatuses={choiceSetStatuses}
          hasCharacterClass={projection.hasCharacterClass}
        />
      )
    case 'equipment':
      return (
        <CharacterBuilderPreviewEquipmentBody
          preview={preview}
          hasCharacterClass={projection.hasCharacterClass}
        />
      )
    case 'spells':
      return (
        <CharacterBuilderPreviewSpellsBody
          draft={draft}
          resolvedChoiceSets={resolvedChoiceSets}
          hasCharacterClass={projection.hasCharacterClass}
          spellcastingActive={projection.spellcastingActive}
        />
      )
    default:
      return null
  }
}

export function CharacterBuilderPreviewRailView({
  chrome,
  layout = 'fill',
  hideHeader = false,
  projection,
  preview,
  draft,
  context,
  catalogIndex,
  resolvedChoiceSets,
  choiceSetStatuses,
  openSectionId,
  onOpenSectionChange,
  onPreviewCharacterSheet,
}: CharacterBuilderPreviewRailViewProps) {
  return (
    <PreviewRail chrome={chrome} layout={layout}>
      {hideHeader ? null : (
        <PreviewRail.Header
          title={BUILDER_PREVIEW_HEADER_TITLE}
          badge={<PreviewRail.DraftBadge />}
        />
      )}
      <PreviewRail.Identity
        media={
          <ContentPreviewRailMedia
            displayImage={resolveCharacterDisplayImageForSurface(draft.identity)}
            fallback="character"
          />
        }
        name={projection.identity.name}
        status={projection.identity.statusLine}
        facts={projection.identity.facts}
      />
      <PreviewRail.ScrollRegion>
        <PreviewRail.Sections
          title={BUILDER_PREVIEW_SECTIONS_TITLE}
          description={BUILDER_PREVIEW_SECTIONS_DESCRIPTION}
          value={openSectionId}
          onValueChange={onOpenSectionChange}
        >
          {projection.sections.map((section) => (
            <PreviewRail.Section
              key={section.id}
              id={section.id}
              label={section.label}
              marker={section.marker}
              {...(section.status ? { status: section.status } : {})}
              {...(section.statusTone ? { statusTone: section.statusTone } : {})}
              expandable={section.expandable}
            >
              {section.expandable ? (
                <CharacterBuilderPreviewSectionBody
                  sectionId={section.id}
                  projection={projection}
                  preview={preview}
                  draft={draft}
                  context={context}
                  catalogIndex={catalogIndex}
                  resolvedChoiceSets={resolvedChoiceSets}
                  choiceSetStatuses={choiceSetStatuses}
                />
              ) : null}
            </PreviewRail.Section>
          ))}
        </PreviewRail.Sections>
      </PreviewRail.ScrollRegion>
      <PreviewRail.Footer>
        <PreviewRail.StatusPanel {...projection.footerPanel} />
        {onPreviewCharacterSheet ? (
          <PreviewRail.Action
            label={BUILDER_PREVIEW_CHARACTER_SHEET_LABEL}
            helperText={BUILDER_PREVIEW_CHARACTER_SHEET_HELPER}
            icon={<ActionIcon action="view" size="lg" />}
            onClick={onPreviewCharacterSheet}
          />
        ) : null}
      </PreviewRail.Footer>
    </PreviewRail>
  )
}
