import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const renderersRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Plan §14.6 — every combination entrypoint and parallel chrome owner must stay deleted. */
const section146DeletedModules = [
  'fields/optional-disclosure/optional-disclosure-text-field-renderer.client.tsx',
  'fields/optional-disclosure/optional-disclosure-number-stepper-field-renderer.client.tsx',
  'fields/optional-disclosure/optional-disclosure-textarea-field-renderer.client.tsx',
  'fields/optional-disclosure/optional-disclosure-richtext-field-renderer.client.tsx',
  'fields/joined-pair/optional-disclosure-joined-pair-field-renderer.client.tsx',
  'fields/optional-disclosure/optional-disclosure-select-field-renderer.client.tsx',
  'fields/optional-disclosure/optional-disclosure-text-suggestions-field-renderer.client.tsx',
  'fields/optional-disclosure/optional-disclosure-combobox-field-renderer.client.tsx',
  'fields/optional-disclosure/optional-disclosure-field-renderer.client.tsx',
  'fields/optional-disclosure/optional-disclosure-roll-value-field-renderer.client.tsx',
  'optional-disclosure/optional-disclosure-control-surface.client.tsx',
]

const comboFieldRendererFilename = /optional-disclosure-.*-field-renderer\.client\.tsx$/
const comboFieldRendererExport = /export function OptionalDisclosure\w*FieldRenderer/

function collectRendererSources(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      collectRendererSources(full, acc)
      continue
    }
    if (entry.endsWith('.ts') || entry.endsWith('.tsx')) {
      acc.push(full)
    }
  }
  return acc
}

const dispatchSources = [
  'field-renderer.client.tsx',
  'standard-field-renderer.client.tsx',
  'fields/field-renderer-specialized.client.tsx',
  'field-renderer-adapters.client.tsx',
]

const forbiddenPilotDispatchPatterns = [
  /OptionalDisclosureTextFieldRenderer/,
  /OptionalDisclosureNumberStepperFieldRenderer/,
  /OptionalDisclosureTextareaFieldRenderer/,
  /OptionalDisclosureRichTextFieldRenderer/,
  /OptionalDisclosureJoinedPairFieldRenderer/,
  /OptionalDisclosureSelectFieldRenderer/,
  /OptionalDisclosureComboboxFieldRenderer/,
  /OptionalDisclosureTextSuggestionsFieldRenderer/,
  /OptionalDisclosureRollValueFieldRenderer/,
  /OptionalDisclosureControlSurface/,
  /JoinedPairOptionalDisclosureField/,
  /TextFieldPresenceBinder/,
  /NumberStepperFieldPresenceBinder/,
  /JoinedPairFieldPresenceBinder/,
  /renderConfig\.type === ['"]text['"][\s\S]*optionalDisclosure/,
  /renderConfig\.type === ['"]textarea['"][\s\S]*optionalDisclosure/,
  /renderConfig\.type === ['"]richtext['"][\s\S]*optionalDisclosure/,
  /renderConfig\.type === ['"]combobox['"][\s\S]*optionalDisclosure[\s\S]*OptionalDisclosure/,
  /type === ['"]number['"][\s\S]*optionalDisclosure[\s\S]*OptionalDisclosure/,
  /joinedPair[\s\S]*OptionalDisclosureJoinedPair/,
  /config\.optionalDisclosure[\s\S]*PresenceBinder/,
  /config\.control === ['"]stepper['"][\s\S]*config\.optionalDisclosure/,
  /config\.optionalDisclosure[\s\S]*OptionalDisclosureSelect/,
  /config\.optionalDisclosure[\s\S]*OptionalDisclosureTextSuggestions/,
  /renderConfig\.type === ['"]rollValue['"][\s\S]*optionalDisclosure[\s\S]*OptionalDisclosure/,
  /config\.optionalDisclosure[\s\S]*OptionalDisclosureRollValue/,
]

const adapterPilotBranchPatterns = [
  /config\.optionalDisclosure/,
  /optionalDisclosure[\s\S]*PresenceBinder/,
]

/** Assert-only ownership lanes (FC-P6-06 pilot + final); prose in optional-disclosure-ownership.md */
export const OPTIONAL_DISCLOSURE_OWNERS = [
  'field-composition',
  'family-binder',
  'presence-lifecycle',
  'control-adapter',
] as const

describe('optional disclosure architecture guards (FC-P6-06)', () => {
  it('deletes every §14.6 combination module and OptionalDisclosureControlSurface', () => {
    for (const rel of section146DeletedModules) {
      expect(existsSync(join(renderersRoot, rel)), `§14.6 artifact must be deleted: ${rel}`).toBe(
        false,
      )
    }
  })

  it('does not retain OptionalDisclosure*FieldRenderer modules under renderers/', () => {
    const guardSelf = fileURLToPath(import.meta.url)
    for (const sourcePath of collectRendererSources(renderersRoot)) {
      if (sourcePath === guardSelf) continue
      const base = sourcePath.slice(sourcePath.lastIndexOf('/') + 1)
      if (comboFieldRendererFilename.test(base)) {
        expect.fail(`combo field-renderer module must be deleted: ${sourcePath}`)
      }
      const source = readFileSync(sourcePath, 'utf8')
      expect(
        comboFieldRendererExport.test(source),
        `${sourcePath} must not export OptionalDisclosure*FieldRenderer`,
      ).toBe(false)
    }
  })

  it('keeps pilot kinds on fieldRenderers + family binders (no type×OD dispatch)', () => {
    for (const rel of dispatchSources) {
      const source = readFileSync(join(renderersRoot, rel), 'utf8')
      for (const pattern of forbiddenPilotDispatchPatterns) {
        expect(pattern.test(source), `${rel} matches forbidden pilot dispatch ${pattern}`).toBe(
          false,
        )
      }
    }
  })

  it('forbids optionalDisclosure dispatch branches in adapter and specialized routers', () => {
    for (const rel of [
      'field-renderer-adapters.client.tsx',
      'fields/field-renderer-specialized.client.tsx',
    ]) {
      const source = readFileSync(join(renderersRoot, rel), 'utf8')
      for (const pattern of adapterPilotBranchPatterns) {
        expect(pattern.test(source), `${rel} matches forbidden pilot branch ${pattern}`).toBe(false)
      }
    }
    for (const rel of [
      'fields/select/select-field-registry-renderer.client.tsx',
      'fields/text-suggestions-field-registry-renderer.client.tsx',
    ]) {
      const source = readFileSync(join(renderersRoot, rel), 'utf8')
      expect(source).not.toContain('LeafOptionalDisclosureField')
      expect(source).not.toMatch(/if\s*\(\s*leafOptionalDisclosure\s*\)/)
    }
  })

  it('deletes the leaf presence shell and per-kind write-port hooks', () => {
    for (const rel of [
      'presence/form-field-leaf-presence.client.tsx',
      'presence/leaf-optional-disclosure-field.client.tsx',
      'presence/standard-field-presence-write-port.client.ts',
      'presence/select-field-presence-write-port.client.ts',
      'presence/text-suggestions-field-presence-write-port.client.ts',
      'presence/field-presence-write-port-scalar.client.ts',
      'fields/joined-pair/joined-pair-field-presence-write-port.client.ts',
      'fields/roll-value-field-presence-write-port.client.ts',
      'presence/group-field-presence-write-port.client.ts',
      'presence/field-presence-write-port.types.ts',
      'presence/use-leaf-field-presence-chrome.client.tsx',
      'presence/leaf-optional-disclosure-binding.types.ts',
      'presence/form-field-leaf-presence.types.ts',
      'optional-disclosure/optional-disclosure-open-control-feedback.lib.ts',
    ]) {
      expect(existsSync(join(renderersRoot, rel)), rel).toBe(false)
    }
  })

  it('forbids joined-pair optional disclosure combo module', () => {
    expect(
      existsSync(
        join(renderersRoot, 'fields/joined-pair/joined-pair-optional-disclosure-field.client.tsx'),
      ),
    ).toBe(false)
  })

  it('routes roll value through the canonical presence binder', () => {
    const renderer = readFileSync(
      join(renderersRoot, 'fields/roll-value-field-renderer.client.tsx'),
      'utf8',
    )
    const shell = readFileSync(
      join(renderersRoot, '../../components/field/roll-value-field/roll-value-field.client.tsx'),
      'utf8',
    )
    expect(renderer).toContain('useValueCommands')
    expect(renderer).toContain('projectRollValueControl')
    expect(renderer).not.toContain('useRollValueFieldPresenceWritePort')
    expect(renderer).not.toContain('BoundRollValueDisclosedField')
    expect(renderer).not.toContain('leafPresence')
    expect(renderer).not.toMatch(/\bsetValue\s*\(/)
    expect(renderer).not.toMatch(/\bunregister\s*\(/)
    expect(renderer).not.toContain('setTimeout')
    expect(shell).not.toContain('leafPresence')
    expect(shell).not.toContain('OptionalFieldDisclosure')
  })

  it('routes group optional disclosure through FieldPresenceCommands binder', () => {
    const groupPresenceChrome = readFileSync(
      join(renderersRoot, '../containers/optional-disclosure-group.client.tsx'),
      'utf8',
    )
    const groupCommands = readFileSync(
      join(renderersRoot, 'presence/use-group-field-presence-commands.client.ts'),
      'utf8',
    )
    expect(groupPresenceChrome).toContain('useGroupFieldPresenceCommands')
    expect(groupPresenceChrome).not.toContain('FieldPresenceWritePort')
    expect(groupPresenceChrome).not.toContain('OptionalFieldDisclosure')
    expect(groupPresenceChrome).not.toMatch(/\bsetValue\s*\(/)
    expect(groupPresenceChrome).not.toMatch(/\bunregister\s*\(/)
    expect(groupCommands).not.toMatch(/\bunregister\s*\(/)
    expect(groupCommands).not.toContain('FieldPresenceWritePort')
    expect(groupCommands).not.toMatch(/requestAdd\s*\(\s*\{/)
    expect(groupCommands).toMatch(/requestAdd\s*=\s*useCallback\s*\(\s*\(\)\s*=>/)
    expect(groupCommands).toMatch(/requestRemove\s*=\s*useCallback\s*\(\s*\(\)\s*=>/)
  })
})
