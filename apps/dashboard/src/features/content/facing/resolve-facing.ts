import type {
  ClassBodyFeature,
  ContentTrait,
  FacingResolution,
  MonsterActionAttackProfile,
  GrantRulesProseContext,
  TraitFacingHost,
} from '@rpg/contracts'

import { adaptClassFeatureDraftRow } from './adapters/class-feature-draft.adapter'
import type { ContentFormCtx } from '../lib/forms/registry/content-form-registry'
import type { MonsterActionSection } from '../monsters/lib/actions/references/monster-action-equipment-references'
import type { MonsterFormValues } from '../monsters/lib/form/monster-form-values'
import {
  resolveClassFeatureDraftFacing,
  resolveClassFeaturePersistedFacing,
} from './domains/class-feature/resolve-class-feature-facing'
import type { ClassFacingHostContext } from './domains/class-feature/class-facing-host'
import { resolveMonsterActionDraftFacing } from './domains/monster-action/resolve-monster-action-draft-facing'
import {
  resolveMonsterTraitDraftFacing,
  resolveSpeciesTraitDraftFacing,
  resolveTraitPersistedFacing,
  type MonsterTraitFacingValues,
} from './domains/trait/resolve-trait-facing'
import type { TraitRowForm } from '../species/lib/species-trait-form-schema'

export type ResolveFacingRequest =
  | {
      domain: 'classFeature'
      source: 'draft'
      row: unknown
      host: ClassFacingHostContext
    }
  | {
      domain: 'classFeature'
      source: 'persisted'
      feature: ClassBodyFeature
      host: ClassFacingHostContext
    }
  | {
      domain: 'monsterAction'
      source: 'draft'
      values: MonsterFormValues
      ctx: ContentFormCtx
      actionId: string
      section: MonsterActionSection
    }
  | {
      domain: 'trait'
      source: 'persisted'
      trait: ContentTrait
      host: TraitFacingHost
    }
  | {
      domain: 'trait'
      source: 'draft'
      hostId: 'species-traits' | 'heritage-options'
      row: TraitRowForm
      spellCatalog?: GrantRulesProseContext['spellCatalog']
      resolveSkillName?: GrantRulesProseContext['resolveSkillName']
      equipmentReferences?: GrantRulesProseContext['equipmentReferences']
    }
  | {
      domain: 'trait'
      source: 'draft'
      hostId: 'monster-traits'
      row: unknown
      monster: MonsterTraitFacingValues
    }

export function resolveFacing(request: ResolveFacingRequest): FacingResolution {
  return resolveFacingWithFacts(request).resolution
}

export function resolveFacingWithFacts(request: ResolveFacingRequest): {
  resolution: FacingResolution
  attackProfile?: MonsterActionAttackProfile
} {
  if (request.domain === 'monsterAction') return resolveMonsterActionDraftFacing(request)
  return { resolution: resolveNonActionFacing(request) }
}

function resolveNonActionFacing(
  request: Exclude<ResolveFacingRequest, { domain: 'monsterAction' }>,
): FacingResolution {
  switch (request.domain) {
    case 'classFeature': {
      if (request.source === 'persisted') {
        return resolveClassFeaturePersistedFacing(request.feature, request.host)
      }
      const adapted = adaptClassFeatureDraftRow(request.row)
      if (adapted.status === 'incomplete') {
        return { status: 'incomplete', reason: adapted.reason }
      }
      if (adapted.status === 'invalid') {
        return { status: 'invalid', reason: adapted.reason }
      }
      return resolveClassFeatureDraftFacing(adapted.record, request.host)
    }
    case 'trait':
      return resolveTraitFacing(request)
  }
}

function resolveTraitFacing(
  request: Extract<ResolveFacingRequest, { domain: 'trait' }>,
): FacingResolution {
  if (request.source === 'persisted') {
    return resolveTraitPersistedFacing(request.trait, request.host)
  }
  if (request.hostId === 'monster-traits') {
    return resolveMonsterTraitDraftFacing({
      row: request.row,
      monster: request.monster,
    })
  }
  return resolveSpeciesTraitDraftFacing(request.row, request)
}
