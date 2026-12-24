import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const HEX = /#[0-9a-fA-F]{3,8}\b/
const ARBITRARY_COLOR_OR_FONT =
  /\b(?:text|bg|border|fill|stroke)-\[#|\b(?:text|font)-\[[0-9]|\bfont-size:\s*[0-9]/
const ALLOW_PATH =
  /(?:^|\/)(?:styles\/tokens\/|fixtures\.|test-fixtures\.|epic-badge\.lib\.|epic-form-def\.|__tests__\/|__stories__\/)|\.(?:test|stories)\./

function isScannedFile(file) {
  return /\.(ts|tsx|css)$/.test(file) && !ALLOW_PATH.test(file)
}

export function lineHasBannedTokenLiteral(line, file) {
  const trimmed = line.trim()
  if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return false
  if (file.endsWith('.css') && /rgb\(\s*0\s+0\s+0\s*\//.test(line) && !HEX.test(line)) {
    return false
  }
  return HEX.test(line) || ARBITRARY_COLOR_OR_FONT.test(line)
}

export function collectTokenLiteralViolations(
  repoRoot,
  roots = ['packages/ui/src', 'apps/dashboard/src', 'apps/public/src', 'apps/bench/src'],
) {
  const violations = []

  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry)
      if (statSync(path).isDirectory()) {
        if (entry === 'node_modules' || entry === 'dist') continue
        walk(path)
        continue
      }
      const rel = relative(repoRoot, path).replaceAll('\\', '/')
      if (!isScannedFile(rel)) continue
      const lines = readFileSync(path, 'utf8').split('\n')
      lines.forEach((line, index) => {
        if (lineHasBannedTokenLiteral(line, rel)) {
          violations.push(`${rel}:${index + 1}`)
        }
      })
    }
  }

  for (const root of roots) {
    walk(join(repoRoot, root))
  }

  return violations
}
