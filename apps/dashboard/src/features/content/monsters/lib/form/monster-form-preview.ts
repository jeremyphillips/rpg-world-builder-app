import {
  formatMonsterClassification,
  formatMonsterClassificationReference,
  MONSTER_CLASSIFICATION_DISABLED,
  MONSTER_CLASSIFICATION_DRAFT,
  formatMonsterChallengeMetadata,
  getContentTypeTerm,
} from '@rpg/contracts'
import type { PreviewRailFact } from '@rpg/ui'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import {
  CONTENT_PREVIEW_DESCRIPTION_PLACEHOLDER,
  contentPreviewPlainSnippet,
} from '../../../lib/forms/preview/content-form-preview-copy'
import type {
  ContentPreviewIdentity,
  ContentPreviewSection,
} from '../../../lib/forms/preview/content-form-preview.types'
import { deriveMonsterFormDraft } from './monster-form-derivation'
import { MONSTER_HP_MINIMUM_NOTE } from '../statistics/monster-statistics-form-labels'
import { MONSTER_HIT_POINTS_SELECT_SIZE_COPY } from '../statistics/monster-hit-points-form.lib'
import { monsterUnavailableReasonCopy } from '../read-model/monster-display'
import { monsterArmorClassCompactLabel } from '../statistics/monster-armor-class-presentation'
import { MONSTER_FORM_TAB } from './monster-form-view'
import type { MonsterFormValues } from './monster-form-values'

function fact(label: string, value: string): PreviewRailFact {
  return { label, value }
}

export function buildMonsterPreviewIdentity(
  values: MonsterFormValues,
  ctx: ContentFormCtx = {},
): ContentPreviewIdentity {
  const name = values.name.trim() || `Untitled ${getContentTypeTerm('monsters').label}`
  const classification = values.creatureType
    ? formatMonsterClassification(values, {
        creatureTypeLabel:
          ctx.creatureTypeVocabulary?.labelById[values.creatureType] ?? values.creatureType,
        familyLabel: (id) => {
          const row = ctx.creatureFamilyVocabulary?.byId.get(id)
          return formatMonsterClassificationReference(
            id,
            row?.label,
            row?.status === 'disabled' ? MONSTER_CLASSIFICATION_DISABLED : undefined,
          )
        },
        classLabel: (id) => {
          const row = ctx.options?.classes?.visible.find((row) => row.id === id)
          return formatMonsterClassificationReference(
            id,
            row?.name,
            row?.status === 'draft' ? MONSTER_CLASSIFICATION_DRAFT : undefined,
          )
        },
      })
    : undefined
  return {
    name,
    ...(classification ? { facts: [{ label: 'Classification', value: classification }] } : {}),
  }
}

function unavailableText(
  reason: Parameters<typeof monsterUnavailableReasonCopy>[0],
  subject: Parameters<typeof monsterUnavailableReasonCopy>[1],
): string {
  return `— ${monsterUnavailableReasonCopy(reason, subject)}`
}

function formatPreviewAc(derived: ReturnType<typeof deriveMonsterFormDraft>): string {
  if (derived?.ac.status === 'resolved') return String(derived.ac.value.ac)
  if (derived?.ac.status === 'unavailable') return unavailableText(derived.ac.reason, 'armor')
  return '—'
}

function formatPreviewHp(
  values: MonsterFormValues,
  derived: ReturnType<typeof deriveMonsterFormDraft>,
): string {
  if (derived?.hp.status === 'resolved') {
    const note = derived.hp.value.clampedToMinimum ? ` ${MONSTER_HP_MINIMUM_NOTE}` : ''
    return `${derived.hp.value.hp}${note}`
  }
  if (!values.sizes || values.sizes.length === 0) return MONSTER_HIT_POINTS_SELECT_SIZE_COPY
  if (derived?.hp.status === 'unavailable') return unavailableText(derived.hp.reason, 'generic')
  return '—'
}

function formatPreviewChallenge(
  values: MonsterFormValues,
  derived: ReturnType<typeof deriveMonsterFormDraft>,
  skillsReady: boolean,
): string {
  if (!skillsReady || !values.challengeRating) return '—'
  if (derived?.challenge.status === 'resolved') {
    return formatMonsterChallengeMetadata({
      experiencePoints: derived.challenge.value.experiencePoints,
      proficiencyBonus: derived.challenge.value.proficiencyBonus,
    })
  }
  if (derived?.challenge.status === 'unavailable') {
    return monsterUnavailableReasonCopy(derived.challenge.reason, 'challenge')
  }
  return '—'
}

export function buildMonsterPreviewSections(
  values: MonsterFormValues,
  ctx: ContentFormCtx,
): Record<string, ContentPreviewSection | null> {
  const derived = deriveMonsterFormDraft(values, ctx)
  const skillsReady = ctx.skillCatalogStatus === 'ready'
  const ac = formatPreviewAc(derived)
  const hp = formatPreviewHp(values, derived)
  const initiative =
    derived?.initiative.status === 'resolved' ? derived.initiative.value.label : '—'
  const challenge = formatPreviewChallenge(values, derived, skillsReady)

  const statistics: ContentPreviewSection = {
    derivedKind: 'ready',
    facts: [
      fact(monsterArmorClassCompactLabel(), ac),
      fact('HP', hp),
      fact('Initiative', initiative),
      fact('CR', challenge),
    ],
  }

  return {
    [MONSTER_FORM_TAB.identity]: {
      derivedKind: 'ready',
      description:
        contentPreviewPlainSnippet(values.description) ?? CONTENT_PREVIEW_DESCRIPTION_PLACEHOLDER,
    },
    [MONSTER_FORM_TAB.statistics]: statistics,
    [MONSTER_FORM_TAB.creatureDetails]: skillsReady ? { derivedKind: 'count' } : null,
    [MONSTER_FORM_TAB.equipment]: { derivedKind: 'count' },
    [MONSTER_FORM_TAB.traits]: null,
    [MONSTER_FORM_TAB.actions]: null,
  }
}
