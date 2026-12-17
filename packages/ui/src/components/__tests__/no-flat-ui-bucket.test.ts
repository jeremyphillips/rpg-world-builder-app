import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const forbiddenPathSegment = ['components', 'ui'].join('/')
const relativeUiBucketPattern = /['"]\.\.?\/(?:\.\.\/)*ui\//

const packageRoot = join(fileURLToPath(new URL('.', import.meta.url)), '../../..')
const flatUiBucketPath = join(packageRoot, 'src', ...['components', 'ui'])
const componentsSrcRoot = join(packageRoot, 'src', 'components')
const selfTestBasename = 'no-flat-ui-bucket.test.ts'

const SCAN_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.css'])
const SCAN_SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  'storybook-static',
  '.turbo',
  'coverage',
])

function collectScannableFiles(dir: string, acc: string[] = []): string[] {
  if (!existsSync(dir)) return acc

  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry)
    const stat = statSync(fullPath)
    if (stat.isDirectory()) {
      if (SCAN_SKIP_DIRS.has(entry)) continue
      collectScannableFiles(fullPath, acc)
      continue
    }
    const ext = entry.slice(entry.lastIndexOf('.'))
    if (!SCAN_EXTENSIONS.has(ext)) continue
    acc.push(fullPath)
  }
  return acc
}

function listWorkspaceSrcRoots(repoRoot: string): string[] {
  const roots: string[] = []

  const appsDir = join(repoRoot, 'apps')
  if (existsSync(appsDir)) {
    for (const app of readdirSync(appsDir)) {
      const src = join(appsDir, app, 'src')
      if (existsSync(src)) roots.push(src)
    }
  }

  const packagesDir = join(repoRoot, 'packages')
  if (existsSync(packagesDir)) {
    for (const pkg of readdirSync(packagesDir)) {
      const src = join(packagesDir, pkg, 'src')
      if (existsSync(src)) roots.push(src)
    }
  }

  return roots
}

function findForbiddenPathReferences(): string[] {
  const hits: string[] = []
  const repoRoot = join(packageRoot, '../..')

  for (const root of listWorkspaceSrcRoots(repoRoot)) {
    for (const file of collectScannableFiles(root)) {
      const source = readFileSync(file, 'utf8')
      if (!source.includes(forbiddenPathSegment)) continue
      hits.push(relative(repoRoot, file))
    }
  }

  return [...new Set(hits)].sort()
}

function findRelativeUiBucketReferences(): string[] {
  const hits: string[] = []

  for (const file of collectScannableFiles(componentsSrcRoot)) {
    if (file.endsWith(selfTestBasename)) continue
    const source = readFileSync(file, 'utf8')
    if (!relativeUiBucketPattern.test(source)) continue
    hits.push(relative(packageRoot, file))
  }

  return [...new Set(hits)].sort()
}

describe('no flat ui component bucket', () => {
  it('does not keep a legacy flat bucket directory under src/components', () => {
    expect(existsSync(flatUiBucketPath)).toBe(false)
  })

  it('does not reference the forbidden components path segment in source', () => {
    expect(findForbiddenPathReferences()).toEqual([])
  })

  it('does not use legacy relative ui/ imports under components', () => {
    expect(findRelativeUiBucketReferences()).toEqual([])
  })
})
