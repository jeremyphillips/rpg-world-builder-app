export {
  type FacingBlock,
  FacingDocument,
  type FacingResolution,
  type FacingRichTextBlock,
  type FacingRulesBlock,
  type FacingTableBlock,
} from './facing-document'
export { type HeadingNotation, type TraitHeadingContext } from './heading-notation'
export {
  type FacingAttackInputField,
  type FacingCatalogCode,
  type FacingReason,
} from './facing-reason'
export type { TraitFacingHost } from './trait-facing-host'
export { renderTraitFacingBlocksHtml, resolveTraitFacing } from './resolve-trait-facing'
export {
  TRAIT_INTENTIONAL_NAME_ONLY_FACING_FINGERPRINTS,
  traitAllowsIntentionalNameOnlyFacing,
  traitIntentionalNameOnlyFacingFingerprint,
} from './trait-intentional-name-only-facing'
export {
  traitIntentionalNameOnlyFacingFingerprintFromCandidate,
  traitIsIntentionalNameOnlyFacingCandidate,
} from './trait-intentional-name-only-discovery'
export {
  resolveMonsterPresetTraitFacing,
  type MonsterPresetTraitFacingPresentation,
} from './resolve-monster-preset-trait-facing'

export {
  resolveGrantRulesProse,
  type GrantRulesProseContext,
} from '../creature/grants/resolve-grant-rules-prose'
