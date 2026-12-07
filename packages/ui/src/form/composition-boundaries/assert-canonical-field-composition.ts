export type CompositionSource = {
  path: string
  text: string
}

export type CompositionViolation = {
  rule: string
  detail: string
}

const EXCEPTION_ALLOWLIST = [
  'optional-disclosure-group.client.tsx',
  'ability-proficiency-disclosure-field.tsx',
  'roll-value-field-renderer.client.tsx',
  'roll-value-field.client.tsx',
  'monster-telepathy-form-value-sync.ts',
  'senses.slot.tsx',
]

/** Public barrel that re-exports the component for the allowlisted dashboard importer. */
const BARREL = 'packages/ui/src/index.ts'

const REGISTRY_RENDER_FILES = [
  'text-field-registry-renderer.client.tsx',
  'textarea-field-registry-renderer.client.tsx',
  'richtext-field-registry-renderer.client.tsx',
  'number-stepper-field-registry-renderer.client.tsx',
  'combobox-field-registry-renderer.client.tsx',
  'select-field-renderer-views.client.tsx',
  'text-suggestions-field.client.tsx',
]

function baseName(path: string): string {
  const slash = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
  return path.slice(slash + 1)
}

function isAllowlistedException(path: string): boolean {
  const name = baseName(path)
  return EXCEPTION_ALLOWLIST.includes(name)
}

function isTestOrStory(path: string): boolean {
  return (
    path.includes('.test.') ||
    path.includes('.stories.') ||
    path.includes('rejected-architecture.fixtures.ts')
  )
}

/** A `use*` function returns at body depth before it calls `useCallback`. */
export function useFunctionReturnsBeforeUseCallback(text: string): boolean {
  const start = /function\s+use[A-Z]\w*\s*\(/g
  let match: RegExpExecArray | null
  while ((match = start.exec(text)) !== null) {
    const brace = text.indexOf('{', match.index + match[0].length)
    if (brace < 0) continue
    if (scanBodyReturnsBeforeCallback(text, brace)) return true
  }
  return false
}

function scanBodyReturnsBeforeCallback(text: string, openBrace: number): boolean {
  let depth = 0
  let sawCallback = false
  let earlyIfReturn = false
  let quote: '"' | "'" | '`' | null = null
  for (let index = openBrace; index < text.length; index += 1) {
    const char = text[index]
    if (quote) {
      if (char === '\\') {
        index += 1
        continue
      }
      if (char === quote) quote = null
      continue
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char
      continue
    }
    if (char === '{') depth += 1
    else if (char === '}') {
      depth -= 1
      if (depth === 0) return false
    }
    if (depth !== 1) continue
    if (text.startsWith('useCallback', index) && boundaryBefore(text, index)) {
      if (earlyIfReturn && !sawCallback) return true
      sawCallback = true
    }
    if (
      !sawCallback &&
      text.startsWith('if', index) &&
      boundaryBefore(text, index) &&
      /^if\s*\([\s\S]*?\)\s*return\b/.test(text.slice(index, index + 160))
    ) {
      earlyIfReturn = true
    }
  }
  return false
}

function boundaryBefore(text: string, index: number): boolean {
  const previous = text[index - 1]
  return previous === undefined || /[^A-Za-z0-9_$]/.test(previous)
}

function push(violations: CompositionViolation[], rule: string, detail: string) {
  violations.push({ rule, detail })
}

/**
 * Architectural rules for one source. Fixture strings and production files
 * share this function. Filename absence is not a rule.
 */
export function assertCanonicalFieldComposition(source: CompositionSource): CompositionViolation[] {
  const { path, text } = source
  const name = baseName(path)
  const violations: CompositionViolation[] = []
  const allowlisted = isAllowlistedException(path)

  if (/if\s*\(\s*leafPresence\s*\)/.test(text) && !allowlisted) {
    push(violations, 'leafPresence-return', `${path} returns through leafPresence`)
  }
  if (/if\s*\(\s*leafOptionalDisclosure\s*\)/.test(text)) {
    push(violations, 'leafOptionalDisclosure-branch', `${path} chooses another component`)
  }
  if (/type\s*===?\s*['"]\w+['"]\s*&&\s*[\w.]*optionalDisclosure/.test(text)) {
    push(violations, 'type-and-disclosure-menu', `${path} switches on type and disclosure`)
  }
  const clearPair = new RegExp(
    `${'unreg' + 'ister'}[\\s\\S]{0,240}${'set' + 'Timeout'}|${'set' + 'Timeout'}[\\s\\S]{0,240}${'unreg' + 'ister'}`,
  )
  if (clearPair.test(text)) {
    push(violations, 'deferred-clear', `${path} clears through a deferred registration drop`)
  }
  const scansHookOrder =
    path.includes('/fixtures/') ||
    path.startsWith('fixtures/') ||
    path.includes('/form/renderers/') ||
    path.includes('/form/containers/')
  if (scansHookOrder && useFunctionReturnsBeforeUseCallback(text)) {
    push(violations, 'use-returns-before-useCallback', `${path} returns before useCallback`)
  }

  if (name === 'form-field.tsx') {
    if (text.includes('leafPresence')) {
      push(violations, 'form-field-leafPresence', path)
    }
    if (text.includes('participateInParentFieldLayout')) {
      push(violations, 'form-field-parent-layout', path)
    }
    if (text.includes('OptionalFieldDisclosure')) {
      push(violations, 'form-field-disclosure-shell', path)
    }
  }

  if (REGISTRY_RENDER_FILES.includes(name)) {
    if (text.includes('optionalDisclosure') || text.includes('leafOptionalDisclosure')) {
      push(violations, 'registry-render-disclosure', path)
    }
  }

  if (name === 'standard-control-projections.ts') {
    if (text.includes('...config') || text.includes('...renderConfig')) {
      push(violations, 'project-control-spread', path)
    }
  }

  if (name === 'use-field-presence-state.client.tsx') {
    if (/import[^;]*FieldConfig/.test(text) || text.includes('config.type')) {
      push(violations, 'presence-state-field-config', path)
    }
  }

  if (name === 'optional-field-disclosure.client.tsx') {
    const imports = text.match(/import[\s\S]*?from\s*['"][^'"]+['"]/g) ?? []
    if (imports.some((statement) => /\bFieldLayout\b/.test(statement))) {
      push(violations, 'disclosure-imports-field-layout', path)
    }
  }

  if (name === 'build-field-presence-regions.tsx') {
    const imports = text.match(/import[\s\S]*?from\s*['"][^'"]+['"]/g) ?? []
    const importsShell = imports.some(
      (statement) => /\bFieldLayout\b/.test(statement) || /\bField\b/.test(statement),
    )
    if (importsShell) push(violations, 'regions-import-shell', path)
  }

  if (name === 'value-binding.ts' && /<[A-Z][A-Za-z0-9]*/.test(text)) {
    push(violations, 'value-binding-jsx', path)
  }

  if (
    !isTestOrStory(path) &&
    !allowlisted &&
    !path.endsWith(BARREL) &&
    name !== 'optional-field-disclosure.client.tsx' &&
    /import\s*\{[^}]*\bOptionalFieldDisclosure\b/.test(text)
  ) {
    push(violations, 'optional-field-disclosure-importer', path)
  }

  return violations
}
