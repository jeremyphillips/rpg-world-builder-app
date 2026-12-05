import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const packageRoot = join(fileURLToPath(new URL('.', import.meta.url)), '../../../../../../../')
const srcRoot = join(packageRoot, 'src')

const envelopeModuleSuffix = 'rpg/content/lib/resolution/envelope/schema.ts'
const allowedMentionSuffixes = [
  'rpg/content/lib/resolution/envelope-save/save-damage-linkage.ts',
  'rpg/content/lib/resolution/envelope-save/save-method-schemas.ts',
] as const

const forbiddenTokens = [
  'effectResolutionFieldShape',
  'validateEffectResolution',
  'refineSaveDamageLinkage',
  'refineRepeatSaveSecondFailureForPublish',
] as const

const forbiddenEnvelopeOps =
  /\.(shape|extend|safeExtend|pick|omit|partial)\(\s*(effectResolutionSchema|savingThrowResolutionSchema|savingThrowResolutionDraftSchema|spellResolutionSchema)/

function collectSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir)
  const files: string[] = []
  for (const entry of entries) {
    const fullPath = join(dir, entry)
    const stats = statSync(fullPath)
    if (stats.isDirectory()) {
      if (entry === '__tests__') continue
      files.push(...collectSourceFiles(fullPath))
      continue
    }
    if (!entry.endsWith('.ts') || entry.endsWith('.test.ts')) continue
    files.push(fullPath)
  }
  return files
}

describe('resolution envelope construction guard', () => {
  it('keeps envelope assembly and publish refines inside the envelope module', () => {
    const violations: string[] = []
    for (const file of collectSourceFiles(srcRoot)) {
      const rel = relative(srcRoot, file).replaceAll('\\', '/')
      if (
        rel === envelopeModuleSuffix ||
        allowedMentionSuffixes.includes(rel as (typeof allowedMentionSuffixes)[number])
      ) {
        continue
      }
      const content = readFileSync(file, 'utf8')
      for (const token of forbiddenTokens) {
        if (content.includes(token)) {
          violations.push(`${rel}: mentions ${token}`)
        }
      }
      if (forbiddenEnvelopeOps.test(content)) {
        violations.push(`${rel}: reconstructs envelope schemas`)
      }
    }
    expect(violations).toEqual([])
    expect(existsSync(join(srcRoot, envelopeModuleSuffix))).toBe(true)
  })
})
