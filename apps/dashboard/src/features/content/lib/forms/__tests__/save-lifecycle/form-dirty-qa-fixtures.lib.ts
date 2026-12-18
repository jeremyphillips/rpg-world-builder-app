/**
 * Deterministic homebrew fixtures for Form dirty validation QA (API create + cleanup).
 */
import type { APIRequestContext } from 'playwright'

import { ELDRITCH_BLAST_RESOLUTION } from '@rpg/contracts'

import {
  fetchProxyCsrfToken,
  FORM_VALIDATION_PROXY_ORIGIN,
} from '../form-validation-proxy.harness.lib'

export type FormDirtyQaFamily = 'monster' | 'class' | 'spell'

export type FormDirtyQaCreatedFixtures = {
  runId: string
  campaignId: string
  monsterId?: string
  classId?: string
  spellId?: string
  orphanIds: Partial<Record<FormDirtyQaFamily, string>>
}

export function formDirtyQaRunId(date = new Date()): string {
  return date.toISOString().replace(/[:.]/g, '-')
}

export function formDirtyQaDisplayName(family: FormDirtyQaFamily, runId: string): string {
  return `QA-FormDirty-${family}-${runId}`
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

function minimalClassBody(name: string) {
  return {
    slug: slugFromQaName(name),
    name,
    primaryAbilities: ['str'],
    hitDie: 12,
    proficiencies: {
      savingThrows: ['str', 'con'],
      armor: { categories: [], items: [] },
      weapons: { categories: ['simple'], items: [] },
      skills: { categories: [], items: [] },
    },
    features: [{ name: 'QA Feature', level: 1 }],
  }
}

function minimalSpellBody(name: string) {
  return {
    slug: slugFromQaName(name),
    name,
    school: 'evocation',
    level: 0,
    classIds: ['wizard'],
    castingTime: { normal: { value: 1, unit: 'action' }, canBeCastAsRitual: false },
    range: { kind: 'distance', value: { value: 60, unit: 'ft' } },
    duration: { kind: 'instantaneous' },
    components: { verbal: true, somatic: true },
    resolution: ELDRITCH_BLAST_RESOLUTION,
  }
}

async function postContentCreate(input: {
  request: APIRequestContext
  origin: string
  campaignId: string
  contentType: 'monsters' | 'classes' | 'spells'
  body: Record<string, unknown>
}): Promise<string> {
  const csrfToken = await fetchProxyCsrfToken({ request: input.request, origin: input.origin })
  const response = await input.request.post(
    `${input.origin}/api/campaigns/${input.campaignId}/content/${input.contentType}`,
    {
      headers: {
        'content-type': 'application/json',
        'x-csrf-token': csrfToken,
      },
      data: input.body,
    },
  )
  if (!response.ok()) {
    const text = await response.text()
    throw new Error(
      `Create ${input.contentType} failed (${response.status()}): ${text.slice(0, 400)}`,
    )
  }
  const json = (await response.json()) as Record<string, { id: string }>
  const entity = json[input.contentType]
  if (!entity?.id) {
    throw new Error(`Create ${input.contentType} response missing id`)
  }
  return entity.id
}

export async function createFormDirtyQaHomebrewFixtures(input: {
  request: APIRequestContext
  campaignId: string
  origin?: string
  runId?: string
  families?: FormDirtyQaFamily[]
}): Promise<FormDirtyQaCreatedFixtures> {
  const origin = input.origin ?? FORM_VALIDATION_PROXY_ORIGIN
  const runId = input.runId ?? formDirtyQaRunId()
  const families = input.families ?? ['monster', 'class', 'spell']
  const result: FormDirtyQaCreatedFixtures = {
    runId,
    campaignId: input.campaignId,
    orphanIds: {},
  }

  if (families.includes('monster')) {
    const name = formDirtyQaDisplayName('monster', runId)
    result.monsterId = await postContentCreate({
      request: input.request,
      origin,
      campaignId: input.campaignId,
      contentType: 'monsters',
      body: minimalMonsterBody(name),
    })
  }

  if (families.includes('class')) {
    const name = formDirtyQaDisplayName('class', runId)
    result.classId = await postContentCreate({
      request: input.request,
      origin,
      campaignId: input.campaignId,
      contentType: 'classes',
      body: minimalClassBody(name),
    })
  }

  if (families.includes('spell')) {
    const name = formDirtyQaDisplayName('spell', runId)
    result.spellId = await postContentCreate({
      request: input.request,
      origin,
      campaignId: input.campaignId,
      contentType: 'spells',
      body: minimalSpellBody(name),
    })
  }

  return result
}

export async function deleteFormDirtyQaHomebrewEntity(input: {
  request: APIRequestContext
  origin: string
  campaignId: string
  contentType: 'monsters' | 'classes' | 'spells'
  entityId: string
}): Promise<'deleted' | 'blocked' | 'unavailable'> {
  const csrfToken = await fetchProxyCsrfToken({ request: input.request, origin: input.origin })
  const response = await input.request.delete(
    `${input.origin}/api/campaigns/${input.campaignId}/content/${input.contentType}/${encodeURIComponent(input.entityId)}`,
    {
      headers: { 'x-csrf-token': csrfToken },
    },
  )
  if (response.ok()) return 'deleted'
  if (response.status() === 409) return 'blocked'
  if (response.status() === 404 || response.status() === 405) return 'unavailable'
  return 'unavailable'
}

export async function cleanupFormDirtyQaHomebrewFixtures(input: {
  request: APIRequestContext
  origin?: string
  fixtures: FormDirtyQaCreatedFixtures
}): Promise<FormDirtyQaCreatedFixtures['orphanIds']> {
  const origin = input.origin ?? FORM_VALIDATION_PROXY_ORIGIN
  const orphans: FormDirtyQaCreatedFixtures['orphanIds'] = {}

  const entries: Array<{
    family: FormDirtyQaFamily
    id?: string
    contentType: 'monsters' | 'classes' | 'spells'
  }> = [
    { family: 'monster', id: input.fixtures.monsterId, contentType: 'monsters' },
    { family: 'class', id: input.fixtures.classId, contentType: 'classes' },
    { family: 'spell', id: input.fixtures.spellId, contentType: 'spells' },
  ]

  for (const entry of entries) {
    if (!entry.id) continue
    const outcome = await deleteFormDirtyQaHomebrewEntity({
      request: input.request,
      origin,
      campaignId: input.fixtures.campaignId,
      contentType: entry.contentType,
      entityId: entry.id,
    })
    if (outcome !== 'deleted') {
      orphans[entry.family] = entry.id
    }
  }

  return orphans
}
