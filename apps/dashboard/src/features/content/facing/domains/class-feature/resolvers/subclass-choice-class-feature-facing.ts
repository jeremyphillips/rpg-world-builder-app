import {
  FacingDocument,
  resolveLabeledDefinitionDisplayName,
  resolveClassFeatureName,
  statBlockProseFromPlainSentences,
  type ClassBodyFeature,
  type FacingResolution,
} from '@rpg/contracts'

import type { ClassFacingHostContext } from '../class-facing-host'

export function resolveSubclassChoiceClassFeatureFacing(
  feature: Pick<ClassBodyFeature, 'name'>,
  host: Pick<ClassFacingHostContext, 'className'>,
): FacingResolution {
  const title = resolveClassFeatureName(
    { kind: 'subclass-choice', name: feature.name },
    host.className,
  )
  const className = host.className.trim()
  const classNamePrefix = className ? `${className} ` : ''
  const subject = className ? `a ${className} subclass` : 'a subclass'
  const text = [
    `You gain ${subject} of your choice.`,
    `A subclass is a specialization that grants you features at certain ${classNamePrefix}levels.`,
    `For the rest of your career, you gain each of your subclass’s features that are of your ${classNamePrefix}level or lower.`,
  ].join(' ')
  return {
    status: 'ready',
    document: FacingDocument.create(
      resolveLabeledDefinitionDisplayName(title),
      [],
      [{ kind: 'rules', document: statBlockProseFromPlainSentences([text]) }],
    ),
  }
}
