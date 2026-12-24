import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const UI_SRC = join(dirname(fileURLToPath(import.meta.url)), '..')

const EXPORT_FROM = /export\s+(?:\*|\{[^}]*\}|type\s+\{[^}]*\})\s+from\s+['"](\.[^'"]+)['"]/g
const NAMED_EXPORTS = /export\s+\{([^}]+)\}/g
const PASCAL = /^[A-Z][A-Za-z0-9]+$/

export type PublicComponent = {
  exportName: string
  sourceFile: string
}

function resolveModule(fromFile: string, specifier: string): string | null {
  const base = resolve(dirname(fromFile), specifier)
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.client.ts`,
    `${base}.client.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ]
  return (
    candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? null
  )
}

function collectBarrelFiles(entry: string, seen = new Set<string>()): string[] {
  if (seen.has(entry)) return []
  seen.add(entry)
  const files = [entry]
  const text = readFileSync(entry, 'utf8')
  for (const match of text.matchAll(EXPORT_FROM)) {
    const resolved = resolveModule(entry, match[1] ?? '')
    if (!resolved) continue
    if (resolved.endsWith('index.ts') || resolved.endsWith('index.tsx')) {
      files.push(...collectBarrelFiles(resolved, seen))
    } else {
      files.push(resolved)
    }
  }
  return files
}

function pascalValueExports(file: string): string[] {
  const text = readFileSync(file, 'utf8')
  const names = new Set<string>()
  for (const match of text.matchAll(NAMED_EXPORTS)) {
    for (const part of (match[1] ?? '').split(',')) {
      const cleaned = part.replace(/^\s*type\s+/, '').trim()
      if (!cleaned || cleaned.startsWith('type ')) continue
      const exportName =
        cleaned
          .split(/\s+as\s+/)
          .pop()
          ?.trim() ?? ''
      if (
        PASCAL.test(exportName) &&
        !exportName.endsWith('Props') &&
        !exportName.endsWith('Variants')
      ) {
        names.add(exportName)
      }
    }
  }
  return [...names]
}

function isComponentSource(file: string): boolean {
  return (
    /\.(tsx)$/.test(file) &&
    !file.endsWith('.stories.tsx') &&
    !file.endsWith('.test.tsx') &&
    file.includes(`${join('src', 'components')}`)
  )
}

export function listPublicUiComponents(): PublicComponent[] {
  const files = collectBarrelFiles(join(UI_SRC, 'index.ts'))
  const components: PublicComponent[] = []
  for (const file of files) {
    if (!isComponentSource(file)) continue
    for (const exportName of pascalValueExports(file)) {
      components.push({ exportName, sourceFile: file })
    }
  }
  return components.sort((a, b) => a.exportName.localeCompare(b.exportName))
}

export function storyFiles(): string[] {
  const stories: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry)
      if (statSync(path).isDirectory()) {
        walk(path)
        continue
      }
      if (path.endsWith('.stories.tsx')) stories.push(path)
    }
  }
  walk(UI_SRC)
  return stories
}

export function componentHasStory(component: PublicComponent, stories = storyFiles()): boolean {
  const stem = component.sourceFile
    .replace(/\.client\.tsx$/, '')
    .replace(/\.tsx$/, '')
    .split('/')
    .pop()
  const familyDir = dirname(component.sourceFile)
  return stories.some((story) => {
    if (dirname(story) === familyDir || dirname(story) === join(familyDir, '__stories__')) {
      const text = readFileSync(story, 'utf8')
      if (text.includes(component.exportName) || (stem && story.includes(stem))) return true
    }
    const text = readFileSync(story, 'utf8')
    return (
      text.includes(`/${stem}'`) ||
      text.includes(`/${stem}.`) ||
      text.includes(component.exportName)
    )
  })
}

export function relativeUiPath(file: string): string {
  return relative(UI_SRC, file).replaceAll('\\', '/')
}
