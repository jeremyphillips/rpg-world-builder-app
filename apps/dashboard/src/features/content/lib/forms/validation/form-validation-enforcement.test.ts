import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { FORM_VALIDATION_ADOPTION_ALLOWLIST } from './form-validation-adoption-allowlist'
import {
  FORM_VALIDATION_ENFORCEMENT_ROOTS,
  FORM_VALIDATION_LEGACY_RULES,
  FORM_VALIDATION_RULE_ALLOWED_BY_FILE,
  findFormValidationRuleViolations,
  formValidationPipelineAdapterPaths,
  scanFormValidationEnforcement,
} from './form-validation-enforcement.lib'

const repoRoot = join(process.cwd(), '../..')

/** Minimal source snippets that must trip each legacy rule regex (§6 representative bypass). */
const FORM_VALIDATION_BYPASS_FIXTURES: Record<string, string> = {
  useSubmitHandler: 'export function x() { return useSubmitHandler() }',
  applyValidationIssuesToForm: 'applyValidationIssuesToForm(issues, form)',
  paintValidationIssuesOnForm: 'paintValidationIssuesOnForm(issues, form)',
  applyContentPublishValidation: 'applyContentPublishValidation(result)',
  prepareFormIssues: 'const routed = prepareFormIssues(errors, fields)',
  useFormValidationPresentation: 'const p = useFormValidationPresentation()',
  useAdoptedFormSubmit: 'const x = useAdoptedFormSubmit(fn, msg)',
}

describe('form validation enforcement', () => {
  it('scans adopted dashboard and public auth scopes without legacy bypasses', () => {
    const { violations } = scanFormValidationEnforcement(repoRoot)
    expect(violations, violations.map((v) => `${v.file}: ${v.ruleId}`).join('\n')).toEqual([])
  })

  it('covers content, campaign, quick npc, and public auth enforcement roots', () => {
    expect(FORM_VALIDATION_ENFORCEMENT_ROOTS).toEqual([
      'apps/dashboard/src/features/content',
      'apps/dashboard/src/features/campaign',
      'apps/dashboard/src/features/character/npc',
      'apps/public/src/features/auth',
    ])
  })

  it('detects representative legacy bypass patterns for every enforcement rule', () => {
    expect(Object.keys(FORM_VALIDATION_BYPASS_FIXTURES).sort()).toEqual(
      FORM_VALIDATION_LEGACY_RULES.map((rule) => rule.id).sort(),
    )
    for (const rule of FORM_VALIDATION_LEGACY_RULES) {
      const fixture = FORM_VALIDATION_BYPASS_FIXTURES[rule.id]
      expect(fixture, rule.id).toBeDefined()
      expect(rule.pattern.test(fixture!), rule.id).toBe(true)
    }
  })

  it('documents deferred quick-npc on the adoption allowlist until phase 8', () => {
    expect(FORM_VALIDATION_ADOPTION_ALLOWLIST.map((e) => e.family)).toEqual(['quick-npc'])
    for (const path of FORM_VALIDATION_ENFORCEMENT_ROOTS) {
      expect(existsSync(join(repoRoot, path))).toBe(true)
    }
    const quickNpcPath = FORM_VALIDATION_ADOPTION_ALLOWLIST[0]!.paths[0]!
    const quickNpcSource = readFileSync(join(repoRoot, quickNpcPath), 'utf8')
    expect(quickNpcSource).toContain('useAdoptedFormSubmit')
    expect(
      scanFormValidationEnforcement(repoRoot).violations.some((v) => v.file === quickNpcPath),
    ).toBe(false)
  })

  it('flags adapter files when a banned rule appears besides useSubmitHandler', () => {
    const adapterPath = formValidationPipelineAdapterPaths()[0]!
    const violations = findFormValidationRuleViolations(
      adapterPath,
      'export function x() { prepareFormIssues(errors, fields); return useSubmitHandler() }',
    )
    expect(violations).toEqual([{ file: adapterPath, ruleId: 'prepareFormIssues' }])
  })

  it('allows useSubmitHandler alone on canonical pipeline adapters', () => {
    for (const adapterPath of formValidationPipelineAdapterPaths()) {
      const violations = findFormValidationRuleViolations(
        adapterPath,
        'const { onSubmit } = useSubmitHandler({ schema, fields, submit })',
      )
      expect(violations, adapterPath).toEqual([])
    }
  })

  it('does not scan homebrew legacy helper paths outside enforcement roots', () => {
    const homebrewPath = 'apps/dashboard/src/lib/form-validation-adoption.lib.ts'
    const source = readFileSync(join(repoRoot, homebrewPath), 'utf8')
    expect(source).toContain('useAdoptedFormSubmit')
    const { violations } = scanFormValidationEnforcement(repoRoot)
    expect(violations.some((v) => v.file === homebrewPath)).toBe(false)
  })

  it('scans the producer boundary without a legacy-rule allowance', () => {
    const boundaryPath =
      'apps/dashboard/src/features/content/lib/forms/shells/submit/form-submit-producer-boundary.client.tsx'
    expect(
      FORM_VALIDATION_ENFORCEMENT_ROOTS.some((root) => boundaryPath.startsWith(`${root}/`)),
    ).toBe(true)
    expect(FORM_VALIDATION_RULE_ALLOWED_BY_FILE[boundaryPath]).toBeUndefined()
    expect(
      findFormValidationRuleViolations(
        boundaryPath,
        'const routed = prepareFormIssues(errors, fields)',
      ),
    ).toEqual([{ file: boundaryPath, ruleId: 'prepareFormIssues' }])
  })
})
