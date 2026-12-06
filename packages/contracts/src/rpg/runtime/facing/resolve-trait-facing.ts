import { getSenseSentenceForm } from '../../vocab/sense'
import { contextualCountSchema } from '../../primitives/contextual-count'
import {
  mergeCreatureTraitTemplateConfig,
  readCreatureTraitTemplateConfig,
} from '../../content/creature/traits/templates'
import { monsterRichTextIsEmpty } from '../../content/monster/action/refinements/save-refinements'
import { resolveTraitDisplayName } from '../../content/naming/resolve-trait-display-name'
import { FacingDocument } from './facing-document'
import type { FacingBlock, FacingResolution } from './facing-document'
import type { HeadingNotation } from './heading-notation'
import type {
  ContentTrait,
  CustomContentTrait,
  GrantContentTrait,
  SaveContentTrait,
  TemplateContentTrait,
} from '../../content/creature/traits/assignment/schema'
import { savingThrowResolutionSchema } from '../../content/lib/resolution/envelope/schema'
import { formatSaveContentTraitRulesProse } from '../creature/stat-block-text/format-save-content-trait'
import type { TraitRulesVoice } from '../../content/creature/traits/trait-rules-voice'
import { traitHasForVoice, traitSubjectCap } from '../../content/creature/traits/trait-rules-voice'
import type { TraitFacingHost } from './trait-facing-host'
import { resolveGrantRulesProse } from '../creature/grants/resolve-grant-rules-prose'
import { joinStatBlockProseParagraph, type StatBlockProseDocument } from '../prose/stat-block-prose'
import type { FacingReason } from './facing-reason'
import { traitAllowsIntentionalNameOnlyFacing } from './trait-intentional-name-only-facing'

function rulesVoiceFromHost(host: TraitFacingHost): TraitRulesVoice {
  if (host.host === 'species') return { agreement: 'player' }
  return { agreement: 'stat-block', subject: host.subject }
}

function normalizeSupplemental(details: string | undefined): string | undefined {
  if (!details?.trim() || monsterRichTextIsEmpty(details)) return undefined
  return details
}

function htmlParagraph(text: string): string {
  return `<p>${text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</p>`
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
  document?: StatBlockProseDocument
  reason?: FacingReason
  supplementalHtml?: string
}

function resolveCustomTraitBody(trait: CustomContentTrait, host: TraitFacingHost): TraitBody {
  const { prose, reason } = resolveGrantRulesProse(
    trait.grantGroups ?? [],
    host.host === 'species' ? host : undefined,
  )
  return { supplementalHtml: normalizeSupplemental(trait.description), document: prose, reason }
}

function resolveSaveTraitBody(trait: SaveContentTrait, host: TraitFacingHost): TraitBody {
  const parsed = savingThrowResolutionSchema.safeParse(trait.resolution)
  const supplementalHtml = normalizeSupplemental(trait.details)
  if (!parsed.success) return { supplementalHtml, reason: { code: 'incomplete-trait' } }

  const dc = host.host === 'monster' ? host.saveDcContext : undefined
  return {
    document: [
      formatSaveContentTraitRulesProse({
        resolution: parsed.data,
        abilityScores: dc?.abilityScores ?? {},
        proficiencyBonus: dc?.proficiencyBonus,
        spellcastingAbilityScore: dc?.spellcastingAbilityScore,
        profileIndex: dc?.profileIndex,
      }),
    ],
    supplementalHtml,
  }
}

function resolveGrantTraitBody(trait: GrantContentTrait, voice: TraitRulesVoice): TraitBody {
  const details = normalizeSupplemental(trait.details)
  const grant = trait.grantGroups[0]?.grants[0]
  if (grant?.kind === 'sense') {
    const rulesProse = `${traitSubjectCap(voice)} ${traitHasForVoice(voice)} ${getSenseSentenceForm(grant.type)} with a range of ${grant.range} feet.`
    return { rulesProse, supplementalHtml: details }
  }
  const { prose, reason } = resolveGrantRulesProse(
    trait.grantGroups,
    undefined,
    voice.agreement === 'player' ? 'player' : 'character',
  )
  return { supplementalHtml: details, document: prose, reason }
}

function resolveTemplateTraitFacing(
  trait: TemplateContentTrait,
  host: TraitFacingHost,
  voice: TraitRulesVoice,
): FacingResolution {
  const identity = resolveTraitDisplayName(trait)
  const supplementalHtml = normalizeSupplemental(trait.details)
  const effectiveConfig = mergeCreatureTraitTemplateConfig(trait.templateId, trait.config)
  const read = readCreatureTraitTemplateConfig(trait.templateId, effectiveConfig)
  const hasValidUses =
    trait.templateId !== 'legendary-resistance' ||
    contextualCountSchema.safeParse((trait.config as { uses?: unknown } | undefined)?.uses).success

  if (!read || !hasValidUses) {
    const blocks = facingBlocksFromBody({ supplementalHtml })
    return {
      status: 'invalid',
      reason: { code: 'unresolvable-record' },
      ...(blocks.length ? { document: FacingDocument.create(identity, [], blocks) } : {}),
    }
  }

  if (!read.template.hosts.includes(host.host)) {
    const blocks = facingBlocksFromBody({ supplementalHtml })
    return {
      status: 'incomplete',
      reason: { code: 'unsupported-kind' },
      ...(blocks.length ? { document: FacingDocument.create(identity, [], blocks) } : {}),
    }
  }

  const rulesProse = read.template.formatRules?.(read.config, voice)
  const blocks = facingBlocksFromBody({ rulesProse, supplementalHtml })
  if (!blocks.length) return { status: 'incomplete', reason: { code: 'incomplete-trait' } }

  return {
    status: 'ready',
    document: FacingDocument.create(identity, templateHeadingNotations(trait, host, read), blocks),
  }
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
  if (body.document?.length) blocks.push({ kind: 'rules', document: body.document })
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
      const body = resolveCustomTraitBody(trait, host)
      const blocks = facingBlocksFromBody(body)
      const document = FacingDocument.create(identity, [], blocks)
      if (body.reason) return { status: 'unavailable', reason: body.reason, document }
      if (blocks.length === 0) {
        if (traitAllowsIntentionalNameOnlyFacing(trait)) {
          return { status: 'ready', document }
        }
        return { status: 'incomplete', reason: { code: 'missing-rules-text' }, document }
      }
      return { status: 'ready', document }
    }
    case 'grant': {
      const identity = resolveTraitDisplayName(trait)
      const body = resolveGrantTraitBody(trait, voice)
      const blocks = facingBlocksFromBody(body)
      if (body.reason) {
        return {
          status: 'unavailable',
          reason: body.reason,
          document: FacingDocument.create(identity, [], blocks),
        }
      }
      if (blocks.length === 0) {
        return { status: 'incomplete', reason: { code: 'incomplete-trait' } }
      }
      return { status: 'ready', document: FacingDocument.create(identity, [], blocks) }
    }
    case 'save': {
      const identity = resolveTraitDisplayName(trait)
      const body = resolveSaveTraitBody(trait, host)
      const blocks = facingBlocksFromBody(body)
      if (body.reason) {
        return {
          status: 'incomplete',
          reason: body.reason,
          ...(blocks.length ? { document: FacingDocument.create(identity, [], blocks) } : {}),
        }
      }
      return { status: 'ready', document: FacingDocument.create(identity, [], blocks) }
    }
    case 'template':
      return resolveTemplateTraitFacing(trait, host, voice)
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
        const text = joinStatBlockProseParagraph(paragraph).trim()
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
