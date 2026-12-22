import {
  ABILITY_IDS,
  getProficiencyDomainCompactLabel,
  type BuilderAbilityScoreBreakdown,
  type CharacterBuildCatalogIndex,
  type CharacterBuildPreview,
  type CharacterBuilderDraft,
  type CharacterNarrative,
  type ChoiceSet,
  type ChoiceSetStatus,
} from '@rpg/contracts'
import { RichTextContent, Text } from '@rpg/ui'

import {
  formatPreviewLanguagesSubsection,
  formatPreviewSavingThrowsSubsection,
  formatPreviewSkillsSubsection,
  formatPreviewToolsSubsection,
} from '../../../../../lib/builder-preview/format-preview-proficiency-subsection.lib'
import { sumProficiencyPreviewRemainingCount } from '../../../../../lib/builder-preview/preview-proficiency-choice-status.lib'
import {
  formatDerivedArmorClass,
  formatAbilityScoreAdjustmentFooter,
  formatPreviewAbilityCell,
  formatPreviewOptionalNumber,
  formatPreviewSpellsSubsection,
  resolveEquipmentPreviewEmptyHint,
  resolveProficienciesSectionHint,
} from '../../../../../lib/builder-preview/character-builder-preview-panel.lib'
import {
  CharacterBuilderPreviewSectionContent,
  CharacterBuilderPreviewSubsection,
  CharacterBuilderPreviewSubsectionHint,
} from './preview-section-content'
function PreviewStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="dash-builder-stat dash-builder-stat--compact">
      <dt className="text-style-caption">{label}</dt>
      <dd className="text-style-label">{value}</dd>
    </div>
  )
}

function PreviewProficiencySubsectionContent({
  resolvedText,
  emptyHint,
  remainingText,
}: {
  resolvedText: string | null
  emptyHint: string | null
  remainingText?: string | null
}) {
  return (
    <div className="space-y-1">
      {resolvedText ? <Text variant="supporting">{resolvedText}</Text> : null}
      {emptyHint ? (
        <CharacterBuilderPreviewSubsectionHint>{emptyHint}</CharacterBuilderPreviewSubsectionHint>
      ) : null}
      {remainingText ? (
        <CharacterBuilderPreviewSubsectionHint>
          {remainingText}
        </CharacterBuilderPreviewSubsectionHint>
      ) : null}
    </div>
  )
}

export function CharacterBuilderPreviewNarrativeBody({
  narrative,
}: {
  narrative: CharacterNarrative | undefined
}) {
  return (
    <CharacterBuilderPreviewSectionContent>
      <dl className="space-y-2 text-sm">
        {narrative?.personalityTraits?.length ? (
          <div>
            <dt className="text-muted-foreground">Personality traits</dt>
            <dd>{narrative.personalityTraits.join(', ')}</dd>
          </div>
        ) : null}
        {narrative?.ideals?.length ? (
          <div>
            <dt className="text-muted-foreground">Ideals</dt>
            <dd>{narrative.ideals.join(', ')}</dd>
          </div>
        ) : null}
        {narrative?.bonds?.length ? (
          <div>
            <dt className="text-muted-foreground">Bonds</dt>
            <dd>{narrative.bonds.join(', ')}</dd>
          </div>
        ) : null}
        {narrative?.flaws?.length ? (
          <div>
            <dt className="text-muted-foreground">Flaws</dt>
            <dd>{narrative.flaws.join(', ')}</dd>
          </div>
        ) : null}
        {narrative?.backstory?.trim() ? (
          <div>
            <dt className="text-muted-foreground">Backstory</dt>
            <dd>
              <RichTextContent html={narrative.backstory} size="sm" tone="muted" />
            </dd>
          </div>
        ) : null}
      </dl>
    </CharacterBuilderPreviewSectionContent>
  )
}

export function CharacterBuilderPreviewCombatBody({ preview }: { preview: CharacterBuildPreview }) {
  return (
    <CharacterBuilderPreviewSectionContent>
      <div className="flex flex-col gap-3">
        <dl className="grid grid-cols-2 gap-3">
          <PreviewStat label="HP" value={formatPreviewOptionalNumber(preview.maxHp)} />
          <PreviewStat label="AC" value={formatDerivedArmorClass(preview.ac)} />
        </dl>
        <dl>
          <PreviewStat
            label="Proficiency bonus"
            value={formatPreviewOptionalNumber(preview.proficiencyBonus, '+')}
          />
        </dl>
      </div>
    </CharacterBuilderPreviewSectionContent>
  )
}

export function CharacterBuilderPreviewAbilitiesBody({
  preview,
  abilityBreakdown,
}: {
  preview: CharacterBuildPreview
  abilityBreakdown?: BuilderAbilityScoreBreakdown
}) {
  return (
    <CharacterBuilderPreviewSectionContent>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ABILITY_IDS.map((ability) => {
          const entry = preview.abilityScores[ability]
          const footer = formatAbilityScoreAdjustmentFooter(
            abilityBreakdown?.base[ability],
            abilityBreakdown?.bonusByAbility[ability] ?? 0,
          )
          return (
            <div key={ability} className="dash-builder-stat dash-builder-stat--compact">
              <dt className="text-style-caption">{ability.toUpperCase()}</dt>
              <dd className="text-style-label">
                {formatPreviewAbilityCell(entry?.score, entry?.modifier, footer)}
              </dd>
            </div>
          )
        })}
      </dl>
    </CharacterBuilderPreviewSectionContent>
  )
}

export function CharacterBuilderPreviewProficienciesBody({
  preview,
  catalogIndex,
  resolvedChoiceSets,
  choiceSetStatuses,
  hasCharacterClass,
}: {
  preview: CharacterBuildPreview
  catalogIndex: CharacterBuildCatalogIndex
  resolvedChoiceSets: readonly ChoiceSet[]
  choiceSetStatuses: readonly ChoiceSetStatus[]
  hasCharacterClass: boolean
}) {
  const skillChoicesRemaining = sumProficiencyPreviewRemainingCount(
    resolvedChoiceSets,
    choiceSetStatuses,
    'skillProficiency',
  )
  const languageChoicesRemaining = sumProficiencyPreviewRemainingCount(
    resolvedChoiceSets,
    choiceSetStatuses,
    'language',
  )
  const toolChoicesRemaining = sumProficiencyPreviewRemainingCount(
    resolvedChoiceSets,
    choiceSetStatuses,
    'toolProficiency',
  )
  const sectionHint = resolveProficienciesSectionHint({ hasCharacterClass })

  return (
    <CharacterBuilderPreviewSectionContent layout="subsections" hint={sectionHint || undefined}>
      <CharacterBuilderPreviewSubsection title="Saving throws">
        <PreviewProficiencySubsectionContent
          {...formatPreviewSavingThrowsSubsection(preview, hasCharacterClass)}
        />
      </CharacterBuilderPreviewSubsection>

      <CharacterBuilderPreviewSubsection title={getProficiencyDomainCompactLabel('skill')}>
        <PreviewProficiencySubsectionContent
          {...formatPreviewSkillsSubsection(preview, skillChoicesRemaining)}
        />
      </CharacterBuilderPreviewSubsection>

      <CharacterBuilderPreviewSubsection title="Languages">
        <PreviewProficiencySubsectionContent
          {...formatPreviewLanguagesSubsection(preview, catalogIndex, languageChoicesRemaining)}
        />
      </CharacterBuilderPreviewSubsection>

      <CharacterBuilderPreviewSubsection title="Tools">
        <PreviewProficiencySubsectionContent
          {...formatPreviewToolsSubsection(preview, catalogIndex, toolChoicesRemaining)}
        />
      </CharacterBuilderPreviewSubsection>
    </CharacterBuilderPreviewSectionContent>
  )
}

export function CharacterBuilderPreviewEquipmentBody({
  preview,
  hasCharacterClass,
}: {
  preview: CharacterBuildPreview
  hasCharacterClass: boolean
}) {
  return (
    <CharacterBuilderPreviewSectionContent>
      {preview.equipmentSummary.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {preview.equipmentSummary.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <CharacterBuilderPreviewSubsectionHint>
          {resolveEquipmentPreviewEmptyHint(hasCharacterClass, preview.startingEquipmentPending)}
        </CharacterBuilderPreviewSubsectionHint>
      )}
    </CharacterBuilderPreviewSectionContent>
  )
}

export function CharacterBuilderPreviewSpellsBody({
  draft,
  resolvedChoiceSets,
  hasCharacterClass,
  spellcastingActive,
}: {
  draft: CharacterBuilderDraft
  resolvedChoiceSets: readonly ChoiceSet[]
  hasCharacterClass: boolean
  spellcastingActive: boolean
}) {
  const subsection = formatPreviewSpellsSubsection(
    draft,
    resolvedChoiceSets,
    hasCharacterClass,
    spellcastingActive,
  )

  return (
    <CharacterBuilderPreviewSectionContent>
      {subsection.resolvedText ? (
        <Text variant="supporting">{subsection.resolvedText}</Text>
      ) : subsection.emptyHint ? (
        <CharacterBuilderPreviewSubsectionHint>
          {subsection.emptyHint}
        </CharacterBuilderPreviewSubsectionHint>
      ) : null}
    </CharacterBuilderPreviewSectionContent>
  )
}

export function CharacterBuilderPreviewRailPlaceholder() {
  return <Text variant="muted">Preview will appear once builder context is ready.</Text>
}
