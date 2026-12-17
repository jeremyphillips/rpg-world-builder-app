import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const formRoot = join(fileURLToPath(new URL('.', import.meta.url)), '..')

const binderRoots = [join(formRoot, 'containers'), join(formRoot, 'renderers')]

const guardSelfBasename = 'field-error-presentation-architecture.guard.test.ts'

/** Production binders must route chrome through presentation helpers, not raw RHF errors. */
const forbiddenFieldStateChromePatterns = [
  /\berror\s*=\s*\{[^}]*fieldState\.error/,
  /\binvalid\s*=\s*\{[^}]*fieldState\.error/,
  /\bBoolean\s*\(\s*fieldState\.error/,
  /\bBoolean\s*\(\s*[^)]*Error\?\.message/,
  /\bresolveFirstFieldErrorMessage\s*\([^)]*fieldState\.error/,
  /\bresolveNestedFieldErrorMessage\s*\([^)]*fieldState\.error/,
]

const allowedFieldStateMessageContexts = [
  /useFieldErrorPresentation\s*\(\s*fieldState\.error/,
  /resolvePresentedFieldValidation\s*\(\s*fieldState\.error/,
  /resolvePresentedFieldError\s*\(\s*fieldState\.error/,
  /startController\.fieldState\.error\?\.message/,
  /endController\.fieldState\.error\?\.message/,
  /valueFieldState\.error\?\.message/,
  /unitFieldState\.error\?\.message/,
]

function collectBinderSources(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      if (entry === '__tests__' || entry === '__stories__') continue
      collectBinderSources(full, acc)
      continue
    }
    if (
      (entry.endsWith('.ts') || entry.endsWith('.tsx')) &&
      !entry.endsWith('.test.ts') &&
      !entry.endsWith('.test.tsx') &&
      !entry.endsWith('.guard.test.ts')
    ) {
      acc.push(full)
    }
  }
  return acc
}

function fieldStateMessageOnlyAllowedForPresentation(source: string): string[] {
  const violations: string[] = []
  const lines = source.split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!
    if (!line.includes('fieldState.error')) continue
    const allowedOnLine = allowedFieldStateMessageContexts.some((pattern) => pattern.test(line))
    if (allowedOnLine) continue
    if (/buildJoinedPairControls/.test(line)) continue
    violations.push(`line ${index + 1}: ${line.trim()}`)
  }
  return violations
}

describe('field error presentation architecture guard', () => {
  it('forbids painting raw fieldState.error into field chrome props', () => {
    const sources = binderRoots.flatMap((dir) => collectBinderSources(dir))
    for (const sourcePath of sources) {
      if (sourcePath.endsWith(guardSelfBasename)) continue
      const source = readFileSync(sourcePath, 'utf8')
      for (const pattern of forbiddenFieldStateChromePatterns) {
        expect(
          pattern.test(source),
          `${sourcePath} matches forbidden chrome pattern ${pattern}`,
        ).toBe(false)
      }
    }
  })

  it('allows fieldState.error messages only as presentation helper inputs', () => {
    const sources = binderRoots.flatMap((dir) => collectBinderSources(dir))
    for (const sourcePath of sources) {
      if (sourcePath.endsWith(guardSelfBasename)) continue
      const source = readFileSync(sourcePath, 'utf8')
      if (!source.includes('fieldState.error')) continue
      const violations = fieldStateMessageOnlyAllowedForPresentation(source)
      expect(violations, sourcePath).toEqual([])
    }
  })
})
