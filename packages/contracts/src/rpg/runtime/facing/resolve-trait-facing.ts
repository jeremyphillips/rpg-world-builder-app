import { getDamageTypeSentenceForm } from '../../vocab/damage/vocabulary'
import { getLanguageSentenceForm } from '../../vocab/language'
import { formatMovementGrantSentence } from '../../vocab/movement-mode'
import { getSenseLabel, getSenseSentenceForm } from '../../vocab/sense'
import { isSenseCreatureTraitTemplateId } from '../../content/creature/traits/sense-templates'
import { contextualCountSchema } from '../../primitives/contextual-count'
import {
  mergeCreatureTraitTemplateConfig,
  readCreatureTraitTemplateConfig,
} from '../../content/creature/traits/templates'
import { monsterRichTextIsEmpty } from '../../content/monster/action/refinements/save-refinements'
import { resolveTraitDisplayName } from '../../content/naming/resolve-trait-display-name'
import { resolveGrantTraitDisplayName } from '../../content/lib/grants/resolve-grant-display-name'
import { FacingDocument } from './facing-document'
import type { FacingBlock, FacingResolution } from './facing-document'
import type { HeadingNotation } from './heading-notation'
import type { ContentGrant, GrantGroups } from '../../content/lib/grants/grants'
import type {
  ContentTrait,
  CustomContentTrait,
  GrantContentTrait,
  SaveContentTrait,
  TemplateContentTrait,
} from '../../content/creature/traits/assignment/schema'
import { savingThrowResolutionSchema } from '../../content/lib/resolution/envelope/schema'
import { formatSaveContentTraitRulesText } from '../creature/stat-block-text/format-save-content-trait'
import type { TraitRulesVoice } from '../../content/creature/traits/trait-rules-voice'
import { traitHasForVoice, traitSubjectCap } from '../../content/creature/traits/trait-rules-voice'
import type { TraitFacingHost } from './trait-facing-host'

function rulesVoiceFromHost(host: TraitFacingHost): TraitRulesVoice {
  if (host.host === 'species') return { agreement: 'player' }
  return { agreement: 'stat-block', subject: host.subject }
}

function normalizeSupplemental(details: string | undefined): string | undefined {
  if (!details?.trim() || monsterRichTextIsEmpty(details)) return undefined
  return details
}

function htmlParagraph(text: string): string {
  return `<p>${text}</p>`
}

type PublishedGrantDisplay = { name: string; descriptionHtml?: string }
type PublishedGrantMapper<K extends ContentGrant['kind']> = (
  grant: Extract<ContentGrant, { kind: K }>,
) => PublishedGrantDisplay

const GENERIC_GRANT_DISPLAY: PublishedGrantDisplay = { name: 'Grant' }

const PUBLISHED_GRANT_MAPPERS = {
  sense: (grant) => ({
    name: getSenseLabel(grant.type),
    descriptionHtml: htmlParagraph(
      `You have ${getSenseSentenceForm(grant.type)} with a range of ${grant.range} feet.`,
    ),
  }),
  resistances: (grant) => ({
    name: 'Damage Resistance',
    descriptionHtml: htmlParagraph(
      `You have Resistance to ${getDamageTypeSentenceForm(grant.damageTypes[0]!)}.`,
    ),
  }),
  movement: (grant) => ({
    name: 'Movement',
    descriptionHtml: htmlParagraph(formatMovementGrantSentence(grant)),
  }),
  languages: (grant) => ({
    name: 'Language',
    descriptionHtml: htmlParagraph(`You know ${getLanguageSentenceForm(grant.languageIds[0]!)}.`),
  }),
  damageType: null,
  weaponProficiency: null,
  toolProficiency: null,
  skillProficiency: null,
  armorTraining: null,
  languageChoice: null,
  featChoice: null,
  equipment: null,
  spells: null,
  rollAdjustment: null,
  saveOutcomeOverride: null,
} satisfies { [K in ContentGrant['kind']]: PublishedGrantMapper<K> | null }

function deriveGrantGroupDisplay(groups: GrantGroups): PublishedGrantDisplay {
  const grant = groups[0]?.grants[0]
  if (!grant) return GENERIC_GRANT_DISPLAY
  if (!Object.hasOwn(PUBLISHED_GRANT_MAPPERS, grant.kind)) {
    throw new Error('Unsupported published trait grant', { cause: grant })
  }
  const mapper = PUBLISHED_GRANT_MAPPERS[grant.kind] as PublishedGrantMapper<
    ContentGrant['kind']
  > | null
  return mapper ? mapper(grant) : GENERIC_GRANT_DISPLAY
}

function templateHeadingNotations(
  trait: TemplateContentTrait,
  host: TraitFacingHost,
  read: NonNullable<ReturnType<typeof readCreatureTraitTemplateConfig>>,
): readonly HeadingNotation[] {
  if (trait.templateId !== 'legendary-resistance') return []
  const usesRaw = (read.config as { uses?: unknown }).uses
  return [
    {
      kind: 'contextual-count',
      path: 'uses',
      context: 'lair',
      uses: usesRaw,
      lairEnabled: host.host === 'monster' && host.lairEnabled,
    },
  ]
}

type TraitBody = {
  rulesProse?: string
  supplementalHtml?: string
}

function resolveCustomTraitBody(trait: CustomContentTrait): TraitBody {
  return {
    supplementalHtml: normalizeSupplemental(trait.description),
  }
}

function resolveSaveTraitBody(trait: SaveContentTrait, host: TraitFacingHost): TraitBody {
  const parsed = savingThrowResolutionSchema.safeParse(trait.resolution)
  const rulesProse = parsed.success
    ? formatSaveContentTraitRulesText({
        resolution: parsed.data,
        context: host.host === 'monster' ? (host.saveDcContext ?? {}) : {},
      })
    : undefined
  return {
    rulesProse,
    supplementalHtml: normalizeSupplemental(trait.details),
  }
}

function resolveGrantTraitBody(trait: GrantContentTrait, voice: TraitRulesVoice): TraitBody {
  const details = normalizeSupplemental(trait.details)
  const grant = trait.grantGroups[0]?.grants[0]
  if (grant?.kind === 'sense') {
    const rulesProse = `${traitSubjectCap(voice)} ${traitHasForVoice(voice)} ${getSenseSentenceForm(grant.type)} with a range of ${grant.range} feet.`
    return { rulesProse, supplementalHtml: details }
  }
  if (details) return { supplementalHtml: details }
  return { supplementalHtml: deriveGrantGroupDisplay(trait.grantGroups).descriptionHtml }
}

function resolveTemplateTraitBody(
  trait: TemplateContentTrait,
  host: TraitFacingHost,
  voice: TraitRulesVoice,
): { body: TraitBody; notations: readonly HeadingNotation[] } {
  const effectiveConfig = mergeCreatureTraitTemplateConfig(trait.templateId, trait.config)
  const read = readCreatureTraitTemplateConfig(trait.templateId, effectiveConfig)
  const notations = read ? templateHeadingNotations(trait, host, read) : []

  if (!read || !read.template.hosts.includes(host.host)) {
    return { body: {}, notations }
  }

  const rulesProse = read.template.formatRules?.(read.config, voice)
  const supplementalHtml = normalizeSupplemental(trait.details)

  if (isSenseCreatureTraitTemplateId(trait.templateId)) {
    return { body: { rulesProse, supplementalHtml }, notations }
  }

  return { body: { rulesProse, supplementalHtml }, notations }
}

function facingBlocksFromBody(body: TraitBody): FacingBlock[] {
  const blocks: FacingBlock[] = []
  const prose = body.rulesProse?.trim()
  if (prose) {
    blocks.push({
      kind: 'rules',
      document: [[{ kind: 'text', value: prose }]],
    })
  }
  const html = body.supplementalHtml?.trim()
  if (html && !monsterRichTextIsEmpty(html)) {
    blocks.push({ kind: 'richText', html })
  }
  return blocks
}

/** Rules-facing resolution for a content trait and host. */
export function resolveTraitFacing(trait: ContentTrait, host: TraitFacingHost): FacingResolution {
  const voice = rulesVoiceFromHost(host)

  switch (trait.kind) {
    case 'custom': {
      const identity = resolveTraitDisplayName(trait)
      const blocks = facingBlocksFromBody(resolveCustomTraitBody(trait))
      if (blocks.length === 0) {
        return { status: 'ready', document: FacingDocument.create(identity, [], []) }
      }
      return { status: 'ready', document: FacingDocument.create(identity, [], blocks) }
    }
    case 'grant': {
      const identity = resolveGrantTraitDisplayName(trait)
      const blocks = facingBlocksFromBody(resolveGrantTraitBody(trait, voice))
      if (blocks.length === 0) {
        return { status: 'incomplete', reason: { code: 'incomplete-trait' } }
      }
      return { status: 'ready', document: FacingDocument.create(identity, [], blocks) }
    }
    case 'save': {
      const identity = resolveTraitDisplayName(trait)
      const body = resolveSaveTraitBody(trait, host)
      const blocks = facingBlocksFromBody(body)
      if (!body.rulesProse?.trim() && !body.supplementalHtml?.trim()) {
        return { status: 'incomplete', reason: { code: 'incomplete-trait' } }
      }
      return { status: 'ready', document: FacingDocument.create(identity, [], blocks) }
    }
    case 'template': {
      const { body, notations } = resolveTemplateTraitBody(trait, host, voice)
      const identity = resolveTraitDisplayName(trait)
      const blocks = facingBlocksFromBody(body)

      if (trait.templateId === 'legendary-resistance') {
        const usesRaw = (trait.config as { uses?: unknown } | undefined)?.uses
        const parsed = contextualCountSchema.safeParse(usesRaw)
        if (!parsed.success) {
          return { status: 'invalid', reason: { code: 'unresolvable-record' } }
        }
      }

      if (!body.rulesProse?.trim() && !body.supplementalHtml?.trim()) {
        if (
          !readCreatureTraitTemplateConfig(
            trait.templateId,
            mergeCreatureTraitTemplateConfig(trait.templateId, trait.config),
          )
        ) {
          return { status: 'invalid', reason: { code: 'unresolvable-record' } }
        }
        return { status: 'incomplete', reason: { code: 'incomplete-trait' } }
      }

      return { status: 'ready', document: FacingDocument.create(identity, notations, blocks) }
    }
    default: {
      const unsupported: never = trait
      throw new Error('Unsupported content trait kind', { cause: unsupported })
    }
  }
}

/** Joins rules prose and supplemental rich text for legacy HTML consumers during migration. */
export function renderTraitFacingBlocksHtml(blocks: readonly FacingBlock[]): string | undefined {
  const chunks: string[] = []
  for (const block of blocks) {
    if (block.kind === 'rules') {
      for (const paragraph of block.document) {
        const text = paragraph
          .filter((segment) => segment.kind === 'text')
          .map((segment) => (segment.kind === 'text' ? segment.value : ''))
          .join('')
          .trim()
        if (text) chunks.push(htmlParagraph(text))
      }
    } else if (block.kind === 'richText') {
      const html = block.html.trim()
      if (html && !monsterRichTextIsEmpty(html)) chunks.push(html)
    }
  }
  if (chunks.length === 0) return undefined
  return chunks.join('')
}
