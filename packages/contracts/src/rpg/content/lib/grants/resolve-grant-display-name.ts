import type { ContentGrant } from './grants'
import type { GrantContentTrait } from '../../creature/traits/assignment/schema'
import type { GrantGroups } from './grants'
import { getSenseLabel } from '../../../vocab/sense'
import { resolveGrantDefinitionDisplayName } from '../../naming/resolve-definition-display-name'

type GrantLabelMapper<K extends ContentGrant['kind']> = (
  grant: Extract<ContentGrant, { kind: K }>,
) => string

const PUBLISHED_GRANT_LABELS = {
  sense: (grant) => getSenseLabel(grant.type),
  resistances: () => 'Damage Resistance',
  movement: () => 'Movement',
  languages: () => 'Language',
  damageType: () => 'Grant',
  weaponProficiency: () => 'Grant',
  toolProficiency: () => 'Grant',
  skillProficiency: () => 'Grant',
  armorTraining: () => 'Grant',
  languageChoice: () => 'Grant',
  featChoice: () => 'Grant',
  exclusiveGrantChoice: () => 'Grant',
  equipment: () => 'Grant',
  spells: () => 'Grant',
  rollAdjustment: () => 'Grant',
  saveOutcomeOverride: () => 'Grant',
} satisfies { [K in ContentGrant['kind']]: GrantLabelMapper<K> }

export function grantTraitDefaultLabel(groups: GrantGroups): string {
  const grant = groups[0]?.grants[0]
  if (!grant) return 'Grant'
  if (!Object.hasOwn(PUBLISHED_GRANT_LABELS, grant.kind)) {
    throw new Error('Unsupported grant trait label', { cause: grant })
  }
  const mapper = PUBLISHED_GRANT_LABELS[grant.kind] as GrantLabelMapper<ContentGrant['kind']>
  return mapper(grant)
}

export function resolveGrantTraitDisplayName(trait: GrantContentTrait) {
  const label = grantTraitDefaultLabel(trait.grantGroups)
  return resolveGrantDefinitionDisplayName(label, trait.nameOverride)
}
