import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const DEAD_STACK_SYMBOLS = [
  'formSectionStackClasses',
  'fieldGroupStackClasses',
  'fieldGroupFlexStackClasses',
  'fieldGroupBottomMarginClasses',
  'fieldToggleDependentStackClasses',
  'resolveDependentInsetClasses',
  'fieldGroupInsetPaddingVariants',
] as const

const ANATOMY_LEFTOVER_PATTERNS = [
  /--field-present-anatomy-stack-gap/,
  /\bui-field-label-region\b/,
  /has-\[\*\]:pt-1\.5/,
  /\bpt-1\.5\b.*message/i,
] as const

const SCAN_ROOTS = [path.join(packageRoot, 'src'), path.join(packageRoot, 'docs')] as const

function collectSourceFiles(dir: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__snapshots__') continue
      files.push(...collectSourceFiles(full))
      continue
    }
    if (/\.(ts|tsx|css|md)$/.test(entry.name)) {
      files.push(full)
    }
  }
  return files
}

function relativeFromPackage(file: string): string {
  return path.relative(packageRoot, file).split(path.sep).join('/')
}

describe('form composition deletion evidence (FC-P5)', () => {
  it('removes dead stack rhythm utilities from @rpg/ui sources and docs', () => {
    const hits: string[] = []
    const files = SCAN_ROOTS.flatMap(collectSourceFiles)

    for (const file of files) {
      if (file.endsWith('form-composition-deletion-evidence.test.ts')) continue
      const text = readFileSync(file, 'utf8')
      for (const symbol of DEAD_STACK_SYMBOLS) {
        if (text.includes(symbol)) {
          hits.push(`${relativeFromPackage(file)}:${symbol}`)
        }
      }
    }

    expect(hits, 'dead stack utilities must be deleted or renamed').toEqual([])
  })

  it('does not retain phase-1 anatomy leftovers', () => {
    const hits: string[] = []
    const files = collectSourceFiles(path.join(packageRoot, 'src/components/field')).filter(
      (file) => file.includes('field') && /\.(ts|tsx|css)$/.test(file),
    )

    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      for (const pattern of ANATOMY_LEFTOVER_PATTERNS) {
        if (pattern.test(text)) {
          hits.push(`${relativeFromPackage(file)}:${pattern}`)
        }
      }
    }

    expect(hits, 'old anatomy spacing selectors must stay deleted').toEqual([])
  })
})
