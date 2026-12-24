import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const MUTATING_METHOD = /method:\s*['"](POST|PUT|PATCH|DELETE)['"]/
const CSRF_MARKERS = [
  'CSRF_HEADER',
  'x-csrf-token',
  'fetchCsrfToken',
  'postJson',
  'putJson',
  'patchJson',
  'deleteJson',
]
const ALLOWLIST = new Set([
  'apps/bench/src/lib/api/bench-send-json.ts',
  'packages/api-client/src/request.ts',
])

function isProductionSource(file) {
  return (
    /\.(ts|tsx)$/.test(file) &&
    !/\.(test|integration\.test|stories)\.(ts|tsx)$/.test(file) &&
    !file.includes('/__tests__/') &&
    !file.includes('/__stories__/')
  )
}

export function collectClientCsrfViolations(
  repoRoot,
  roots = ['apps/dashboard/src', 'apps/public/src', 'apps/bench/src'],
) {
  const violations = []

  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry)
      if (statSync(path).isDirectory()) {
        walk(path)
        continue
      }
      const rel = relative(repoRoot, path).replaceAll('\\', '/')
      if (!isProductionSource(rel) || ALLOWLIST.has(rel)) continue
      const text = readFileSync(path, 'utf8')
      if (!MUTATING_METHOD.test(text)) continue
      if (CSRF_MARKERS.some((marker) => text.includes(marker))) continue
      violations.push(rel)
    }
  }

  for (const root of roots) {
    walk(join(repoRoot, root))
  }

  return violations.sort()
}

export function findCsrfFixtureViolation(source) {
  return MUTATING_METHOD.test(source) && !CSRF_MARKERS.some((marker) => source.includes(marker))
}
