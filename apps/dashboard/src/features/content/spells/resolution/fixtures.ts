import {
  ARCANE_HAND_RESOLUTION,
  BURNING_HANDS_RESOLUTION,
  CHILL_TOUCH_RESOLUTION,
  CURE_WOUNDS_RESOLUTION,
  ELDRITCH_BLAST_RESOLUTION,
  FALSE_LIFE_RESOLUTION,
  FIREBALL_RESOLUTION,
  ICE_KNIFE_RESOLUTION,
  INFlict_WOUNDS_RESOLUTION,
  MAGIC_MISSILE_RESOLUTION,
  MASS_HEALING_WORD_RESOLUTION,
  SPELL_RESOLUTION_FIXTURES,
  type SpellResolution,
} from '@rpg/contracts'

import type { ResolutionFormValues } from './lib/form/resolution-form-schema'
import { resolutionToForm } from './lib/form/resolution-form-values'

export {
  ARCANE_HAND_RESOLUTION,
  BURNING_HANDS_RESOLUTION,
  CHILL_TOUCH_RESOLUTION,
  CURE_WOUNDS_RESOLUTION,
  ELDRITCH_BLAST_RESOLUTION,
  FALSE_LIFE_RESOLUTION,
  FIREBALL_RESOLUTION,
  ICE_KNIFE_RESOLUTION,
  INFlict_WOUNDS_RESOLUTION,
  MAGIC_MISSILE_RESOLUTION,
  MASS_HEALING_WORD_RESOLUTION,
  SPELL_RESOLUTION_FIXTURES,
}

const RESOLUTION_FIXTURE_KEY_BY_FORM_ALIAS = {
  eldritchBlast: 'eldritch-blast',
  chillTouch: 'chill-touch',
  inflictWounds: 'inflict-wounds',
  cureWounds: 'cure-wounds',
  falseLife: 'false-life',
  fireball: 'fireball',
  burningHands: 'burning-hands',
  massHealingWord: 'mass-healing-word',
  iceKnife: 'ice-knife',
  arcaneHand: 'arcane-hand',
  magicMissile: 'magic-missile',
} as const satisfies Record<string, keyof typeof SPELL_RESOLUTION_FIXTURES>

export const RESOLUTION_FORM_FIXTURES = {
  eldritchBlast: resolutionFormFixture('eldritchBlast'),
  chillTouch: resolutionFormFixture('chillTouch'),
  inflictWounds: resolutionFormFixture('inflictWounds'),
  cureWounds: resolutionFormFixture('cureWounds'),
  falseLife: resolutionFormFixture('falseLife'),
  fireball: resolutionFormFixture('fireball'),
  burningHands: resolutionFormFixture('burningHands'),
  massHealingWord: resolutionFormFixture('massHealingWord'),
  iceKnife: resolutionFormFixture('iceKnife'),
  arcaneHand: resolutionFormFixture('arcaneHand'),
  magicMissile: resolutionFormFixture('magicMissile'),
} as const satisfies Record<string, ResolutionFormValues>

export function spellResolutionFixture(
  slug: keyof typeof SPELL_RESOLUTION_FIXTURES,
): SpellResolution {
  return SPELL_RESOLUTION_FIXTURES[slug]
}

export function resolutionFormFixture(
  slug: keyof typeof RESOLUTION_FIXTURE_KEY_BY_FORM_ALIAS,
): ResolutionFormValues {
  const fixtureKey = RESOLUTION_FIXTURE_KEY_BY_FORM_ALIAS[slug]
  const form = resolutionToForm(SPELL_RESOLUTION_FIXTURES[fixtureKey])
  if (!form) {
    throw new Error(`Failed to map resolution fixture to form values: ${slug}`)
  }
  return form
}
