import {
  buildEquipmentCompactSummary,
  CHARACTER_EQUIPMENT_INVENTORY_BUCKETS,
  createEquipmentCatalogContext,
  createSpellCatalogContext,
  presentEquipmentReferenceDisplayName,
  resolveEquipmentIdReference,
  formatSelectionSourceLabel,
  formatSpellConcentrationMarker,
  formatSpellRitualMarker,
  getSpellSchoolLabel,
  presentSpellReferenceDisplayName,
  resolveSpellReferenceOutcome,
  type ArmorClassRules,
  type CharacterBuildCatalogIndex,
  type CharacterEquipmentEntry,
  type CharacterEquipmentInventoryBucket,
  type CharacterSelectionSource,
  characterSpellIsPrepared,
  type CharacterSpellEntry,
  type Equipment,
  type Character,
  type Spell,
  type EquipmentCatalogScope,
  getCantripLevelLabel,
  proficiencyBonus,
  resolveSaveDc,
  spellAttackBonus,
  type Ability,
} from '@rpg/contracts'

import type { CatalogMetadataLine } from '@/features/content'

import {
  buildMissingCatalogCard,
  buildResolvedCatalogCard,
  catalogHeaderAvailability,
  type CatalogHeaderModelBase,
  type CharacterSheetCatalogCard,
  type CharacterSheetItemSource,
} from './character-sheet-catalog-card.lib'

/**
 * Character sheet catalog cards — resolved/missing view models for equipment and spells.
 *
 * Growth direction:
 * - Add new catalog-backed detail tabs by defining a `CharacterSheetCatalogCard<…>` alias
 *   with a domain-specific entity key (`equipment`, `spell`, …) and extra fields.
 * - Register unavailable copy in `CHARACTER_SHEET_CATALOG_UNAVAILABLE_MESSAGES` before wiring
 *   a `to*CatalogHeaderModel` mapper.
 * - Keep domain-specific builders, metadata mappers, and filter dimensions in per-content
 *   modules; only lift logic here when a second consumer needs the same primitive.
 *
 * Watch for:
 * - Occurrence identity: equipment rows need stable `id` values across duplicate references
 *   (see `resolveEquipmentOccurrenceId`); spells currently key on `spellId` or index fallback.
 * - Missing cards still carry the character `entry` so editors can repair broken references.
 * - Structured filters should exclude `status: 'missing'` cards (they lack catalog metadata).
 * - Header mappers own presentation-only fields; card types own sheet/builder data.
 */
export type { CharacterSheetItemSource }

type CatalogItemTone = 'default' | 'muted' | 'unavailable'
type SpellMarker = string

type CharacterSheetEquipmentCardExtra = {
  bucket: CharacterEquipmentInventoryBucket
  quantity: number
  equipped: boolean
}

export type CharacterSheetEquipmentCard = CharacterSheetCatalogCard<
  Equipment,
  CharacterEquipmentEntry,
  CharacterSheetEquipmentCardExtra,
  'equipment'
>

export type CharacterSheetEquipmentCardResolved = Extract<
  CharacterSheetEquipmentCard,
  { status: 'resolved' }
>

export type CharacterSheetEquipmentCardMissing = Extract<
  CharacterSheetEquipmentCard,
  { status: 'missing' }
>

type CharacterSheetSpellCardExtra = {
  prepared: boolean
  spellcastingFooter?: string
}

export type CharacterSheetSpellCard = CharacterSheetCatalogCard<
  Spell,
  CharacterSpellEntry,
  CharacterSheetSpellCardExtra,
  'spell'
>

export type CharacterSheetSpellCardResolved = Extract<
  CharacterSheetSpellCard,
  { status: 'resolved' }
>

export type CharacterSheetSpellCardMissing = Extract<CharacterSheetSpellCard, { status: 'missing' }>

export type EquipmentCatalogHeaderModel = CatalogHeaderModelBase<CatalogItemTone> & {
  sourceLabel?: string
  equipped: boolean
}

export type SpellCatalogHeaderModel = CatalogHeaderModelBase<CatalogItemTone> & {
  markers: readonly SpellMarker[]
  footerLabels: readonly string[]
}

/** Canonical provenance signature for duplicate occurrence identity. */
export function buildSourceSignature(sources: CharacterSelectionSource[] | undefined): string {
  if (!sources || sources.length === 0) return 'no-source'

  return [...sources]
    .map((source) => `${source.kind}:${source.sourceId ?? ''}:${source.grantId ?? ''}`)
    .sort()
    .join('|')
}

function normalizeSheetSources(
  sources: CharacterSelectionSource[] | undefined,
  catalogIndex: CharacterBuildCatalogIndex,
): CharacterSheetItemSource[] {
  const label = formatSelectionSourceLabel(sources, catalogIndex)
  return [{ label }]
}

function resolveEquipmentDisplayName(
  entry: CharacterEquipmentEntry,
  catalogIndex: CharacterBuildCatalogIndex,
  equipmentReferenceScope: EquipmentCatalogScope,
): string {
  if (entry.customName) return entry.customName
  const equipment = catalogIndex.equipment.get(entry.equipmentId)
  if (equipment) return equipment.name

  return presentEquipmentReferenceDisplayName(
    resolveEquipmentIdReference(
      entry.equipmentId,
      createEquipmentCatalogContext({
        status: 'ready',
        scope: equipmentReferenceScope,
        equipmentById: catalogIndex.equipment,
      }),
      equipmentReferenceScope,
    ),
  )
}

function resolveEquipmentOccurrenceId(
  entry: CharacterEquipmentEntry,
  bucket: CharacterEquipmentInventoryBucket,
  occurrenceIndex: number,
): string {
  if (entry.entryId) return entry.entryId

  return `${entry.equipmentId}:${bucket}:${buildSourceSignature(entry.sources)}:${occurrenceIndex}`
}

function buildEquipmentCards(
  character: Pick<Character, 'equipment'>,
  catalogIndex: CharacterBuildCatalogIndex,
  _armorClassRules: ArmorClassRules,
  equipmentReferenceScope: EquipmentCatalogScope,
): CharacterSheetEquipmentCard[] {
  const occurrenceCounts = new Map<string, number>()
  const cards: CharacterSheetEquipmentCard[] = []

  for (const bucket of CHARACTER_EQUIPMENT_INVENTORY_BUCKETS) {
    for (const entry of character.equipment[bucket]) {
      const signature = `${entry.equipmentId}:${bucket}:${buildSourceSignature(entry.sources)}`
      const occurrenceIndex = occurrenceCounts.get(signature) ?? 0
      occurrenceCounts.set(signature, occurrenceIndex + 1)

      const equipment = catalogIndex.equipment.get(entry.equipmentId)
      const displayName = resolveEquipmentDisplayName(entry, catalogIndex, equipmentReferenceScope)
      const sources = normalizeSheetSources(entry.sources, catalogIndex)
      const base = {
        id: resolveEquipmentOccurrenceId(entry, bucket, occurrenceIndex),
        displayName,
        referenceId: entry.equipmentId,
        bucket,
        quantity: entry.quantity,
        equipped: entry.equipped ?? false,
        sources,
      }

      cards.push(
        equipment
          ? buildResolvedCatalogCard(base, entry, equipment, 'equipment')
          : buildMissingCatalogCard(base, entry),
      )
    }
  }

  return cards
}

type SpellCardCharacterInput = Pick<Character, 'spells'> & {
  abilityScores?: Partial<Record<Ability, number>>
}

function resolveFeatSpellcastingFooter(
  entry: CharacterSpellEntry,
  abilityScores: Partial<Record<Ability, number>> | undefined,
  level: number,
): string | undefined {
  if (!entry.castingAbility || !abilityScores) return undefined
  const score = abilityScores[entry.castingAbility]
  if (score === undefined) return undefined
  const prof = proficiencyBonus(level)
  const dcResult = resolveSaveDc(
    { kind: 'caster' },
    { spellcastingAbilityScore: score, proficiencyBonus: prof },
  )
  const dc = dcResult?.status === 'resolved' ? dcResult.value : undefined
  if (dc === undefined) return undefined
  const attack = spellAttackBonus(score, prof)
  const attackLabel = attack >= 0 ? `+${attack}` : String(attack)
  return `DC ${dc} · ${attackLabel} to hit`
}

function buildSpellCards(
  character: SpellCardCharacterInput,
  catalogIndex: CharacterBuildCatalogIndex,
  level: number,
): CharacterSheetSpellCard[] {
  const spellCatalog = createSpellCatalogContext({
    status: 'ready',
    spellsById: catalogIndex.spells,
  })

  return character.spells.map((entry, index) => {
    const spell = catalogIndex.spells.get(entry.spellId)
    const displayName = spell
      ? spell.name
      : presentSpellReferenceDisplayName(resolveSpellReferenceOutcome(entry.spellId, spellCatalog))
    const sources = normalizeSheetSources(entry.sources, catalogIndex)
    const base = {
      displayName,
      referenceId: entry.spellId,
      prepared: characterSpellIsPrepared(entry),
      spellcastingFooter: resolveFeatSpellcastingFooter(entry, character.abilityScores, level),
      sources,
    }

    if (spell) {
      return buildResolvedCatalogCard({ ...base, id: entry.spellId }, entry, spell, 'spell')
    }

    return buildMissingCatalogCard({ ...base, id: `${entry.spellId}:${index}` }, entry)
  })
}

export function buildCharacterSheetEquipmentCards(
  character: Pick<Character, 'equipment'>,
  catalogIndex: CharacterBuildCatalogIndex,
  armorClassRules: ArmorClassRules,
  equipmentReferenceScope: EquipmentCatalogScope,
): CharacterSheetEquipmentCard[] {
  return buildEquipmentCards(character, catalogIndex, armorClassRules, equipmentReferenceScope)
}

export function buildCharacterSheetSpellCards(
  character: SpellCardCharacterInput,
  catalogIndex: CharacterBuildCatalogIndex,
  level: number,
): CharacterSheetSpellCard[] {
  return buildSpellCards(character, catalogIndex, level)
}

function mapEquipmentCompactSummaryToMetadataLines(
  equipment: Equipment,
  armorClassRules: ArmorClassRules,
): readonly CatalogMetadataLine[] {
  const { comparisonGroups } = buildEquipmentCompactSummary(equipment, { armorClassRules })
  if (comparisonGroups.length === 0) return []

  return [
    {
      segments: comparisonGroups.map((group) => ({
        type: 'text' as const,
        text: group,
      })),
    },
  ]
}

export function toEquipmentCatalogHeaderModel(
  card: CharacterSheetEquipmentCard,
  armorClassRules: ArmorClassRules,
): EquipmentCatalogHeaderModel {
  const availability = catalogHeaderAvailability(card.status, 'equipment')

  return {
    name: card.displayName,
    metadataLines:
      card.status === 'resolved'
        ? mapEquipmentCompactSummaryToMetadataLines(card.equipment, armorClassRules)
        : [],
    sourceLabel: card.sources[0]?.label,
    equipped: card.equipped,
    ...availability,
  }
}

function collectSpellMarkers(spell: Spell): SpellMarker[] {
  const markers: SpellMarker[] = []
  const concentration = formatSpellConcentrationMarker(spell.duration)
  if (concentration) markers.push(concentration)
  const ritual = formatSpellRitualMarker(spell.castingTime)
  if (ritual) markers.push(ritual)
  return markers
}

function mapSpellCompactSummaryToMetadataLines(spell: Spell): readonly CatalogMetadataLine[] {
  const levelLabel = spell.level === 0 ? getCantripLevelLabel() : `Level ${spell.level}`

  return [
    {
      segments: [
        { type: 'text', text: levelLabel },
        { type: 'text', text: getSpellSchoolLabel(spell.school) },
      ],
    },
  ]
}

export function toSpellCatalogHeaderModel(card: CharacterSheetSpellCard): SpellCatalogHeaderModel {
  const footerLabels = [
    card.sources[0]?.label,
    card.status === 'resolved' ? card.spellcastingFooter : undefined,
    card.prepared ? 'Prepared' : undefined,
  ].filter((label): label is string => Boolean(label))
  const availability = catalogHeaderAvailability(card.status, 'spell')

  return {
    name: card.displayName,
    metadataLines:
      card.status === 'resolved' ? mapSpellCompactSummaryToMetadataLines(card.spell) : [],
    markers: card.status === 'resolved' ? collectSpellMarkers(card.spell) : [],
    footerLabels,
    ...availability,
  }
}
