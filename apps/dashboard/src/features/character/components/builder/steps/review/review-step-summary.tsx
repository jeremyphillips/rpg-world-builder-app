import type { ReactNode } from 'react'

import type {
  CharacterBuildPreview,
  CharacterBuilderDraft,
  CharacterBuildContext,
} from '@rpg/contracts'
import {
  getGenderLabel,
  getOrganizationDomainLabel,
  indexCharacterBuildCatalog,
  indexPlayableBuilderCatalog,
} from '@rpg/contracts'

import { formatDerivedArmorClass } from '../../../../lib/builder-preview/character-builder-preview-panel.lib'
import { Alert, Text } from '@rpg/ui'

import { getContentTypeItemLabel } from '@/features/content'
import { UNAVAILABLE_ORGANIZATION_LABEL } from '../../../../lib/display/character-display'
import { resolveBuilderModelingAdvisories } from '../../../../lib/builder-preview/builder-review-advisories.lib'
import { relationshipEdgesToOrganizationMembershipRows } from '../../../../lib/relationship/character-relationship-form-rows.lib'

import {
  resolveBuilderHeritageSelectionDisplay,
  resolvePlayableCatalogSelectionName,
  resolveVerifiedBuilderSubclassName,
} from '../../../../lib/builder-preview/builder-identity-selection-display.lib'
import {
  formatAbilityMethodLabel,
  formatReviewAlignment,
} from '../../../../lib/builder-preview/review-step-display'
import { ReviewAbilityScoresSummary } from './review-ability-scores-summary'

export type ReviewStepSummaryProps = {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
  preview: CharacterBuildPreview | null
}

export function ReviewStepSummary({ context, draft, preview }: ReviewStepSummaryProps) {
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const playable = indexPlayableBuilderCatalog(context)
  const speciesName = resolvePlayableCatalogSelectionName(
    playable.species,
    draft.species.speciesId,
    'Not selected',
  )
  const className = resolvePlayableCatalogSelectionName(
    playable.classes,
    draft.class.classId,
    'Not selected',
  )
  const subclassName = resolveVerifiedBuilderSubclassName(draft, context)
  const classValue =
    className && subclassName ? `${className} (${subclassName})` : className || 'Not set'
  const heritageDisplay = resolveBuilderHeritageSelectionDisplay(draft, context, catalogIndex)
  const modelingAdvisories = resolveBuilderModelingAdvisories(draft)
  const organizationsById = new Map(
    context.catalog.organizations.map((organization) => [organization.id, organization]),
  )
  const organizationMemberships = relationshipEdgesToOrganizationMembershipRows(
    draft.relationshipEdges,
  )
  const organizationSummary =
    organizationMemberships.length === 0
      ? 'None'
      : organizationMemberships
          .map(({ organizationId }) => {
            const organization = organizationsById.get(organizationId)
            return organization
              ? `${organization.name} — ${getOrganizationDomainLabel(organization.organizationDomain)}`
              : UNAVAILABLE_ORGANIZATION_LABEL
          })
          .join('; ')

  return (
    <>
      <dl className="grid gap-3 sm:grid-cols-2">
        <ReviewRow
          label="Gender"
          value={draft.identity.gender ? getGenderLabel(draft.identity.gender) : 'Not set'}
        />
        <ReviewRow label="Name" value={draft.identity.name?.trim() || 'Not set'} />
        <ReviewRow label="Alignment" value={formatReviewAlignment(draft.identity.alignment)} />
        <ReviewRow label="Level" value={String(draft.class.level)} />
        <ReviewRow label={getContentTypeItemLabel('species')} value={speciesName} />
        {heritageDisplay.kind === 'verified' ? (
          <ReviewRow label={heritageDisplay.groupLabel} value={heritageDisplay.optionName} />
        ) : null}
        {heritageDisplay.kind === 'repair' ? (
          <ReviewRow
            label={heritageDisplay.groupLabel}
            value={
              <span className="space-y-1">
                <span className="block">{heritageDisplay.title}</span>
                <Text as="span" variant="caption" className="block">
                  {heritageDisplay.description}
                </Text>
              </span>
            }
          />
        ) : null}
        <ReviewRow label={getContentTypeItemLabel('classes')} value={classValue} />
        <ReviewRow label="Connections" value={organizationSummary} />
        <ReviewRow
          label="Ability method"
          value={formatAbilityMethodLabel(draft.abilities.method)}
        />
      </dl>

      {modelingAdvisories.length > 0 ? (
        <div className="space-y-2">
          {modelingAdvisories.map((message) => (
            <Alert key={message} variant="info" title="Modeling note">
              {message}
            </Alert>
          ))}
        </div>
      ) : null}

      <ReviewAbilityScoresSummary context={context} draft={draft} />

      {preview ? (
        <div className="space-y-2">
          <Text as="p" variant="body" className="font-medium">
            Final preview
          </Text>
          <dl className="grid grid-cols-3 gap-3">
            <ReviewStat
              label="Proficiency"
              value={formatSignedNumber(preview.proficiencyBonus, '+')}
            />
            <ReviewStat label="Max HP" value={formatOptionalNumber(preview.maxHp)} />
            <ReviewStat label="AC" value={formatDerivedArmorClass(preview.ac)} />
          </dl>
        </div>
      ) : null}
    </>
  )
}

function ReviewRow({ label, value }: { label: string; value: string | ReactNode }) {
  return (
    <div className="dash-builder-stat">
      <Text as="dt" variant="caption">
        {label}
      </Text>
      <Text as="dd" variant="label">
        {value}
      </Text>
    </div>
  )
}

function ReviewStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="dash-builder-stat dash-builder-stat--compact">
      <Text as="dt" variant="caption">
        {label}
      </Text>
      <Text as="dd" variant="label">
        {value}
      </Text>
    </div>
  )
}

function formatOptionalNumber(value: number | undefined): string {
  if (value === undefined) return '—'
  return String(value)
}

function formatSignedNumber(value: number | undefined, prefix = ''): string {
  if (value === undefined) return '—'
  return `${prefix}${value}`
}
