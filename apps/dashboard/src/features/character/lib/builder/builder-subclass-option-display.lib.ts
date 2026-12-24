import { createElement } from 'react'

import {
  characterBuilderStepSelectionMessages,
  characterBuilderValidationMessages,
  formatFieldMessage,
  futureSubclassFeatures,
  subclassFeaturesUnlockedAtLevel,
  type CharacterClass,
  type ResolvedSubclass,
} from '@rpg/contracts'
import { RichTextContent, type BuilderOptionDetailsSection } from '@rpg/ui'

import { getContentTypeItemLabel } from '@/features/content'

export const BUILDER_SUBCLASS_EYEBROW = formatFieldMessage(
  characterBuilderStepSelectionMessages.subclassOptionalHeading(),
)

export type SubclassDetailsSheetContent = {
  title: string
  eyebrow: string
  descriptionHtml?: string
  metadata: Array<{ label: string; value: string }>
  sections: BuilderOptionDetailsSection[]
}

export function formatSubclassCardDescription(subclass: ResolvedSubclass): string | undefined {
  const tagline = subclass.tagline?.trim()
  return tagline === '' ? undefined : tagline
}

function featureBody(description: string | undefined, intro: string | undefined) {
  const html = description ?? intro
  if (!html) {
    return undefined
  }
  return createElement(RichTextContent, { html, size: 'sm' })
}

export function buildSubclassDetailsSheetContent(
  subclass: ResolvedSubclass,
  parentClass: CharacterClass,
  characterLevel: number,
): SubclassDetailsSheetContent {
  const unlocked = subclassFeaturesUnlockedAtLevel(subclass.features, characterLevel)
  const future = futureSubclassFeatures(subclass.features, characterLevel)

  const featureItems = [
    ...unlocked.map((feature) => ({
      title: feature.name,
      body: featureBody(feature.description, undefined),
    })),
    ...future.map((feature) => ({
      title: `${feature.name} (level ${feature.level})`,
      body: featureBody(feature.description, undefined),
    })),
  ]

  const sections: BuilderOptionDetailsSection[] =
    featureItems.length > 0
      ? [
          {
            title: 'Features',
            items: featureItems,
          },
        ]
      : []

  return {
    title: subclass.name,
    eyebrow: BUILDER_SUBCLASS_EYEBROW,
    descriptionHtml: subclass.description,
    metadata: [
      {
        label: getContentTypeItemLabel('classes'),
        value: parentClass.name,
      },
      ...(subclass.tagline?.trim() ? [{ label: 'Tagline', value: subclass.tagline.trim() }] : []),
    ],
    sections,
  }
}

export function resolveSubclassDisplayName(
  subclassId: string | undefined,
  subclasses: readonly ResolvedSubclass[],
): string {
  if (!subclassId) return ''
  return (
    subclasses.find((row) => row.id === subclassId)?.name ??
    formatFieldMessage(characterBuilderValidationMessages.subclassUnavailable())
  )
}
