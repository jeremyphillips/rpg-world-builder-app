import {
  CHALLENGE_RATING_MECHANICS,
  completeAreaGeometry,
  appendMonsterActionSupplementalText,
  availableBodyRows,
  deriveSpellcastingLines,
  findSpellCastingSource,
  formatMonsterActionReference,
  formatMonsterAttackAction,
  formatMonsterLeap,
  formatMonsterParryResponse,
  formatMonsterSaveAction,
  formatMonsterShapeShift,
  formatMonsterSpellEntry,
  formatMonsterTakeActions,
  formatMonsterTeleport,
  formatOnceUntilNextTurnSentence,
  getAbilityLabel,
  isMonsterActionAttackKind,
  monsterActionSectionRows,
  monsterHasFormRestrictions,
  monsterReferencedActionIds,
  monsterRichTextIsEmpty,
  resolveMonsterActionIdentity,
  resolveMonsterDraftAttackEntry,
  resolveProseSavingThrowDc,
  type CastingAbility,
  type DerivedMonsterAttackLine,
  type DerivedMonsterStatBlock,
  type Equipment,
  type MagicPropertyDefinitionProvider,
  type Monster,
  type MonsterAction,
  type MonsterActionIdentitySubject,
  type MonsterBonusAction,
  type MonsterLegendaryAction,
  type MonsterReaction,
  type MonsterReferencedSpell,
  formatMonsterMultiattackResult,
  formatOnceUntilNextTurnProse,
  formatSavingThrowClausesProse,
  joinStatBlockProsePlainText,
  monsterAttackActionPartsToProse,
  monsterAttackActionSentenceParts,
  statBlockProseSpacing,
  type MonsterActionKind,
  type StatBlockProse,
  type StatBlockProseDocument,
  type SavingThrowEffect,
} from '@rpg/contracts'

import {
  nextDistinctTitle,
  presentActionReference,
} from '../actions/references/monster-action-reference-presentation'

import { applyMonsterEntryHeadingQualifiers } from './monster-entry-heading'

export const MONSTER_UNRESOLVED_CATALOG_REFERENCE = 'Unresolved reference'

export type MonsterCatalogLoadState = 'pending' | 'ready' | 'error'

export type MonsterActionRulesFacing = {
  id: string
  identityName: string
  heading: string
  attackLine?: string
  descriptionHtml?: string
  /** Mechanical rules text with typed colon lead-ins — preferred over plain `descriptionHtml`. */
  rulesProse?: StatBlockProseDocument
}

export type SpellDisplayContext = {
  monster: Monster
  equipmentById: ReadonlyMap<string, Equipment>
  monsterName: string
  spellsById?: ReadonlyMap<string, MonsterReferencedSpell>
  catalogStatus: 'ready' | 'unavailable'
  catalogState: MonsterCatalogLoadState
  magicPropertyProvider: MagicPropertyDefinitionProvider
  spellsInBody: Map<string, Extract<MonsterAction | MonsterReaction, { kind: 'spell' }>>
}

export function buildSpellDisplayContext(input: {
  monster: Monster
  equipmentById: ReadonlyMap<string, Equipment>
  catalogState: MonsterCatalogLoadState
  spellsById?: ReadonlyMap<string, MonsterReferencedSpell>
  spellCatalogStatus?: 'ready' | 'unavailable'
  magicPropertyProvider: MagicPropertyDefinitionProvider
}): SpellDisplayContext {
  return {
    monster: input.monster,
    equipmentById: input.equipmentById,
    monsterName: input.monster.name,
    spellsById: input.spellsById,
    catalogStatus: input.spellCatalogStatus ?? 'unavailable',
    catalogState: input.catalogState,
    magicPropertyProvider: input.magicPropertyProvider,
    spellsInBody: new Map(
      availableBodyRows([
        ...input.monster.actions,
        ...input.monster.bonusActions,
        ...input.monster.reactions,
        ...monsterActionSectionRows<MonsterLegendaryAction>(input.monster, 'legendaryActions'),
      ])
        .filter((action) => action.kind === 'spell')
        .map((action) => [action.id, action]),
    ),
  }
}

type ActionFacingStats = Pick<
  DerivedMonsterStatBlock,
  'attacks' | 'proficiencyBonus' | 'spellcasting'
>

function findAttackLine(
  derived: ActionFacingStats | null | undefined,
  section: DerivedMonsterAttackLine['section'],
  actionId: string,
): DerivedMonsterAttackLine | undefined {
  return derived?.attacks.find((line) => line.section === section && line.id === actionId)
}

function actionDisplayIdentity(
  action: MonsterActionIdentitySubject,
  monster: Monster,
  equipmentById: ReadonlyMap<string, Equipment>,
  catalogState: MonsterCatalogLoadState,
  magicPropertyProvider: MagicPropertyDefinitionProvider,
) {
  return resolveMonsterActionIdentity({
    action,
    equipment: monster.equipment,
    equipmentCatalog: equipmentById,
    magicPropertyProvider,
    equipmentCatalogStatus: catalogState,
  })
}

function proficiencyBonusForDisplay(
  monster: Monster,
  derived: ActionFacingStats | null | undefined,
): number | undefined {
  if (derived) return derived.proficiencyBonus
  return CHALLENGE_RATING_MECHANICS[monster.challengeRating]?.proficiencyBonus
}

function spellcastingAbilityScore(
  monster: Monster,
  source: CastingAbility | undefined,
): number | undefined {
  if (!source) return undefined
  if (source.kind === 'ability') {
    return monster.abilityScores[source.ability]
  }
  const shared = findSpellCastingSource(monster, source.entryId)
  return shared ? monster.abilityScores[shared.ability] : undefined
}

function saveResolutionDcSource(action: Extract<MonsterAction, { kind: 'save' }>) {
  const method = action.resolution?.method
  if (!method || method.kind !== 'saving-throw') return undefined
  return method.dcSource
}

function spellcastingAbilityScoreForSaveMethod(
  monster: Monster,
  dcSource: ReturnType<typeof saveResolutionDcSource>,
): number | undefined {
  if (!dcSource || dcSource.kind !== 'spellcasting') return undefined
  return spellcastingAbilityScore(monster, dcSource.castingAbility)
}

function escapeTraitSentence(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function escapeStatBlockText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function proseSavingThrowParagraph(
  monster: Monster,
  effect: SavingThrowEffect | undefined,
  derived: ActionFacingStats | null | undefined,
): string | undefined {
  const prose = proseSavingThrowProse(monster, effect, derived)
  if (!prose) return undefined
  return joinStatBlockProsePlainText(prose)
}

export function proseSavingThrowProse(
  monster: Monster,
  effect: SavingThrowEffect | undefined,
  derived: ActionFacingStats | null | undefined,
): StatBlockProse | undefined {
  if (!effect?.ability || !effect.targets.trim() || !effect.failure.trim()) return undefined
  const dc = resolveProseSavingThrowDc({
    source: effect.dcSource,
    proficiencyBonus: proficiencyBonusForDisplay(monster, derived),
    spellcastingAbilityScore:
      effect.dcSource.kind === 'spellcasting'
        ? spellcastingAbilityScore(monster, effect.dcSource.castingAbility)
        : undefined,
  })
  return formatSavingThrowClausesProse({
    abilityLabel: getAbilityLabel(effect.ability),
    dc,
    targets: effect.targets,
    failure: effect.failure,
    success: effect.success,
  })
}

function appendTurnLimitToDocument(
  document: StatBlockProseDocument | undefined,
  action: { kind: string; onceUntilNextTurn?: boolean },
  monsterName: string,
  hasSavingThrow: boolean,
): StatBlockProseDocument | undefined {
  if (action.kind === 'multiattack' || action.onceUntilNextTurn !== true) return document
  const tail = formatOnceUntilNextTurnProse({
    monsterName,
    kind: action.kind,
    hasSavingThrow,
  })
  if (!document || document.length === 0) return [tail]
  const last = document[document.length - 1]
  if (!last || last.length === 0) return [...document, tail]
  return [...document.slice(0, -1), [...last, statBlockProseSpacing(), ...tail]]
}

function joinRulesAndSavingThrow(
  rules: string | undefined,
  paragraph: string | undefined,
): string | undefined {
  const rulesHtml = rules && !monsterRichTextIsEmpty(rules) ? rules : ''
  const saveHtml = paragraph ? `<p>${escapeTraitSentence(paragraph)}</p>` : ''
  const body = `${rulesHtml}${saveHtml}`
  return body || undefined
}

function withTurnLimit(
  body: string | undefined,
  action: { kind: string; onceUntilNextTurn?: boolean },
  monsterName: string,
  html: boolean,
  hasSavingThrow = false,
): string | undefined {
  if (action.kind === 'multiattack' || action.onceUntilNextTurn !== true) return body
  const sentence = formatOnceUntilNextTurnSentence({
    monsterName,
    kind: action.kind,
    hasSavingThrow,
  })
  if (!body) return html ? `<p>${sentence}</p>` : sentence
  return html ? `${body}<p>${sentence}</p>` : `${body} ${sentence}`
}

function resolutionWithCompleteArea<T extends { areaOfEffect?: unknown }>(resolution: T): T {
  if (resolution.areaOfEffect === undefined) return resolution
  const complete = completeAreaGeometry(resolution.areaOfEffect)
  if (complete) return { ...resolution, areaOfEffect: complete }
  const next = { ...resolution }
  delete next.areaOfEffect
  return next
}

function formatSaveActionContent(
  monster: Monster,
  action: Extract<MonsterAction | MonsterReaction, { kind: 'save' }>,
  derived: ActionFacingStats | null | undefined,
  displayName: string,
): { rulesProse?: StatBlockProseDocument; fallbackBody?: string } {
  const dcSource = saveResolutionDcSource(action)
  if (!action.resolution || !dcSource) return {}
  const resolution = resolutionWithCompleteArea(action.resolution)
  const formatted = formatMonsterSaveAction({
    action: { ...action, resolution },
    name: displayName,
    abilityScores: monster.abilityScores,
    proficiencyBonus: proficiencyBonusForDisplay(monster, derived),
    spellcastingAbilityScore: spellcastingAbilityScoreForSaveMethod(monster, dcSource),
  })
  return {
    rulesProse: [formatted.bodyProse],
    fallbackBody:
      appendMonsterActionSupplementalText(formatted.body, action.description) || undefined,
  }
}

function formatMultiattackActionBody(
  monster: Monster,
  action: Extract<MonsterAction, { kind: 'multiattack' }>,
  equipmentById: ReadonlyMap<string, Equipment>,
  catalogState: MonsterCatalogLoadState,
  magicPropertyProvider: MagicPropertyDefinitionProvider,
  spells: Pick<SpellDisplayContext, 'spellsById' | 'catalogStatus'>,
): string | undefined {
  if (catalogState !== 'ready') {
    const references = monsterReferencedActionIds(action)
    const needsEquipment = monster.actions.some(
      (target) => target.kind === 'weapon' && references.includes(target.id),
    )
    if (needsEquipment) {
      return catalogState === 'error' ? MONSTER_UNRESOLVED_CATALOG_REFERENCE : undefined
    }
  }
  const generated = formatMonsterMultiattackResult({
    monsterName: monster.name,
    action,
    actions: monster.actions,
    bonusActions: monster.bonusActions as MonsterAction[],
    equipment: monster.equipment,
    equipmentCatalog: equipmentById,
    magicPropertyProvider,
    spellsById: spells.spellsById,
    spellCatalogStatus: spells.catalogStatus,
  })
  const sentence = generated.status === 'ready' ? generated.sentence : ''
  return appendMonsterActionSupplementalText(sentence, action.description) || undefined
}

function resolveActionAttackLine(
  catalogState: MonsterCatalogLoadState,
  attack: DerivedMonsterAttackLine | undefined,
): string | undefined {
  if (catalogState === 'ready' && attack) {
    return formatMonsterAttackAction(attack) ?? MONSTER_UNRESOLVED_CATALOG_REFERENCE
  }
  if (catalogState === 'error' || (catalogState === 'ready' && !attack)) {
    return MONSTER_UNRESOLVED_CATALOG_REFERENCE
  }
  return undefined
}

function parryFollowUpName(
  action: Extract<MonsterReaction, { kind: 'parry' }>,
  spells: SpellDisplayContext,
): string | undefined {
  if (!action.followUpActionId) return undefined
  const target = spells.monster.actions.find((row) => row.id === action.followUpActionId)
  if (!target || !isMonsterActionAttackKind(target.kind)) return undefined
  const identity = actionDisplayIdentity(
    target,
    spells.monster,
    spells.equipmentById,
    spells.catalogState,
    spells.magicPropertyProvider,
  )
  if (target.kind === 'weapon' && identity.sourceState !== 'resolved') return undefined
  const name = identity.displayName.trim()
  return name.length > 0 ? name : undefined
}

function hasMissingInvocationSource(
  action: Extract<MonsterAction | MonsterReaction | MonsterLegendaryAction, { kind: 'spell' }>,
  monster: Monster,
): boolean {
  return (
    action.spellInvocation === 'use-entry' &&
    action.castingAbility?.kind === 'shared' &&
    !findSpellCastingSource(monster, action.castingAbility.entryId)
  )
}

function mapSpellActionFacing(
  action: Extract<MonsterAction | MonsterReaction | MonsterLegendaryAction, { kind: 'spell' }>,
  section: DerivedMonsterAttackLine['section'],
  derived: ActionFacingStats | null | undefined,
  spells: SpellDisplayContext,
  identityName: string,
): MonsterActionRulesFacing {
  const proficiencyBonus =
    CHALLENGE_RATING_MECHANICS[spells.monster.challengeRating]?.proficiencyBonus
  const lines =
    derived?.spellcasting ??
    (proficiencyBonus === undefined
      ? []
      : deriveSpellcastingLines(spells.monster, proficiencyBonus))
  const spellLine = lines.find((line) => line.id === action.id && line.section === section)
  const rendered = formatMonsterSpellEntry({
    entry: { ...action, name: identityName },
    monsterName: spells.monsterName,
    section,
    spellsById: spells.spellsById,
    catalogStatus: spells.catalogStatus,
    spellsInBody: spells.spellsInBody,
    saveDc: spellLine?.saveDc,
  })
  const rulesProse = hasMissingInvocationSource(action, spells.monster)
    ? undefined
    : appendTurnLimitToDocument(rendered.bodyProse, action, spells.monsterName, false)
  const supplemental =
    action.description && !monsterRichTextIsEmpty(action.description)
      ? action.description
      : undefined
  return {
    id: action.id,
    identityName,
    heading: rendered.heading,
    rulesProse,
    descriptionHtml: supplemental,
  }
}

function mapSaveActionFacing(
  action: Extract<MonsterAction | MonsterReaction, { kind: 'save' }>,
  name: string,
  derived: ActionFacingStats | null | undefined,
  spells: SpellDisplayContext,
  identityName: string,
): MonsterActionRulesFacing {
  const { rulesProse, fallbackBody } = formatSaveActionContent(
    spells.monster,
    action,
    derived,
    identityName,
  )
  const rulesWithTurn = appendTurnLimitToDocument(rulesProse, action, spells.monsterName, false)
  const mechanical = fallbackBody
    ? withTurnLimit(fallbackBody, action, spells.monsterName, false)
    : undefined
  const supplemental =
    action.description && !monsterRichTextIsEmpty(action.description)
      ? action.description
      : undefined
  const hasStructuredRules = Boolean(rulesWithTurn && rulesWithTurn.length > 0)
  return {
    id: action.id,
    identityName,
    heading: name,
    rulesProse: hasStructuredRules ? rulesWithTurn : undefined,
    descriptionHtml: hasStructuredRules
      ? supplemental
      : mechanical
        ? `<p>${escapeStatBlockText(mechanical)}</p>`
        : withTurnLimit(action.description, action, spells.monsterName, true),
  }
}

function mapActionReferenceFacing(
  action: Extract<MonsterLegendaryAction | MonsterReaction, { kind: 'action-reference' }>,
  name: string,
  spells: SpellDisplayContext,
): MonsterActionRulesFacing {
  const generated = formatMonsterActionReference({
    monsterName: spells.monsterName,
    action,
    actions: spells.monster.actions,
    equipment: spells.monster.equipment,
    equipmentCatalog: spells.equipmentById,
    equipmentCatalogStatus: spells.catalogState,
    magicPropertyProvider: spells.magicPropertyProvider,
  })
  const text = generated ? withTurnLimit(generated, action, spells.monsterName, false) : ''
  const supplemental = 'description' in action ? action.description : undefined
  const descriptionHtml = text
    ? `<p>${escapeStatBlockText(text)}</p>${supplemental ?? ''}`
    : supplemental
  return { id: action.id, identityName: name, heading: name, descriptionHtml }
}

function mapMultiattackActionFacing(
  action: Extract<MonsterAction, { kind: 'multiattack' }>,
  name: string,
  _derived: ActionFacingStats | null | undefined,
  catalogState: MonsterCatalogLoadState,
  spells: SpellDisplayContext,
): MonsterActionRulesFacing {
  const body = formatMultiattackActionBody(
    spells.monster,
    action,
    spells.equipmentById,
    catalogState,
    spells.magicPropertyProvider,
    spells,
  )
  return {
    id: action.id,
    identityName: name,
    heading: name,
    descriptionHtml: body
      ? `<p>${withTurnLimit(body, action, spells.monsterName, false)}</p>`
      : action.description,
  }
}

function referenceSourceTitles(spells: SpellDisplayContext): Map<string, string> {
  const sourceTitles = new Map<string, string>()
  for (const action of spells.monster.actions) {
    const name = actionDisplayIdentity(
      action,
      spells.monster,
      spells.equipmentById,
      spells.catalogState,
      spells.magicPropertyProvider,
    ).displayName.trim()
    if (name && name !== action.id && name !== MONSTER_UNRESOLVED_CATALOG_REFERENCE) {
      sourceTitles.set(action.id, name)
    }
  }
  return sourceTitles
}

function assignReferenceHeadings(
  actions: readonly (
    | MonsterAction
    | MonsterBonusAction
    | MonsterReaction
    | MonsterLegendaryAction
  )[],
  sourceTitles: ReadonlyMap<string, string>,
  headings: Map<string, string>,
  taken: Set<string>,
  authored: boolean,
): void {
  for (const action of actions) {
    if (action.kind !== 'action-reference') continue
    const stored = action.name?.trim()
    if (authored) {
      if (!stored) continue
      headings.set(action.id, stored)
      taken.add(stored)
      continue
    }
    if (stored) continue
    const title = nextDistinctTitle(
      presentActionReference({ actionIds: action.actionIds, sourceTitles }).fallbackTitle,
      taken,
    )
    headings.set(action.id, title)
    taken.add(title)
  }
}

export function actionReferenceHeadings(
  actions: readonly (
    | MonsterAction
    | MonsterBonusAction
    | MonsterReaction
    | MonsterLegendaryAction
  )[],
  spells: SpellDisplayContext,
): Map<string, string> {
  if (!actions.some((action) => action.kind === 'action-reference')) return new Map()
  const sourceTitles = referenceSourceTitles(spells)
  const taken = new Set<string>()
  const headings = new Map<string, string>()
  assignReferenceHeadings(actions, sourceTitles, headings, taken, true)
  assignReferenceHeadings(actions, sourceTitles, headings, taken, false)
  return headings
}

function mapGeneratedBonusActionFacing(
  action: Extract<MonsterBonusAction, { kind: 'leap' | 'teleport' | 'take-actions' }>,
  name: string,
  monsterName: string,
): MonsterActionRulesFacing {
  const body =
    action.kind === 'leap'
      ? formatMonsterLeap({
          monsterName,
          distanceFeet: action.distanceFeet,
          movementFeet: action.movementFeet,
        })
      : action.kind === 'teleport'
        ? formatMonsterTeleport({
            monsterName,
            distanceFeet: action.distanceFeet,
            passenger: action.passenger,
          })
        : formatMonsterTakeActions({
            monsterName,
            standardActions: action.standardActions,
            combination: action.combination,
            restriction: action.restriction,
          })
  const descriptionHtml = body ? `<p>${escapeStatBlockText(body)}</p>` : undefined
  return {
    id: action.id,
    identityName: name,
    heading: name,
    descriptionHtml,
  }
}

function mapSpecialActionFacing(
  action: Extract<MonsterAction | MonsterReaction, { kind: 'special' }>,
  name: string,
  derived: ActionFacingStats | null | undefined,
  spells: SpellDisplayContext,
): MonsterActionRulesFacing {
  const saveProse = proseSavingThrowProse(spells.monster, action.savingThrow, derived)
  const rulesProse = appendTurnLimitToDocument(
    saveProse ? [saveProse] : undefined,
    action,
    spells.monsterName,
    Boolean(saveProse),
  )
  const paragraph = proseSavingThrowParagraph(spells.monster, action.savingThrow, derived)
  const hasRules = Boolean(rulesProse && rulesProse.length > 0)
  const supplemental =
    action.description && !monsterRichTextIsEmpty(action.description)
      ? action.description
      : undefined
  return {
    id: action.id,
    identityName: name,
    heading: name,
    rulesProse: hasRules ? rulesProse : undefined,
    descriptionHtml: hasRules
      ? supplemental
      : withTurnLimit(
          joinRulesAndSavingThrow(action.description, paragraph),
          action,
          spells.monsterName,
          true,
          Boolean(paragraph),
        ),
  }
}

function mapParryActionFacing(
  action: Extract<MonsterReaction, { kind: 'parry' }>,
  name: string,
  spells: SpellDisplayContext,
): MonsterActionRulesFacing {
  const response = formatMonsterParryResponse({
    monsterName: spells.monsterName,
    acBonus: action.acBonus,
    followUpAttackName: parryFollowUpName(action, spells),
  })
  const descriptionHtml = response ? `<p>${escapeStatBlockText(response)}</p>` : undefined
  return {
    id: action.id,
    identityName: name,
    heading: name,
    descriptionHtml,
  }
}

function deriveActionAttackLine(
  action: Parameters<typeof resolveMonsterDraftAttackEntry>[0]['action'],
  section: DerivedMonsterAttackLine['section'],
  spells: SpellDisplayContext,
): DerivedMonsterAttackLine | undefined {
  const { result } = resolveMonsterDraftAttackEntry({
    action,
    monster: spells.monster,
    section,
    equipmentCatalog: spells.equipmentById,
    proficiencyBonus: CHALLENGE_RATING_MECHANICS[spells.monster.challengeRating]?.proficiencyBonus,
    magicPropertyProvider: spells.magicPropertyProvider,
  })
  return result.status === 'resolved' ? result.value : undefined
}

function mapAttackActionFacing(
  action: MonsterAction | MonsterBonusAction | MonsterReaction | MonsterLegendaryAction,
  section: DerivedMonsterAttackLine['section'],
  name: string,
  derived: ActionFacingStats | null | undefined,
  catalogState: MonsterCatalogLoadState,
  spells: SpellDisplayContext,
): MonsterActionRulesFacing {
  const attackCatalogState = action.kind === 'weapon' ? catalogState : 'ready'
  const attack =
    derived || attackCatalogState !== 'ready'
      ? findAttackLine(derived, section, action.id)
      : deriveActionAttackLine(action, section, spells)
  const attackLine = resolveActionAttackLine(attackCatalogState, attack)
  const parts =
    attack && attackCatalogState === 'ready' ? monsterAttackActionSentenceParts(attack) : undefined
  const rulesProse =
    parts && attackLine !== MONSTER_UNRESOLVED_CATALOG_REFERENCE
      ? [monsterAttackActionPartsToProse(parts)]
      : undefined
  return {
    id: action.id,
    identityName: name,
    heading: name,
    attackLine: rulesProse ? undefined : attackLine,
    rulesProse,
    descriptionHtml:
      'description' in action
        ? withTurnLimit(action.description, action, spells.monsterName, true)
        : undefined,
  }
}

function mapShapeShiftActionFacing(
  action: Extract<
    MonsterAction | MonsterBonusAction | MonsterReaction | MonsterLegendaryAction,
    { kind: 'shape-shift' }
  >,
  name: string,
  spells: SpellDisplayContext,
): MonsterActionRulesFacing {
  const generated = spells.monster.forms
    ? formatMonsterShapeShift({
        monsterName: spells.monsterName,
        baseSizes: spells.monster.sizes,
        baseMovement: spells.monster.movement,
        baseHover: spells.monster.hover,
        forms: spells.monster.forms,
        equipment: action.equipment,
        prerequisite: action.prerequisite,
        hasShapeShift: true,
        hasFormRestrictions: monsterHasFormRestrictions(spells.monster),
      })
    : ''
  const description = [generated, action.description].filter(Boolean).join(' ')
  return {
    id: action.id,
    identityName: name,
    heading: name,
    descriptionHtml: `<p>${escapeStatBlockText(description)}</p>`,
  }
}

// fallow-ignore-next-line complexity
function resolveActionFacingBody(
  action: MonsterAction | MonsterBonusAction | MonsterReaction | MonsterLegendaryAction,
  section: DerivedMonsterAttackLine['section'],
  name: string,
  identityName: string,
  derived: ActionFacingStats | null | undefined,
  catalogState: MonsterCatalogLoadState,
  spells: SpellDisplayContext,
): MonsterActionRulesFacing {
  const kind = action.kind as MonsterActionKind
  switch (kind) {
    case 'spell':
      return mapSpellActionFacing(
        action as Extract<MonsterAction | MonsterLegendaryAction, { kind: 'spell' }>,
        section,
        derived,
        spells,
        identityName,
      )
    case 'shape-shift':
      return mapShapeShiftActionFacing(
        action as Extract<MonsterBonusAction, { kind: 'shape-shift' }>,
        name,
        spells,
      )
    case 'special':
      return mapSpecialActionFacing(
        action as Extract<MonsterAction | MonsterReaction, { kind: 'special' }>,
        name,
        derived,
        spells,
      )
    case 'save':
      return mapSaveActionFacing(
        action as Extract<MonsterAction | MonsterLegendaryAction, { kind: 'save' }>,
        name,
        derived,
        spells,
        identityName,
      )
    case 'action-reference':
      return mapActionReferenceFacing(
        action as Extract<
          MonsterAction | MonsterBonusAction | MonsterReaction,
          { kind: 'action-reference' }
        >,
        name,
        spells,
      )
    case 'leap':
    case 'teleport':
    case 'take-actions':
      return mapGeneratedBonusActionFacing(
        action as Extract<MonsterBonusAction, { kind: 'leap' | 'teleport' | 'take-actions' }>,
        name,
        spells.monsterName,
      )
    case 'parry':
      return mapParryActionFacing(
        action as Extract<MonsterReaction, { kind: 'parry' }>,
        name,
        spells,
      )
    case 'multiattack':
      return mapMultiattackActionFacing(
        action as Extract<MonsterAction, { kind: 'multiattack' }>,
        name,
        derived,
        catalogState,
        spells,
      )
    case 'weapon':
    case 'natural-weapon':
    case 'attack':
      return mapAttackActionFacing(
        action as Extract<MonsterAction, { kind: 'weapon' | 'natural-weapon' | 'attack' }>,
        section,
        name,
        derived,
        catalogState,
        spells,
      )
    default: {
      const unsupported: never = kind
      throw new Error('Unsupported monster action kind', { cause: unsupported })
    }
  }
}

export function resolveActionStatBlockRulesFacing(
  action: MonsterAction | MonsterBonusAction | MonsterReaction | MonsterLegendaryAction,
  section: DerivedMonsterAttackLine['section'],
  derived: ActionFacingStats | null | undefined,
  catalogState: MonsterCatalogLoadState,
  spells: SpellDisplayContext,
  referenceHeadings: ReadonlyMap<string, string>,
): MonsterActionRulesFacing {
  const identity = actionDisplayIdentity(
    action,
    spells.monster,
    spells.equipmentById,
    spells.catalogState,
    spells.magicPropertyProvider,
  )
  const baseHeading =
    action.kind === 'action-reference'
      ? (referenceHeadings.get(action.id) ?? identity.displayName)
      : identity.displayName
  const qualifiedHeading = applyMonsterEntryHeadingQualifiers(spells.monster, baseHeading, action)
  const facing = resolveActionFacingBody(
    action,
    section,
    qualifiedHeading,
    identity.displayName,
    derived,
    catalogState,
    spells,
  )
  return { ...facing, identityName: identity.displayName, heading: qualifiedHeading }
}

export function resolveActionStatBlockRulesFacingList(
  actions: readonly (
    | MonsterAction
    | MonsterBonusAction
    | MonsterReaction
    | MonsterLegendaryAction
  )[],
  section: DerivedMonsterAttackLine['section'],
  derived: ActionFacingStats | null | undefined,
  catalogState: MonsterCatalogLoadState,
  spells: SpellDisplayContext,
): MonsterActionRulesFacing[] {
  const headings = actionReferenceHeadings(actions, spells)
  return actions.map((action) =>
    resolveActionStatBlockRulesFacing(action, section, derived, catalogState, spells, headings),
  )
}
