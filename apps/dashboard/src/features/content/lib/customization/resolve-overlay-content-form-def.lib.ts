import type { ContentTypeKey } from '@rpg/contracts'

import { classFormDef } from '../../classes/lib/class-form-def'
import { equipmentFormDef } from '../../equipment/lib/equipment-form-def'
import { featFormDef } from '../../feats/lib/feat-form-def'
import { monsterFormDef } from '../../monsters/lib/form/monster-form-def'
import { skillProficiencyFormDef } from '../../skill-proficiencies/lib/skill-proficiency-form-def'
import { speciesFormDef } from '../../species/lib/species-form-def'
import { spellFormDef } from '../../spells/lib/spell-form-def'
import type { AnyContentFormDef } from '../forms/registry/content-form-registry'
import { isContentTypeOverlayParticipant } from './content-overlay-participant.lib'

export function resolveOverlayContentFormDef(
  contentTypeKey: ContentTypeKey,
): AnyContentFormDef | undefined {
  if (!isContentTypeOverlayParticipant(contentTypeKey)) return undefined
  switch (contentTypeKey) {
    case 'classes':
      return classFormDef
    case 'monsters':
      return monsterFormDef
    case 'spells':
      return spellFormDef
    case 'species':
      return speciesFormDef
    case 'feats':
      return featFormDef
    case 'equipment':
      return equipmentFormDef
    case 'skill-proficiencies':
      return skillProficiencyFormDef
    default:
      return undefined
  }
}
