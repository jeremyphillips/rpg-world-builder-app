import type { ResolvedDisplayName } from '../../primitives/identity/resolved-display-name'
import type { ContentTrait } from '../creature/traits/assignment/schema'
import { resolveGrantTraitDisplayName } from '../lib/grants/resolve-grant-display-name'
import {
  resolveAuthoredDisplayName,
  resolveRegisteredDefinitionDisplayName,
} from './resolve-definition-display-name'

export type MonsterPresetTraitAssignment = {
  definitionId?: string
  familyId?: string
  recognizedPresetId?: string
  nameOverride?: string
}

export type TraitAssignmentDisplayInput = ContentTrait | MonsterPresetTraitAssignment

function isContentTrait(assignment: TraitAssignmentDisplayInput): assignment is ContentTrait {
  return typeof assignment === 'object' && assignment !== null && 'kind' in assignment
}

function resolveMonsterPresetTraitAssignment(
  trait: MonsterPresetTraitAssignment,
): ResolvedDisplayName {
  const definitionId = trait.definitionId
  if (!definitionId) {
    return resolveAuthoredDisplayName(trait.nameOverride)
  }
  return resolveRegisteredDefinitionDisplayName(
    { namespace: 'creature-trait', definitionId },
    {
      familyId: trait.familyId,
      recognizedPresetId: trait.recognizedPresetId,
    },
    trait.nameOverride,
  )
}

/** Display name for species template, grant, custom, or monster preset assignments. */
export function resolveCreatureTraitAssignmentDisplayName(
  assignment: TraitAssignmentDisplayInput,
): ResolvedDisplayName {
  if (!isContentTrait(assignment)) {
    return resolveMonsterPresetTraitAssignment(assignment)
  }
  if (assignment.kind === 'custom' || assignment.kind === 'save') {
    return resolveAuthoredDisplayName(assignment.name)
  }
  if (assignment.kind === 'grant') {
    return resolveGrantTraitDisplayName(assignment)
  }
  if (assignment.kind === 'template') {
    return resolveRegisteredDefinitionDisplayName(
      { namespace: 'creature-trait', definitionId: assignment.templateId },
      {
        familyId: assignment.familyId,
        recognizedPresetId: assignment.recognizedPresetId,
      },
      assignment.nameOverride,
    )
  }
  return resolveAuthoredDisplayName(undefined)
}

export function resolveTraitDisplayName(trait: ContentTrait): ResolvedDisplayName {
  return resolveCreatureTraitAssignmentDisplayName(trait)
}
