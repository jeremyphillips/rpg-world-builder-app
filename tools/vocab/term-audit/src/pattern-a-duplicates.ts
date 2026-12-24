import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const PACKAGE_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function resolveRepoRoot(): string {
  let current = PACKAGE_ROOT
  while (current !== dirname(current)) {
    if (statSync(join(current, 'pnpm-workspace.yaml'), { throwIfNoEntry: false })) {
      return current
    }
    current = dirname(current)
  }
  throw new Error('Could not resolve repo root')
}

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) {
      walk(path, files)
      continue
    }
    if (path.endsWith('.ts') && !path.endsWith('.test.ts')) files.push(path)
  }
  return files
}

function entryKeys(source: string): Map<string, string[]> {
  const maps = new Map<string, string[]>()
  const regex = /export const ([A-Z0-9_]+_ENTRIES)\s*=\s*\{([\s\S]*?)\n\}/g
  for (const match of source.matchAll(regex)) {
    const name = match[1]
    const body = match[2] ?? ''
    const keys = [...body.matchAll(/^\s*(?:'([^']+)'|"([^"]+)"|([A-Za-z0-9_-]+))\s*:/gm)].map(
      (keyMatch) => keyMatch[1] ?? keyMatch[2] ?? keyMatch[3] ?? '',
    )
    if (name && keys.length > 1) maps.set(name, keys.sort())
  }
  return maps
}

function tupleLiterals(source: string): string[][] {
  const tuples: string[][] = []
  const regex = /=\s*\[((?:\s*['"][^'"]+['"]\s*,?)+)\]\s*as const/g
  for (const match of source.matchAll(regex)) {
    const values = [...(match[1] ?? '').matchAll(/['"]([^'"]+)['"]/g)].map((item) => item[1] ?? '')
    if (values.length > 1) tuples.push(values.sort())
  }
  return tuples
}

export type PatternADuplicate = {
  file: string
  entries: string
  values: string[]
}

export function findPatternADuplicates(repoRoot = resolveRepoRoot()): PatternADuplicate[] {
  const files = walk(join(repoRoot, 'packages/contracts/src'))
  const entries: Array<{ file: string; name: string; keys: string[] }> = []
  const tuples: Array<{ file: string; values: string[] }> = []

  for (const file of files) {
    const source = readFileSync(file, 'utf8')
    for (const [name, keys] of entryKeys(source)) {
      entries.push({ file, name, keys })
    }
    for (const values of tupleLiterals(source)) {
      tuples.push({ file, values })
    }
  }

  const findings: PatternADuplicate[] = []
  for (const tuple of tuples) {
    for (const entry of entries) {
      if (tuple.values.join('|') === entry.keys.join('|') && tuple.file !== entry.file) {
        findings.push({
          file: relative(repoRoot, tuple.file),
          entries: entry.name,
          values: tuple.values,
        })
      }
    }
  }
  return findings
}

const invokedDirectly = process.argv[1]?.includes('pattern-a-duplicates')
if (invokedDirectly) {
  const findings = findPatternADuplicates()
  if (findings.length === 0) {
    console.log('No Pattern A duplicate tuples found.')
  } else {
    for (const finding of findings) {
      console.log(
        `${finding.file}: tuple matches ${finding.entries} (${finding.values.join(', ')})`,
      )
    }
  }
}
