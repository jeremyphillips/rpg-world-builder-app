import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const apiSrcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function readApiSource(relativePathFromSrc: string): string {
  return readFileSync(path.join(apiSrcRoot, relativePathFromSrc), 'utf8')
}

function collectReclaimCallersUnderApiSrc(): string[] {
  const offenders: string[] = []

  function walk(dir: string, relative: string): void {
    for (const entry of readdirSync(dir)) {
      const absolute = path.join(dir, entry)
      const rel = relative ? `${relative}/${entry}` : entry
      const stat = statSync(absolute)
      if (stat.isDirectory()) {
        if (entry === 'node_modules' || entry === 'test') continue
        walk(absolute, rel)
        continue
      }
      if (!entry.endsWith('.ts')) continue
      if (entry.endsWith('.test.ts')) continue
      const source = readFileSync(absolute, 'utf8')
      if (!/\breclaimExpiredAssets\s*\(/.test(source)) continue
      if (rel === 'features/media/lib/reclaim-expired-assets.ts') continue
      offenders.push(rel)
    }
  }

  walk(apiSrcRoot, '')
  return offenders
}

describe('media implicit state machine proofs (R8) — production caller audit', () => {
  it('does not reference reclaimExpiredAssets from API bootstrap (index.ts)', () => {
    const indexSource = readApiSource('index.ts')
    expect(indexSource).not.toMatch(/\breclaimExpiredAssets\b/)
  })

  it('has no production caller of reclaimExpiredAssets under apps/api/src', () => {
    expect(collectReclaimCallersUnderApiSrc()).toEqual([])
  })
})
