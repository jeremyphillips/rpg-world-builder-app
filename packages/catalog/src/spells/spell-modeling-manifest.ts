/**
 * Human-reviewed spell modeling manifest for SRD 5.2.1 catalog seeds.
 *
 * Source of truth for `modeling` metadata on seed JSON — apply via
 * `packages/catalog/scripts/apply-spell-modeling-metadata.mjs`.
 *
 * Promotion rules:
 * - Resolution seeds with editor round-trip support → `meaningful-partial` (+ gaps when prose riders remain)
 * - Spells with complete declared resolution scope → `mechanics-ready` (+ residual gaps when automation limits remain)
 * - Prose-only spells → `blocker` (+ residual `gaps` when applicable)
 */
import type { ContentModeling, ModelingBlocker, ModelingGapEntry } from '@rpg/contracts'

import { SRD_521_SPELL_SEED_RESOLUTION_SLUGS } from './spell-seed-resolution'

/** ISO datetime shared across the initial SRD 5.2.1 modeling audit (legacy L1 entries). */
export const SRD_521_SPELL_MODELING_REVIEWED_AT = '2026-07-15T00:00:00.000Z' as const

function gap(code: string, note?: string): ModelingGapEntry {
  return note ? { code, note } : { code }
}

function blockedProseOnly(
  blocker: ModelingBlocker,
  gaps?: readonly ModelingGapEntry[],
): ContentModeling {
  const modeling: ContentModeling = { blocker: { ...blocker } }
  if (gaps && gaps.length > 0) {
    modeling.gaps = [...gaps]
  }
  return modeling
}

function editorEligible(gaps?: readonly ModelingGapEntry[]): ContentModeling {
  const modeling: ContentModeling = { status: 'meaningful-partial' }
  if (gaps && gaps.length > 0) {
    modeling.gaps = [...gaps]
  }
  return modeling
}

function mechanicsReady(gaps?: readonly ModelingGapEntry[]): ContentModeling {
  const modeling: ContentModeling = { status: 'mechanics-ready' }
  if (gaps && gaps.length > 0) {
    modeling.gaps = [...gaps]
  }
  return modeling
}

function sufficientForCharacterSheet(gaps?: readonly ModelingGapEntry[]): ContentModeling {
  const modeling: ContentModeling = { status: 'sufficient-for-character-sheet' }
  if (gaps && gaps.length > 0) {
    modeling.gaps = [...gaps]
  }
  return modeling
}

/** Editor-eligible resolution spells — form round-trip verified in dashboard tests. */
const SRD_521_SPELL_MODELING_RESOLUTION_ENTRIES = {
  'acid-splash': mechanicsReady(),
  'arcane-hand': editorEligible([
    gap('multi-mode-choice', 'Forceful Hand and Interposing Hand modes stay prose'),
    gap('modifier-model-missing', 'Grasping Hand crush + spellcasting modifier stays prose'),
    gap('conditional-effect-model-missing', 'Grapple, push, and cover modes stay prose'),
    gap('independent-effect-object-model-missing', 'Hand object AC, HP, and duration stay prose'),
  ]),
  'burning-hands': sufficientForCharacterSheet([
    gap(
      'unconditional-application',
      'Object ignition applies regardless of save outcome until resolution-wide notes ship',
    ),
    gap('flammability-rules', 'Ignition/burning state not automated; rider documented on outcome'),
    gap('object-state-awareness', 'Worn or carried carve-out on object ignition rider'),
  ]),
  'chill-touch': mechanicsReady([
    gap('conditional-effect-model-missing', "Target can't regain Hit Points rider stays prose"),
    gap('duration-model-missing', 'Until the end of your next turn expiry stays prose'),
  ]),
  'cure-wounds': editorEligible([
    {
      code: 'modifier-model-missing',
      note: 'Spellcasting ability modifier on healing stays prose',
    },
  ]),
  'delayed-blast-fireball': editorEligible([
    gap('flammability-rules', 'Flammable object ignition rider stays prose'),
    gap(
      'progression-schema-missing',
      'Time-based accumulation (+1d6 per turn end while concentration holds) — not slot scaling',
    ),
    gap(
      'conditional-effect-model-missing',
      'Touch, throw, and early detonation branches stay prose',
    ),
  ]),
  'eldritch-blast': editorEligible([
    {
      code: 'dynamic-target-count',
      note: 'Beam count scales with character level',
    },
  ]),
  'false-life': mechanicsReady(),
  'finger-of-death': sufficientForCharacterSheet([
    gap(
      'summoning-model-missing',
      'A Humanoid killed by this spell rises as a Zombie; that creature stays prose',
    ),
  ]),
  fireball: sufficientForCharacterSheet([
    gap(
      'unconditional-application',
      'Object ignition applies regardless of save outcome until resolution-wide notes ship',
    ),
    gap('flammability-rules', 'Ignition/burning state not automated; rider documented on outcome'),
    gap('object-state-awareness', 'Worn or carried carve-out on object ignition rider'),
  ]),
  fear: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'condition' }),
  fly: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'movement' }),
  'fire-bolt': mechanicsReady([
    gap(
      'flammability-rules',
      'Ignition/burning state not automated; rider documented on hit outcome',
    ),
    gap('object-state-awareness', 'Worn or carried carve-out on object ignition rider'),
  ]),
  'guiding-bolt': editorEligible([
    gap('duration-model-missing', 'Advantage rider until end of your next turn stays prose'),
  ]),
  'ray-of-frost': editorEligible([
    gap('duration-model-missing', 'Speed reduction until start of your next turn stays prose'),
  ]),
  'shocking-grasp': editorEligible([
    gap(
      'conditional-effect-model-missing',
      'Opportunity Attack suppression until start of target next turn stays prose',
    ),
  ]),
  'starry-wisp': editorEligible([
    gap('conditional-effect-model-missing', 'Invisible condition and Dim Light riders stay prose'),
    gap('duration-model-missing', 'Riders until end of your next turn stay prose'),
  ]),
  'hellish-rebuke': editorEligible([
    {
      code: 'reaction-trigger',
      note: 'Damaging creature target implied by reaction trigger',
    },
  ]),
  'ice-knife': editorEligible([
    {
      code: 'chained-targets',
      note: 'Cold burst targets derived from primary hit or miss',
    },
    {
      code: 'unconditional-application',
      note: 'Cold burst applies regardless of attack outcome',
    },
  ]),
  'inflict-wounds': mechanicsReady(),
  'magic-missile': editorEligible([
    gap('projectile-target-allocation', 'Each dart may select a distinct creature within range'),
    gap(
      'dynamic-target-count',
      'Slot level above 1 adds one projectile (dart), not additional target capacity',
    ),
  ]),
  'lightning-bolt': sufficientForCharacterSheet(),
  'mass-cure-wounds': editorEligible([
    gap('modifier-model-missing', 'Spellcasting ability modifier on healing stays prose'),
    gap('chosen-within-area', 'Recipient selection within 30-ft sphere stays prose'),
    gap('progression-schema-missing', 'Slot +1d8 healing scaling stays prose'),
  ]),
  'mass-healing-word': editorEligible([
    {
      code: 'modifier-model-missing',
      note: 'Spellcasting ability modifier on healing stays prose',
    },
  ]),
  'poison-spray': mechanicsReady(),
  'ray-of-sickness': sufficientForCharacterSheet([
    gap('conditional-effect-model-missing', 'Poisoned condition rider stays prose'),
    gap('duration-model-missing', 'Until the end of your next turn on Poisoned stays prose'),
  ]),
  'sacred-flame': editorEligible([
    {
      code: 'conditional-effect-model-missing',
      note: 'Cover negation rider stays prose',
    },
  ]),
  thunderwave: editorEligible([
    {
      code: 'conditional-effect-model-missing',
      note: 'Push on failed save stays prose',
    },
    {
      code: 'object-state-awareness',
      note: 'Unsecured object push rider stays prose',
    },
  ]),
  'wall-of-fire': editorEligible([
    gap('wall-or-path-geometry', 'Wall placement and ongoing side damage stay prose'),
    gap('progression-schema-missing', 'Slot +1d8 damage scaling stays prose'),
  ]),
} as const satisfies Record<string, ContentModeling>

/** Prose-only spells — blocked from editor promotion until blocker capability ships. */
const SRD_521_SPELL_MODELING_PROSE_ONLY_ENTRIES = {
  'animal-friendship': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'condition' },
    [
      gap('conditional-effect-model-missing', 'Charm ends when target takes damage'),
      gap('object-state-awareness', 'Target must be a Beast'),
    ],
  ),
  aid: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'stat-modifier' }, [
    gap('progression-schema-missing', 'Slot +5 HP scaling stays prose'),
  ]),
  'animate-dead': blockedProseOnly({ code: 'summoning-model-missing' }, [
    gap('choice-model-missing', 'Bones vs corpse choice stays prose'),
    gap('dynamic-target-count', 'Slot +2 undead scaling stays prose'),
    gap('conditional-effect-model-missing', 'Reassert control vs animate stays prose'),
  ]),
  'animate-objects': blockedProseOnly({ code: 'summoning-model-missing' }, [
    gap('object-state-awareness', 'Worn, carried, fixed, and size eligibility stays prose'),
    gap('choice-model-missing', 'Object selection and size weighting stay prose'),
    gap('dynamic-target-count', 'Spellcasting modifier object cap stays prose'),
    gap('progression-schema-missing', 'Slot slam damage scaling stays prose'),
  ]),
  'antimagic-field': blockedProseOnly(
    {
      code: 'effect-schema-missing',
      capabilityId: 'persistent-zone',
      note: 'Antimagic suppression emanation',
    },
    [
      gap('moving-aura-origin', 'Caster-following 10-foot emanation stays prose'),
      gap(
        'conditional-effect-model-missing',
        'Suppression, artifact/deity exceptions, and portal closure stay prose',
      ),
    ],
  ),
  'aura-of-life': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'stat-modifier' },
    [
      gap(
        'conditional-effect-model-missing',
        '1 HP at turn start when at 0 HP in aura stays prose',
      ),
    ],
  ),
  'bestow-curse': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'condition' }, [
    gap('choice-model-missing', 'Curse mode choice stays prose'),
    gap('conditional-effect-model-missing', 'Repeating saves and extra 1d8 rider stay prose'),
    gap('progression-schema-missing', 'Slot duration and concentration rules stay prose'),
  ]),
  bless: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'stat-modifier' }, [
    gap('dynamic-target-count', 'Slot +1 target per level above 1'),
  ]),
  'charm-person': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'condition' }, [
    gap('dynamic-target-count', 'Slot +1 target per level above 1'),
    gap(
      'conditional-effect-model-missing',
      'Advantage when fighting the target and post-charm awareness stay prose',
    ),
  ]),
  'chain-lightning': blockedProseOnly({ code: 'chained-targets' }),
  'color-spray': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'condition' }),
  'cone-of-cold': blockedProseOnly({ code: 'effect-schema-missing' }),
  'contact-other-plane': blockedProseOnly(
    {
      code: 'effect-schema-missing',
      note: 'Self-recipient Int saving throw (self-without-area) is deferred — capability gate self-recipient-saving-throw-resolution. Fixed DC 15 + 6d6 Psychic on fail are otherwise schema-ready.',
    },
    [
      gap(
        'conditional-effect-model-missing',
        'Failed-save Incapacitated condition stays prose until condition effects ship',
      ),
      gap(
        'duration-model-missing',
        'Incapacitated until Long Rest; Greater Restoration ends the effect',
      ),
    ],
  ),
  contingency: blockedProseOnly(
    {
      code: 'effect-schema-missing',
      note: 'Stored spell with a caster-defined trigger and deferred execution.',
    },
    [
      gap('choice-model-missing', 'Contingent spell and trigger choice stay prose'),
      gap('conditional-effect-model-missing', 'Trigger fires contingent spell automatically'),
      gap('concurrent-effect-limit', 'Only one Contingency spell active on caster at a time'),
      gap('object-state-awareness', 'Material component must remain on caster person'),
    ],
  ),
  counterspell: blockedProseOnly(
    { code: 'targeting-model-missing', capabilityId: 'spell-negation' },
    [
      gap('reaction-trigger', 'Interrupt when creature casts stays prose'),
      gap('effect-schema-missing', 'Cast dissipate mechanics stay prose'),
    ],
  ),
  'create-or-destroy-water': blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('multi-mode-choice', 'Create Water vs Destroy Water modes stay prose'),
    gap('progression-schema-missing', 'Cube size and gallon volume slot scaling stay prose'),
  ]),
  'ensnaring-strike': blockedProseOnly({ code: 'weapon-attack-modification-model-missing' }, [
    gap(
      'conditional-effect-model-missing',
      'Restrained, ongoing damage, and Athletics escape stay prose',
    ),
    gap('object-state-awareness', 'Large or larger creatures have Advantage on the initial save'),
  ]),
  'dancing-lights': blockedProseOnly(
    {
      code: 'independent-effect-object-model-missing',
      note: 'Persistent movable lights — capability must cover controllable constructs',
    },
    [
      gap('multi-mode-choice', 'Four lights vs combined humanlike form stays prose'),
      gap('moving-aura-origin', 'Bonus-action light relocation stays prose'),
      gap(
        'conditional-effect-model-missing',
        'Tether, range vanish, and illusion presentation riders stay prose',
      ),
    ],
  ),
  darkness: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'persistent-zone' }, [
    gap('multi-mode-choice', 'Point sphere vs object emanation stays prose'),
    gap('object-state-awareness', 'Object not worn or carried stays prose'),
    gap('conditional-effect-model-missing', 'Dispel lower-level light overlap stays prose'),
  ]),
  'dissonant-whispers': blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('reaction-trigger', 'Forced reaction movement on failed save stays prose'),
    gap('progression-schema-missing', 'Slot +1d6 damage scaling stays prose'),
  ]),
  'death-ward': blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap(
      'conditional-effect-model-missing',
      '0 HP substitution and instant-death negation stay prose',
    ),
  ]),
  'detect-evil-and-good': blockedProseOnly({
    code: 'effect-schema-missing',
    capabilityId: 'detection',
  }),
  'detect-magic': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'detection' }),
  'detect-thoughts': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'detection' }),
  'dimension-door': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'movement' }),
  'detect-poison-and-disease': blockedProseOnly({
    code: 'effect-schema-missing',
    capabilityId: 'detection',
  }),
  'dispel-magic': blockedProseOnly(
    { code: 'targeting-model-missing', capabilityId: 'spell-negation' },
    [
      gap('effect-schema-missing', 'End ongoing spell mechanics stay prose'),
      gap('progression-schema-missing', 'Auto-end threshold by slot stays prose'),
    ],
  ),
  'dragons-breath': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'action-grant' },
    [
      gap('multi-mode-choice', 'Damage type choice stays prose'),
      gap('progression-schema-missing', 'Slot +1d6 damage scaling stays prose'),
      gap('conditional-effect-model-missing', 'Delegated Magic-action breath stays prose'),
    ],
  ),
  druidcraft: blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('multi-mode-choice', 'Weather, bloom, sensory, and fire-play modes stay prose'),
  ]),
  elementalism: blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('multi-mode-choice', 'Element beckon and sculpt modes stay prose'),
  ]),
  'expeditious-retreat': blockedProseOnly({
    code: 'effect-schema-missing',
    capabilityId: 'action-grant',
  }),
  'faerie-fire': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'condition' }, [
    gap(
      'conditional-effect-model-missing',
      'Creature save vs automatic object outline; may need per-recipient resolution later',
    ),
  ]),
  'feather-fall': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'movement' }, [
    gap('reaction-trigger', 'Cast when a falling creature is seen within range'),
  ]),
  'fog-cloud': blockedProseOnly({
    code: 'effect-schema-missing',
    capabilityId: 'persistent-zone',
  }),
  'healing-word': blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('modifier-model-missing', 'Spellcasting ability modifier on healing stays prose'),
    gap('progression-schema-missing', 'Slot +2d4 healing scaling stays prose'),
  ]),
  'glyph-of-warding': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'persistent-zone' },
    [
      gap('multi-mode-choice', 'Explosive rune vs spell glyph stays prose'),
      gap('choice-model-missing', 'Trigger and filter configuration stay prose'),
      gap('conditional-effect-model-missing', 'Triggered burst and stored spell stay prose'),
      gap('progression-schema-missing', 'Slot damage and stored spell level stay prose'),
    ],
  ),
  'greater-restoration': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'condition' },
    [gap('choice-model-missing', 'Pick effect from list stays prose')],
  ),
  guidance: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'stat-modifier' }, [
    gap('choice-model-missing', 'Chosen skill for ability check bonus stays prose'),
  ]),
  heroism: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'stat-modifier' }, [
    gap('modifier-model-missing', 'Temporary Hit Points equal to spellcasting modifier each turn'),
    gap('conditional-effect-model-missing', 'Frightened immunity stays prose'),
  ]),
  hex: blockedProseOnly(
    {
      code: 'effect-schema-missing',
      capabilityId: 'condition',
      note: 'May later split into condition + mark when mark family ships',
    },
    [
      gap('choice-model-missing', 'Chosen ability for disadvantage stays prose'),
      gap('retargetable-mark', 'Mark moves to a new creature when target drops to 0 HP'),
      gap('conditional-effect-model-missing', 'Extra necrotic damage on hit stays prose'),
    ],
  ),
  'hideous-laughter': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'condition' },
    [
      gap(
        'conditional-effect-model-missing',
        'Repeating saves and damage-triggered save advantage stay prose',
      ),
    ],
  ),
  'hunters-mark': blockedProseOnly(
    {
      code: 'effect-schema-missing',
      capabilityId: 'condition',
      note: 'May later split into condition + mark when mark family ships',
    },
    [
      gap('retargetable-mark', 'Mark moves to a new creature when quarry drops to 0 HP'),
      gap('conditional-effect-model-missing', 'Extra force damage on hit stays prose'),
    ],
  ),
  identify: blockedProseOnly({
    code: 'effect-schema-missing',
    capabilityId: 'information-reveal',
  }),
  invisibility: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'condition' }),
  'illusory-script': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'illusion' }, [
    gap('choice-model-missing', 'Designated viewers at cast time stay prose'),
  ]),
  jump: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'movement' }, [
    gap('dynamic-target-count', 'Slot +1 target per level above 1'),
  ]),
  'lesser-restoration': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'condition' },
    [gap('choice-model-missing', 'Pick condition from list stays prose')],
  ),
  levitate: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'movement' }, [
    gap('conditional-effect-model-missing', 'Unwilling Con save stays prose'),
    gap('object-state-awareness', 'Creature vs loose object stays prose'),
  ]),
  light: blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('object-state-awareness', 'Object not worn or carried stays prose'),
    gap(
      'area-origin-model-missing',
      'Object-attached light origin only — not self/point area geometry',
    ),
    gap('conditional-effect-model-missing', 'Cover blocks light; recast ends prior light'),
  ]),
  longstrider: blockedProseOnly(
    {
      code: 'effect-schema-missing',
      capabilityId: 'stat-modifier',
      note: 'Future movement-modifier may group speed changes more usefully',
    },
    [gap('dynamic-target-count', 'Slot +1 target per level above 1')],
  ),
  'mage-armor': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'stat-modifier' }, [
    gap('object-state-awareness', 'Target must not be wearing armor'),
    gap('conditional-effect-model-missing', 'Spell ends early if target dons armor'),
  ]),
  'mage-hand': blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('object-state-awareness', 'Weight limit and object manipulation eligibility stay prose'),
    gap(
      'conditional-effect-model-missing',
      'Distance vanish, recast ends, and no attack or magic-item activation stay prose',
    ),
  ]),
  'magic-jar': blockedProseOnly(
    {
      code: 'effect-schema-missing',
      note: 'Possession/soul-transfer state machine — future possession-model-missing family',
    },
    [
      gap(
        'conditional-effect-model-missing',
        'Possession save, host death, and container destruction branches stay prose',
      ),
      gap('object-state-awareness', 'Protection from Evil and Magic Circle ward possession'),
      gap('choice-model-missing', 'Return to body vs possess attempt stays prose'),
    ],
  ),
  'mass-suggestion': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'condition' },
    [
      gap(
        'conditional-effect-model-missing',
        'Suggestion activity, damage ends charm, and early completion stay prose',
      ),
      gap('progression-schema-missing', 'Slot duration tiers at levels 7, 8, and 9 stay prose'),
    ],
  ),
  mending: blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('object-state-awareness', 'Break size limit and magic-item repair bounds stay prose'),
  ]),
  message: blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap(
      'conditional-effect-model-missing',
      'Barrier, silence, and familiar-target routing stay prose',
    ),
  ]),
  'minor-illusion': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'illusion' }, [
    gap('multi-mode-choice', 'Sound vs image mode stays prose'),
  ]),
  'misty-step': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'movement' }),
  'pass-without-trace': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'stat-modifier' },
    [gap('chosen-within-area', 'Allies chosen within aura stay prose')],
  ),
  'plane-shift': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'movement' }),
  'planar-binding': blockedProseOnly({ code: 'summoning-model-missing' }, [
    gap('effect-schema-missing', 'Service binding mechanics stay prose'),
    gap('conditional-effect-model-missing', 'Save, hostile twist, extend summon stay prose'),
    gap('progression-schema-missing', 'Slot duration scaling stays prose'),
  ]),
  polymorph: blockedProseOnly({ code: 'transformation-model-missing' }, [
    gap('choice-model-missing', 'Beast form choice stays prose'),
    gap('conditional-effect-model-missing', 'Save, THP tracking, early end stay prose'),
  ]),
  'produce-flame': blockedProseOnly({ code: 'multi-mode-choice' }, [
    gap('conditional-effect-model-missing', 'Held flame light and hurled attack modes stay prose'),
    gap('progression-schema-missing', 'Cantrip damage scaling stays prose'),
  ]),
  'power-word-kill': blockedProseOnly({ code: 'effect-schema-missing' }),
  'power-word-heal': blockedProseOnly(
    {
      code: 'effect-schema-missing',
      capabilityId: 'hit-point-restoration',
      note: 'Non-roll/full HP restoration unsupported; bundled condition removal stays residual',
    },
    [
      gap(
        'conditional-effect-model-missing',
        'Prone target may use Reaction to stand on heal stays prose',
      ),
    ],
  ),
  scrying: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'detection' }),
  prestidigitation: blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('multi-mode-choice', 'Sensory, fire, clean, mark, and creation modes stay prose'),
    gap('concurrent-effect-limit', 'Up to three non-instantaneous effects active at once'),
  ]),
  'prismatic-wall': blockedProseOnly(
    {
      code: 'effect-schema-missing',
      capabilityId: 'persistent-zone',
      note: 'Layered persistent barrier',
    },
    [
      gap('wall-or-path-geometry', 'Wall vs globe placement and dimensions stay prose'),
      gap('multi-mode-choice', 'Vertical wall vs globe shape stays prose'),
      gap('choice-model-missing', 'Designated safe passage creatures stay prose'),
      gap(
        'conditional-effect-model-missing',
        'Blind on approach, per-layer saves, and layer destruction stay prose',
      ),
      gap('catalog-data-incomplete', 'Prismatic Layers table placeholder in prose'),
    ],
  ),
  'purify-food-and-drink': blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('object-state-awareness', 'Nonmagical food and drink in sphere'),
  ]),
  'ray-of-enfeeblement': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'condition' },
    [
      gap(
        'conditional-effect-model-missing',
        'Save branches, repeating saves, and 1d8 penalty stay prose',
      ),
    ],
  ),
  reincarnate: blockedProseOnly(
    {
      code: 'resurrection-model-missing',
      note: 'Remediation order — transformation follows',
    },
    [
      gap('transformation-model-missing', 'Species and form change stay prose'),
      gap('choice-model-missing', 'Species outcome choice stays prose'),
    ],
  ),
  resistance: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'stat-modifier' }, [
    gap('choice-model-missing', 'Chosen damage type stays prose'),
    gap('conditional-effect-model-missing', 'Once per turn benefit limit stays prose'),
  ]),
  revivify: blockedProseOnly({ code: 'resurrection-model-missing' }),
  'searing-smite': blockedProseOnly({ code: 'weapon-attack-modification-model-missing' }, [
    gap(
      'conditional-effect-model-missing',
      'Initial weapon rider, ongoing fire damage, and Constitution save loop stay prose',
    ),
    gap('progression-schema-missing', 'Slot scaling on smite damage stays prose'),
  ]),
  'sorcerous-burst': blockedProseOnly({ code: 'choice-model-missing' }, [
    gap(
      'progression-schema-missing',
      'Exploding d8 rerolls capped by spellcasting modifier stay prose',
    ),
  ]),
  sanctuary: blockedProseOnly({ code: 'targeting-model-missing' }, [
    gap(
      'conditional-effect-model-missing',
      'Ward ends when warded creature attacks or deals damage',
    ),
  ]),
  shield: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'stat-modifier' }, [
    gap('reaction-trigger', 'Cast when hit by attack or targeted by Magic Missile'),
    gap('conditional-effect-model-missing', 'Magic Missile immunity rider stays prose'),
  ]),
  'shield-of-faith': blockedProseOnly({
    code: 'effect-schema-missing',
    capabilityId: 'stat-modifier',
  }),
  'silent-image': blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'illusion' }, [
    gap('moving-aura-origin', 'Image relocates with Magic action'),
  ]),
  simulacrum: blockedProseOnly(
    {
      code: 'summoning-model-missing',
      note: 'Duplicate/derived creature from an existing stat block — may diverge from ordinary summoning',
    },
    [
      gap(
        'conditional-effect-model-missing',
        'Repair during Long Rest and combat obedience stay prose',
      ),
      gap('object-state-awareness', 'Target must remain within 10 feet for entire casting'),
      gap('concurrent-effect-limit', 'Recasting destroys any prior simulacrum from this spell'),
    ],
  ),
  sleep: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'condition' }, [
    gap('chosen-within-area', 'Caster picks creatures in sphere; each makes an independent save'),
    gap(
      'conditional-effect-model-missing',
      'Multi-stage save, damage wake, and shake action stay prose',
    ),
    gap('duration-model-missing', 'Until the end of its next turn on Incapacitated stays prose'),
  ]),
  'spare-the-dying': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'condition' },
    [
      gap('object-state-awareness', 'Target must have 0 HP and not be dead'),
      gap('progression-schema-missing', 'Cantrip range scaling at levels 5/11/17 stays prose'),
    ],
  ),
  'speak-with-animals': blockedProseOnly({ code: 'effect-schema-missing' }),
  'summon-dragon': blockedProseOnly({ code: 'summoning-model-missing' }, [
    gap('catalog-data-incomplete', 'Draconic Spirit table placeholder in prose'),
    gap('progression-schema-missing', 'Slot level for stat block stays prose'),
  ]),
  symbol: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'persistent-zone' }, [
    gap('multi-mode-choice', 'Death, Discord, Fear, Pain, Sleep, and Stunning modes stay prose'),
    gap('choice-model-missing', 'Trigger and creature-type filter configuration stay prose'),
    gap(
      'conditional-effect-model-missing',
      'Triggered sphere effects and once-per-turn targeting stay prose',
    ),
  ]),
  telekinesis: blockedProseOnly({ code: 'effect-schema-missing', capabilityId: 'movement' }, [
    gap('multi-mode-choice', 'Creature vs object branch stays prose'),
    gap('conditional-effect-model-missing', 'Saves, Restrained, suspended fall stay prose'),
    gap('object-state-awareness', 'Worn or carried object stays prose'),
    gap('duration-model-missing', 'Until the end of your next turn on Restrained stays prose'),
  ]),
  thaumaturgy: blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('multi-mode-choice', 'Altered eyes, voice, fire, hand, sound, and tremor modes stay prose'),
    gap('concurrent-effect-limit', 'Up to three one-minute effects active at once'),
    gap('conditional-effect-model-missing', 'Booming Voice Intimidation advantage stays prose'),
  ]),
  'true-polymorph': blockedProseOnly({ code: 'transformation-model-missing' }, [
    gap('multi-mode-choice', 'Creature→creature, object→creature, and creature→object stay prose'),
    gap('choice-model-missing', 'New form choice and CR limits stay prose'),
    gap(
      'conditional-effect-model-missing',
      'Unwilling save, gear melding, and concentration→permanent stay prose',
    ),
    gap('summoning-model-missing', 'Object→creature branch creates friendly creature'),
    gap('object-state-awareness', 'Object must be nonmagical and not worn or carried'),
  ]),
  'vicious-mockery': blockedProseOnly(
    { code: 'effect-schema-missing', capabilityId: 'stat-modifier' },
    [
      gap(
        'progression-schema-missing',
        'Cantrip scaling stays prose until structured progression is authored',
      ),
    ],
  ),
  'true-strike': blockedProseOnly({ code: 'effect-schema-missing' }, [
    gap('choice-model-missing', 'Radiant vs weapon damage type choice stays prose'),
    gap('object-state-awareness', 'Proficient weapon material component stays prose'),
    gap(
      'progression-schema-missing',
      'Cantrip extra radiant scaling at levels 5/11/17 stays prose',
    ),
    gap(
      'weapon-attack-modification-model-missing',
      'Spellcasting ability drives weapon attack and damage rolls',
    ),
  ]),
  wish: blockedProseOnly(
    {
      code: 'manual-review-required',
      note: 'Open-ended and GM-adjudicated effects block structured partial',
    },
    [
      gap(
        'multi-mode-choice',
        'Duplicate spell, object creation, and alternate effects stay prose',
      ),
      gap('choice-model-missing', 'Effect selection at cast stays prose'),
      gap(
        'conditional-effect-model-missing',
        'Stress penalties, Strength reduction, and 33% never-cast-again stay prose',
      ),
      gap('progression-schema-missing', 'Necrotic damage per spell level after stress stays prose'),
    ],
  ),
} as const satisfies Record<string, ContentModeling>

export const SRD_521_SPELL_MODELING_MANIFEST = {
  ...SRD_521_SPELL_MODELING_RESOLUTION_ENTRIES,
  ...SRD_521_SPELL_MODELING_PROSE_ONLY_ENTRIES,
} as const satisfies Record<string, ContentModeling>

export type Srd521SpellModelingManifestSlug = keyof typeof SRD_521_SPELL_MODELING_MANIFEST

export const SRD_521_SPELL_MODELING_MANIFEST_SLUGS = Object.keys(
  SRD_521_SPELL_MODELING_MANIFEST,
) as Srd521SpellModelingManifestSlug[]

/** Slugs promoted to `meaningful-partial` for resolution editor eligibility. */
export const SRD_521_SPELL_MODELING_EDITOR_ELIGIBLE_SLUGS = SRD_521_SPELL_SEED_RESOLUTION_SLUGS
