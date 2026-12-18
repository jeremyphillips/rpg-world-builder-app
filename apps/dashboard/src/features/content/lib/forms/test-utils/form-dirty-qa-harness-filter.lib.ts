/**
 * Env-driven scenario selection for Form dirty QA browser matrices.
 *
 * `FORM_DIRTY_QA_IDS` — comma-separated base ids (e.g. `M1,X8`).
 * `FORM_DIRTY_QA_GROUPS` — comma-separated groups: `monster-dirty`, `class-spell-dirty`, `coordination`.
 *
 * When `FORM_DIRTY_QA_IDS` is set, only matching scenario blocks run (within the executed test file).
 * When `FORM_DIRTY_QA_GROUPS` is set, only matrices in those groups run their scenarios (ids still apply if set).
 */

export type FormDirtyQaGroup = 'monster-dirty' | 'class-spell-dirty' | 'coordination'

const GROUP_ALIASES: Record<string, FormDirtyQaGroup> = {
  'monster-dirty': 'monster-dirty',
  monster: 'monster-dirty',
  'class-spell-dirty': 'class-spell-dirty',
  'class-spell': 'class-spell-dirty',
  coordination: 'coordination',
}

export function normalizeFormDirtyQaScenarioId(id: string): string {
  const trimmed = id.trim()
  const prefix = trimmed.match(/^(P0|M\d+[a-z]?|X\d+)/)
  if (prefix) return prefix[1]
  return trimmed.split('(')[0]?.trim() ?? trimmed
}

function parseCsvEnv(name: string): string[] | null {
  const raw = process.env[name]?.trim()
  if (!raw) return null
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function isFormDirtyQaIdFilterActive(): boolean {
  return parseCsvEnv('FORM_DIRTY_QA_IDS') != null
}

export function isFormDirtyQaGroupFilterActive(): boolean {
  return parseCsvEnv('FORM_DIRTY_QA_GROUPS') != null
}

export function resolveFormDirtyQaIdFilter(): Set<string> | null {
  const parts = parseCsvEnv('FORM_DIRTY_QA_IDS')
  if (!parts) return null
  return new Set(parts.map((p) => normalizeFormDirtyQaScenarioId(p)))
}

export function resolveFormDirtyQaGroupFilter(): Set<FormDirtyQaGroup> | null {
  const parts = parseCsvEnv('FORM_DIRTY_QA_GROUPS')
  if (!parts) return null
  const out = new Set<FormDirtyQaGroup>()
  for (const part of parts) {
    const group = GROUP_ALIASES[part.toLowerCase()]
    if (group) out.add(group)
  }
  return out.size > 0 ? out : null
}

export function formDirtyQaScenarioEnabled(scenarioId: string, group: FormDirtyQaGroup): boolean {
  const groups = resolveFormDirtyQaGroupFilter()
  if (groups && !groups.has(group)) return false
  const ids = resolveFormDirtyQaIdFilter()
  if (!ids) return true
  const base = normalizeFormDirtyQaScenarioId(scenarioId)
  return ids.has(base) || ids.has(scenarioId.trim())
}

/** Monster matrix scenarios that require a homebrew monster fixture. */
const MONSTER_HOMEBREW_SCENARIO_IDS = new Set(['P0', 'M3', 'M2', 'M4', 'M5', 'M6', 'M10'])

export function formDirtyQaMonsterNeedsHomebrewFixture(
  isScenarioEnabled: (id: string) => boolean,
): boolean {
  if (!isFormDirtyQaIdFilterActive() && !isFormDirtyQaGroupFilterActive()) {
    return true
  }
  for (const id of MONSTER_HOMEBREW_SCENARIO_IDS) {
    if (isScenarioEnabled(id)) return true
  }
  return false
}

export function formDirtyQaMonsterScenarioEnabled(
  scenarioId: string,
  criticalRerunOnly: boolean,
): boolean {
  if (isFormDirtyQaIdFilterActive() || isFormDirtyQaGroupFilterActive()) {
    return formDirtyQaScenarioEnabled(scenarioId, 'monster-dirty')
  }
  if (criticalRerunOnly) {
    const critical = new Set(['P0', 'M3', 'M1', 'M2', 'M4', 'M5', 'M9'])
    return critical.has(normalizeFormDirtyQaScenarioId(scenarioId))
  }
  return true
}

/** Class + spell matrix scenarios that require a pre-seeded homebrew class fixture. */
const CLASS_SPELL_HOMEBREW_CLASS_SCENARIO_IDS = new Set(['C4', 'C6'])

export function formDirtyQaClassSpellNeedsHomebrewFixture(
  isScenarioEnabled: (id: string) => boolean,
): boolean {
  if (!isFormDirtyQaIdFilterActive() && !isFormDirtyQaGroupFilterActive()) {
    return true
  }
  for (const id of CLASS_SPELL_HOMEBREW_CLASS_SCENARIO_IDS) {
    if (isScenarioEnabled(id)) return true
  }
  return false
}

export function formDirtyQaClassSpellScenarioEnabled(
  scenarioId: string,
  criticalRerunOnly: boolean,
): boolean {
  if (isFormDirtyQaIdFilterActive() || isFormDirtyQaGroupFilterActive()) {
    return formDirtyQaScenarioEnabled(scenarioId, 'class-spell-dirty')
  }
  if (criticalRerunOnly) {
    const critical = new Set(['C0', 'S0', 'C1', 'S1', 'C5', 'X2'])
    return critical.has(normalizeFormDirtyQaScenarioId(scenarioId))
  }
  return true
}
