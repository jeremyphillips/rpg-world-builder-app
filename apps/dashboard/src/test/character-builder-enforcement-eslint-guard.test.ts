import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { characterBuilderGenericDraftPatchCallbackMessage } from '../../eslint/character-builder-mutation-boundary.js'

const characterBuilderParallelGraphCallbackMessage =
  'Use applyGraphChange from BuilderStepSessionMutations — do not declare a parallel onGraphChange step prop.'
import { createDashboardEslintGuardHarness, dashboardRoot } from './eslint-guard-harness'

const builderIndexPath = path.join(
  dashboardRoot,
  'src/features/character/components/builder/index.ts',
)
const featureIndexPath = path.join(dashboardRoot, 'src/features/character/index.ts')
const characterCreatePath = path.join(
  dashboardRoot,
  'src/features/character/routes/character-create.tsx',
)
const cardRecipesRegistryPath = path.join(
  dashboardRoot,
  'src/stories/card-recipes/card-recipes.registry.tsx',
)
const speciesStepPath = path.join(
  dashboardRoot,
  'src/features/character/components/builder/steps/species/species-step.tsx',
)
const spellsStepHookPath = path.join(
  dashboardRoot,
  'src/features/character/hooks/use-spells-step.ts',
)
const stepContentPath = path.join(
  dashboardRoot,
  'src/features/character/components/builder/shell/internal/step-content.tsx',
)
const stepPresentationPath = path.join(
  dashboardRoot,
  'src/features/character/components/builder/shell/internal/character-builder-step-presentation.tsx',
)
const sessionEditLibPath = path.join(
  dashboardRoot,
  'src/features/character/session/apply-builder-session-edit.lib.ts',
)

const builderStepsRoot = path.join(dashboardRoot, 'src/features/character/components/builder/steps')

function collectProductionStepSources(rootDir: string): string[] {
  const entries = readdirSync(rootDir)
  const files: string[] = []
  for (const entry of entries) {
    const absolutePath = path.join(rootDir, entry)
    const stats = statSync(absolutePath)
    if (stats.isDirectory()) {
      files.push(...collectProductionStepSources(absolutePath))
      continue
    }
    if (!/\.(ts|tsx)$/.test(entry)) continue
    if (/\.(test|integration\.test|stories)\.(ts|tsx)$/.test(entry)) continue
    files.push(absolutePath)
  }
  return files
}
const shellEntryPath = path.join(
  dashboardRoot,
  'src/features/character/components/builder/shell/character-builder-shell.tsx',
)
const outsideFeaturePath = path.join(
  dashboardRoot,
  'src/features/campaign/components/onboarding/campaign-onboarding-new-character-panel.tsx',
)

describe('character builder subsystem ESLint enforcement', () => {
  const { expectRestrictedImport } = createDashboardEslintGuardHarness()

  it.each([
    [
      "import { CharacterBuilderPageShell, CharacterBuilderShell } from '@/features/character'",
      characterCreatePath,
      false,
    ],
    [
      "import { CharacterBuilderShell } from '@/features/character/components/builder'",
      characterCreatePath,
      true,
    ],
    [
      "import { CharacterBuilderShell } from '@/features/character/components/builder/shell/character-builder-shell'",
      characterCreatePath,
      true,
    ],
    [
      "import { ChoiceSection } from '@/features/character/components/builder/steps/shared/choice-section/choice-section'",
      characterCreatePath,
      true,
    ],
    [
      "import type { CharacterBuilderShellProps } from '@/features/character/components/builder'",
      characterCreatePath,
      true,
    ],
    [
      "import * as Builder from '@/features/character/components/builder'; export const Host = Builder.CharacterBuilderShell",
      characterCreatePath,
      true,
    ],
    [
      "export { CharacterBuilderShell } from '@/features/character/components/builder'",
      characterCreatePath,
      true,
    ],
    [
      "export { CharacterBuilderPageShell, CharacterBuilderShell } from './components/builder'",
      featureIndexPath,
      false,
    ],
    [
      "import { CharacterBuilderShell } from '@/features/character/components/builder/shell/character-builder-shell'",
      featureIndexPath,
      true,
    ],
    [
      "import { ChoiceSection } from '@/features/character/components/builder/steps/shared/choice-section/choice-section'",
      cardRecipesRegistryPath,
      false,
    ],
    [
      "import { CharacterBuilderShell } from '@/features/character/components/builder/shell/character-builder-shell'",
      cardRecipesRegistryPath,
      true,
    ],
    [
      "import { CharacterBuilderShell } from '@/features/character/components/builder'",
      outsideFeaturePath,
      true,
    ],
    ["import { CharacterBuilderPageShell } from '@/features/character'", outsideFeaturePath, false],
    [
      "import { CharacterBuilderShell } from '@/features/character/components/builder'",
      shellEntryPath,
      true,
    ],
    [
      "import { CharacterBuilderShell } from '../shell/character-builder-shell'",
      builderIndexPath,
      false,
    ],
    [
      "import { CharacterBuilderValidationAlert } from '../shell/chrome/validation-alert'",
      speciesStepPath,
      false,
    ],
    [
      "import { CharacterBuilderFormColumn } from '../shell/internal/form-column'",
      speciesStepPath,
      true,
    ],
    [
      "import { BuilderDependentChoiceSectionHeader } from '../../fields/internal/dependent-choice-section-header'",
      speciesStepPath,
      true,
    ],
    [
      "import { assembleCharacterProficiencies } from '@rpg/contracts/rpg/runtime/character-builder/assembly/assemble-proficiencies'",
      outsideFeaturePath,
      true,
    ],
    [
      "import { toCharacterDerivationInput } from '@rpg/contracts/rpg/runtime/character-builder/preview/preview-adapter'",
      outsideFeaturePath,
      true,
    ],
  ])('lintText case: %s → restricted=%s', async (source, filePath, expectRestricted) => {
    await expectRestrictedImport(source, filePath, expectRestricted)
  })
})

describe('character builder draft mutation boundary enforcement', () => {
  const { expectRestrictedImport, expectRestrictedSyntax } = createDashboardEslintGuardHarness()
  const genericPatchMessage = characterBuilderGenericDraftPatchCallbackMessage

  it.each([
    ['export type StepProps = { onGraphChange: (change: unknown) => void }', speciesStepPath, true],
    [
      'export const Probe = () => <ClassStep onGraphChange={() => undefined} />',
      stepContentPath,
      true,
    ],
    [
      '<SpeciesStep onGraphChange={() => undefined} resolution={{} as never} validationIssues={[]} applyGraphChange={() => {}} />',
      stepPresentationPath,
      true,
    ],
    [
      'export type StepProps = { onDraftChange: (patch: Partial<CharacterBuilderDraft>) => void }',
      speciesStepPath,
      true,
    ],
    [
      'export type StepProps = { commitDraftEdit: (patch: Partial<CharacterBuilderDraft>) => void }',
      spellsStepHookPath,
      true,
    ],
    [
      'export const Probe = () => <SpeciesStep onDraftChange={() => undefined} />',
      stepContentPath,
      true,
    ],
    [
      "import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'\nexport type StepMutations = Pick<BuilderStepSessionMutations, 'applyChoiceSelection'>",
      speciesStepPath,
      false,
    ],
    [
      "export function useProbe({ applyChoiceSelection }: { applyChoiceSelection: (id: string, values: readonly string[]) => void }) { applyChoiceSelection('x', ['y']) }",
      spellsStepHookPath,
      false,
    ],
    [
      'export type StepProps = { applyGraphChange: (change: unknown) => void }',
      speciesStepPath,
      false,
    ],
    [
      '<SpeciesStep applyGraphChange={() => {}} resolution={{} as never} validationIssues={[]} />',
      stepPresentationPath,
      false,
    ],
  ])('syntax guard: %s → restricted=%s', async (source, filePath, expectRestricted) => {
    const messageIncludes = source.includes('onGraphChange')
      ? characterBuilderParallelGraphCallbackMessage
      : genericPatchMessage
    await expectRestrictedSyntax(source, filePath, expectRestricted, messageIncludes)
  })

  it.each([
    ["import { applyEquipmentStepAction } from '@rpg/contracts'", spellsStepHookPath, true],
    [
      "import { applyBuilderSessionFieldPatch } from '../../session/apply-builder-session-edit.lib'",
      speciesStepPath,
      true,
    ],
    [
      "import { mergeCharacterBuilderDraft } from '../../lib/draft/merge-character-builder-draft'",
      spellsStepHookPath,
      true,
    ],
    [
      "import { useCharacterBuilderStoreApi } from '../hooks/use-character-builder-store'",
      speciesStepPath,
      true,
    ],
    [
      "import { applyBuilderSessionFieldPatch } from './apply-builder-session-edit.lib'",
      sessionEditLibPath,
      false,
    ],
    [
      "import type { BuilderStepSessionMutations } from '../session/builder-step-session-mutations.types'",
      speciesStepPath,
      false,
    ],
  ])('import guard: %s → restricted=%s', async (source, filePath, expectRestricted) => {
    await expectRestrictedImport(source, filePath, expectRestricted)
  })

  it('rejects direct contracts equipment mutation calls from step hooks', async () => {
    const source = [
      "import { applyEquipmentStepAction } from '@rpg/contracts'",
      'export function probe() { applyEquipmentStepAction({ draft: {} as never, context: {} as never, action: { kind: "remove_purchase", purchaseId: "x" } }) }',
    ].join('\n')
    await expectRestrictedSyntax(source, spellsStepHookPath, true, 'applyEquipmentStepAction')
  })

  it('does not flag production builder step modules for generic onDraftChange contracts', () => {
    const offenders = collectProductionStepSources(builderStepsRoot).filter((filePath) =>
      readFileSync(filePath, 'utf8').includes('onDraftChange'),
    )
    expect(offenders).toEqual([])
  })
})
