import type { APIRequestContext } from 'playwright'

import { fetchProxyCsrfToken } from '../form-validation-proxy.harness.lib'

export function formDirtyQaRunId(date = new Date()): string {
  return date.toISOString().replace(/[:.]/g, '-')
}

function slugFromQaName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function minimalMonsterBody(name: string) {
  const slug = slugFromQaName(name)
  const daggerId = 'srd-cc-5.2.1:dagger'
  return {
    slug,
    name,
    sizes: ['small'],
    creatureType: 'humanoid',
    alignment: 'n',
    abilityScores: { str: 8, dex: 12, con: 10, int: 8, wis: 8, cha: 8 },
    armorClass: {},
    hitPoints: { kind: 'hit-dice', count: 1 },
    movement: { walk: 30 },
    communication: {},
    challengeRating: '0',
    proficiencies: {
      savingThrows: [],
      skills: [],
      languages: [],
      weapons: [{ weaponId: daggerId }],
    },
    defenses: {
      vulnerabilities: [],
      resistances: [],
      immunities: [],
      conditionImmunities: [],
    },
    equipment: [
      {
        entryId: 'dagger',
        equipmentId: daggerId,
        quantity: 1,
        equipped: true,
      },
    ],
    traits: [],
    actions: [{ id: 'dagger', kind: 'weapon', equipmentEntryId: 'dagger' }],
    bonusActions: [],
    reactions: [],
  }
}

export async function createFormDirtyQaHomebrewFixtures(input: {
  request: APIRequestContext
  campaignId: string
  origin: string
  runId: string
}) {
  const csrfToken = await fetchProxyCsrfToken(input)
  const response = await input.request.post(
    `${input.origin}/api/campaigns/${input.campaignId}/content/monsters`,
    {
      headers: { 'x-csrf-token': csrfToken },
      data: minimalMonsterBody(`QA-FormDirty-monster-${input.runId}`),
    },
  )
  if (!response.ok()) {
    throw new Error(
      `Create monster failed (HTTP ${response.status()}): ${(await response.text()).slice(0, 400)}`,
    )
  }
  const data = (await response.json()) as { monsters?: { id: string } }
  const monsterId = data.monsters?.id
  if (!monsterId) throw new Error('Create monster response missing id')
  return { monsterId, campaignId: input.campaignId }
}

export async function cleanupFormDirtyQaHomebrewFixtures(input: {
  request: APIRequestContext
  origin: string
  fixtures: { campaignId: string; monsterId: string }
}): Promise<void> {
  const csrfToken = await fetchProxyCsrfToken(input)
  const { campaignId, monsterId } = input.fixtures
  const response = await input.request.delete(
    `${input.origin}/api/campaigns/${campaignId}/content/monsters/${encodeURIComponent(monsterId)}`,
    { headers: { 'x-csrf-token': csrfToken } },
  )
  if (!response.ok()) {
    throw new Error(`Could not remove test monster ${monsterId} (HTTP ${response.status()})`)
  }
}
