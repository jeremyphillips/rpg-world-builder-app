import path from 'node:path'

import { describe, it } from 'vitest'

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
