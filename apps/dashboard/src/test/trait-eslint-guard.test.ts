import path from 'node:path'

import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

import { dashboardRoot, isRestrictedImportViolation } from './eslint-guard-harness'

const harnessRoot = dashboardRoot

describe('facing presentation import guard', () => {
  const eslint = new ESLint({
    cwd: harnessRoot,
    overrideConfigFile: path.join(harnessRoot, 'eslint.config.js'),
  })

  it.each([
    ["import { FacingHostPanel } from '@rpg/ui'", true],
    ["import * as UI from '@rpg/ui'; export const Panel = UI.FacingHostPanel", true],
    ["export { FacingHostPanel } from '@rpg/ui'", true],
    ["export * from '@rpg/ui'", true],
    ["import { FacingHostPanel } from '@rpg/ui/components/rules-preview/facing-host-panel'", true],
    [
      "import { FacingHostPanel } from '../../../../../../../../../packages/ui/src/components/rules-preview/facing-host-panel'",
      true,
    ],
    [
      "export { FacingHostPanel as Panel } from '../../../../../../../../../packages/ui/src/index.ts'",
      true,
    ],
    ["import { Button } from '@rpg/ui'", false],
  ])('checks a feature consumer after flat config merging: %s', async (source, restricted) => {
    const [result] = await eslint.lintText(source, {
      filePath: path.join(
        dashboardRoot,
        'src/features/content/monsters/components/form/actions/action-detail.tsx',
      ),
    })
    expect(isRestrictedImportViolation(result?.messages)).toBe(restricted)
  })

  it.each([
    ['<input />', true],
    ['<select />', true],
    ['<textarea />', true],
    ['<Switch />', false],
  ])('checks registered action slot controls: %s', async (control, restricted) => {
    const [result] = await eslint.lintText(`export const Probe = () => ${control}`, {
      filePath: path.join(
        dashboardRoot,
        'src/features/content/monsters/components/form/slots/spells/component-requirements.slot.tsx',
      ),
    })
    expect(result?.messages.some((message) => message.ruleId === 'no-restricted-syntax')).toBe(
      restricted,
    )
  })

  it.each([
    ['src/features/content/monsters/components/form/actions/action-detail.tsx', true],
    ['src/features/content/components/master-detail/editor/master-detail-editor-panel.tsx', false],
    [
      'src/features/content/components/master-detail/nested-resource/nested-resource-master-detail-editor.tsx',
      false,
    ],
  ])('restricts raw master–detail shell access from %s', async (filePath, restricted) => {
    const [result] = await eslint.lintText(
      "import { MasterDetailEditorShell } from '@/features/content/components/master-detail/editor/master-detail-editor-shell'",
      { filePath: path.join(dashboardRoot, filePath) },
    )
    expect(isRestrictedImportViolation(result?.messages)).toBe(restricted)
  })

  it('allows an embedded editor to reference the shell identity type', async () => {
    const [result] = await eslint.lintText(
      "import type { MasterDetailEditorIdentity } from '../editor/master-detail-editor-shell'",
      {
        filePath: path.join(
          dashboardRoot,
          'src/features/content/components/master-detail/form-embedded/form-embedded-master-detail-editor.tsx',
        ),
      },
    )
    expect(isRestrictedImportViolation(result?.messages)).toBe(false)
  })

  it.each([
    ['src/features/content/monsters/components/form/actions/action-detail.tsx', true],
    ['src/features/content/classes/components/class-subclasses-tab.tsx', false],
  ])('scopes the independent resource adapter from %s', async (filePath, restricted) => {
    const [result] = await eslint.lintText(
      "import { NestedResourceMasterDetailEditor } from '@/features/content/components/master-detail/nested-resource/nested-resource-master-detail-editor'",
      { filePath: path.join(dashboardRoot, filePath) },
    )
    expect(isRestrictedImportViolation(result?.messages)).toBe(restricted)
  })

  it('allows the structured facing owner to import the panel', async () => {
    const [result] = await eslint.lintText("import { FacingHostPanel } from '@rpg/ui'", {
      filePath: path.join(
        dashboardRoot,
        'src/features/content/facing/structured-facing-host-panel.tsx',
      ),
    })
    expect(isRestrictedImportViolation(result?.messages)).toBe(false)
  })
})

describe('trait ESLint import guards', () => {
  it('blocks resolveTraitDisplayName from trait form-field modules', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText(
      "import { resolveTraitDisplayName } from '@rpg/contracts'\n",
      {
        filePath: path.join(
          dashboardRoot,
          'src/features/content/species/lib/species-trait-form-fields.ts',
        ),
      },
    )
    expect(isRestrictedImportViolation(result?.messages)).toBe(true)
  })

  it('blocks resolveTraitFacing from trait form-field modules', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const results = await eslint.lintText("import { resolveTraitFacing } from '@rpg/contracts'\n", {
      filePath: path.join(
        dashboardRoot,
        'src/features/content/species/lib/species-trait-form-fields.ts',
      ),
    })

    expect(isRestrictedImportViolation(results[0]?.messages)).toBe(true)
  })

  it('blocks formatLegendaryResistanceStatBlockTitle from monster presentation', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const results = await eslint.lintText(
      "import { formatLegendaryResistanceStatBlockTitle } from '@rpg/contracts'\n",
      {
        filePath: path.join(
          dashboardRoot,
          'src/features/content/monsters/lib/read-model/monster-display.ts',
        ),
      },
    )

    expect(isRestrictedImportViolation(results[0]?.messages)).toBe(true)
  })

  it('blocks resolvedDisplayName outside row-identity adapters', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText(
      "import { resolvedDisplayName } from '@rpg/contracts'\nresolvedDisplayName('X', 'authored')\n",
      {
        filePath: path.join(
          dashboardRoot,
          'src/features/content/monsters/lib/read-model/monster-display.ts',
        ),
      },
    )

    expect(
      result?.messages.some(
        (message) =>
          (message.ruleId === 'no-restricted-imports' ||
            message.ruleId === 'no-restricted-syntax') &&
          message.severity === 2,
      ),
    ).toBe(true)
  })

  it('allows resolveTraitFacing in trait facing adapters', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const results = await eslint.lintText("import { resolveTraitFacing } from '@rpg/contracts'\n", {
      filePath: path.join(
        dashboardRoot,
        'src/features/content/facing/domains/trait/resolve-trait-facing.ts',
      ),
    })

    expect(isRestrictedImportViolation(results[0]?.messages)).toBe(false)
  })

  it.each([
    "export { resolveTraitFacing } from '@rpg/contracts'\n",
    "export { resolveActionStatBlockRulesFacing } from '@rpg/contracts'\n",
    "export { resolveGrantRulesProse } from '@rpg/contracts/runtime'\n",
  ])('blocks runtime facing producers from the content feature barrel: %s', async (source) => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText(source, {
      filePath: path.join(dashboardRoot, 'src/features/content/index.ts'),
    })

    expect(isRestrictedImportViolation(result?.messages)).toBe(true)
  })
})
