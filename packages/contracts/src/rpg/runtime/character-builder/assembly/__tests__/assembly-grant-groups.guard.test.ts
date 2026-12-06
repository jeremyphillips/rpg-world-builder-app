import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ASSEMBLY_ROOT = join(__dirname, '..')

function assemblySourceFiles(): string[] {
  const files: string[] = []
  for (const entry of readdirSync(ASSEMBLY_ROOT, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.ts') || entry.name.endsWith('.test.ts')) continue
    files.push(join(ASSEMBLY_ROOT, entry.name))
  }
  return files
}

describe('builder assembly grant traversal guard', () => {
  it('does not walk grantGroups directly in assembly reducers', () => {
    const offenders = assemblySourceFiles().filter((path) =>
      readFileSync(path, 'utf8').includes('grantGroups'),
    )
    expect(offenders).toEqual([])
  })
})
