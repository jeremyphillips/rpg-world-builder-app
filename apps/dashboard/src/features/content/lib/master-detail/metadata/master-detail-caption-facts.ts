import type {
  CharacterWealthGrant,
  ClassFeatureKind,
  ContentTraitKind,
  CreatureSize,
  MonsterActionKind,
} from '@rpg/contracts'

/** Structured caption values for one master-detail row (not preformatted for UI). */
export type ClassFeatureCaptionFacts = {
  kind?: ClassFeatureKind
  level?: number
  classificationLabel?: string
}

export type StartingEquipmentCaptionFacts = {
  itemCount: number
  wealth?: CharacterWealthGrant
}

export type TraitCaptionFacts = {
  kind?: ContentTraitKind
  classificationLabel?: string
}

export type MonsterActionCaptionFacts = {
  kind?: MonsterActionKind
  classificationLabel?: string
}

export type MonsterDefinedFormCaptionFacts = {
  designatedTrueForm: boolean
  sizes?: readonly CreatureSize[]
}

export type MasterDetailCaptionFacts =
  | ClassFeatureCaptionFacts
  | StartingEquipmentCaptionFacts
  | TraitCaptionFacts
  | MonsterActionCaptionFacts
  | MonsterDefinedFormCaptionFacts
