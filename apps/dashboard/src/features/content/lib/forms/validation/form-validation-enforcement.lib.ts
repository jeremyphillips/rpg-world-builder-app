import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

import { FORM_VALIDATION_ADOPTION_ALLOWLIST } from './form-validation-adoption-allowlist'

export type FormValidationLegacyRule = {
  id: string
  pattern: RegExp
}

export const FORM_VALIDATION_LEGACY_RULES: readonly FormValidationLegacyRule[] = [
  { id: 'useSubmitHandler', pattern: /\buseSubmitHandler\b/ },
  { id: 'applyValidationIssuesToForm', pattern: /\bapplyValidationIssuesToForm\b/ },
  { id: 'paintValidationIssuesOnForm', pattern: /\bpaintValidationIssuesOnForm\b/ },
  { id: 'applyContentPublishValidation', pattern: /\bapplyContentPublishValidation\b/ },
  { id: 'prepareFormIssues', pattern: /\bprepareFormIssues\b/ },
  { id: 'useFormValidationPresentation', pattern: /\buseFormValidationPresentation\b/ },
  { id: 'useAdoptedFormSubmit', pattern: /\buseAdoptedFormSubmit\b/ },
] as const

/** Production scopes where adopted families must not add new validation bypasses. */
export const FORM_VALIDATION_ENFORCEMENT_ROOTS = [
  'apps/dashboard/src/features/content',
  'apps/dashboard/src/features/campaign',
  'apps/dashboard/src/features/character/npc',
  'apps/public/src/features/auth',
] as const

/**
 * Canonical submit pipeline adapters (explicit scan in addition to directory roots).
 * Only `useSubmitHandler` may appear among legacy rule ids on these files.
 */
export const FORM_VALIDATION_PIPELINE_ADAPTER_FILES = [
  'apps/dashboard/src/features/content/lib/forms/shells/submit/content-form-submit.ts',
  'apps/dashboard/src/lib/runner-form-submit.lib.ts',
  'apps/public/src/features/auth/lib/use-auth-form-submit.client.ts',
] as const

const LEGACY_RULE_IDS = FORM_VALIDATION_LEGACY_RULES.map((rule) => rule.id)

/**
 * Production files that may reference specific legacy rule ids; all other rules still fail.
 * Adapters: `useSubmitHandler` only. Intentional bridges: see form-validation-lifecycle.md.
 */
export const FORM_VALIDATION_RULE_ALLOWED_BY_FILE: Readonly<Record<string, readonly string[]>> = {
  'apps/dashboard/src/features/content/lib/forms/shells/submit/content-form-submit.ts': [
    'useSubmitHandler',
  ],
  'apps/dashboard/src/lib/runner-form-submit.lib.ts': ['useSubmitHandler'],
  'apps/public/src/features/auth/lib/use-auth-form-submit.client.ts': ['useSubmitHandler'],
  'apps/dashboard/src/features/content/lib/forms/validation/content-publish-validation.lib.ts': [
    'applyContentPublishValidation',
  ],
  'apps/dashboard/src/features/content/lib/forms/validation/form-validation-enforcement.lib.ts':
    LEGACY_RULE_IDS,
}

const TEST_FILE = /\.(test|stories)\.(t|j)sx?$/

function repoRootFromDashboard(): string {
  return join(process.cwd(), '../..')
}

function isAllowlisted(repoRelativePath: string): boolean {
  return FORM_VALIDATION_ADOPTION_ALLOWLIST.some((entry) =>
    entry.paths.some(
      (prefix) => repoRelativePath === prefix || repoRelativePath.startsWith(`${prefix}/`),
    ),
  )
}

function collectProductionSources(rootAbsolute: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(rootAbsolute, { withFileTypes: true })) {
    const full = join(rootAbsolute, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__snapshots__') continue
      collectProductionSources(full, acc)
      continue
    }
    if (!/\.(ts|tsx)$/.test(entry.name)) continue
    if (TEST_FILE.test(entry.name)) continue
    acc.push(full)
  }
  return acc
}

export type FormValidationEnforcementViolation = {
  file: string
  ruleId: string
}

function allowedRuleIds(repoRelativePath: string): ReadonlySet<string> {
  return new Set(FORM_VALIDATION_RULE_ALLOWED_BY_FILE[repoRelativePath] ?? [])
}

export function findFormValidationRuleViolations(
  repoRelativePath: string,
  source: string,
): FormValidationEnforcementViolation[] {
  const allowed = allowedRuleIds(repoRelativePath)
  const violations: FormValidationEnforcementViolation[] = []

  for (const rule of FORM_VALIDATION_LEGACY_RULES) {
    if (!rule.pattern.test(source)) continue
    if (allowed.has(rule.id)) continue
    violations.push({ file: repoRelativePath, ruleId: rule.id })
  }

  return violations
}

function scanProductionFile(
  repoRoot: string,
  repoRelativePath: string,
  violations: FormValidationEnforcementViolation[],
): void {
  const absolute = join(repoRoot, repoRelativePath)
  if (!existsSync(absolute) || !statSync(absolute).isFile()) return

  const source = readFileSync(absolute, 'utf8')
  violations.push(...findFormValidationRuleViolations(repoRelativePath, source))
}

export function scanFormValidationEnforcement(repoRoot = repoRootFromDashboard()): {
  violations: FormValidationEnforcementViolation[]
} {
  const violations: FormValidationEnforcementViolation[] = []
  const scanned = new Set<string>()

  const ingestFile = (repoRelativePath: string) => {
    if (scanned.has(repoRelativePath)) return
    scanned.add(repoRelativePath)
    if (isAllowlisted(repoRelativePath)) return
    scanProductionFile(repoRoot, repoRelativePath, violations)
  }

  for (const root of FORM_VALIDATION_ENFORCEMENT_ROOTS) {
    const absoluteRoot = join(repoRoot, root)
    if (!statSync(absoluteRoot).isDirectory()) continue

    for (const file of collectProductionSources(absoluteRoot)) {
      const repoRelative = relative(repoRoot, file).split('\\').join('/')
      ingestFile(repoRelative)
    }
  }

  for (const adapterPath of FORM_VALIDATION_PIPELINE_ADAPTER_FILES) {
    ingestFile(adapterPath)
  }

  return { violations }
}
