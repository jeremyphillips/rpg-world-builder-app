import path from 'node:path'

import { describe, it } from 'vitest'

import { createDashboardEslintGuardHarness, dashboardRoot } from './eslint-guard-harness'

const tableBuilderIndexPath = path.join(
  dashboardRoot,
  'src/features/content/components/table-builder/index.ts',
)
const campaignUiHostPath = path.join(
  dashboardRoot,
  'src/features/campaign/components/xp-thresholds-field.tsx',
)
const campaignDomainLibPath = path.join(
  dashboardRoot,
  'src/features/campaign/lib/rules/character-configuration/xp-thresholds-field.lib.ts',
)
const contentUiHostPath = path.join(
  dashboardRoot,
  'src/features/content/classes/components/class-spellcasting-progression-field.tsx',
)
const contentDomainLibPath = path.join(
  dashboardRoot,
  'src/features/content/classes/lib/feature-tables-field.lib.ts',
)
const uiBridgePath = path.join(dashboardRoot, 'src/lib/table-builder/ui.ts')
const domainBridgePath = path.join(dashboardRoot, 'src/lib/table-builder/domain.ts')
const modalEntryPath = path.join(
  dashboardRoot,
  'src/features/content/components/table-builder/modal/table-builder-modal.tsx',
)
const columnsEntryPath = path.join(
  dashboardRoot,
  'src/features/content/components/table-builder/columns/table-builder-columns.tsx',
)
const valuesPanePath = path.join(
  dashboardRoot,
  'src/features/content/components/table-builder/values/table-builder-values-pane.tsx',
)
const authoringLibPath = path.join(
  dashboardRoot,
  'src/features/content/lib/table-builder/table-builder-draft.ts',
)

describe('table-builder subsystem ESLint enforcement', () => {
  const { expectRestrictedImport } = createDashboardEslintGuardHarness()

  it.each([
    [
      "import { TableBuilderModal } from '@/features/content/components/table-builder/modal/table-builder-modal'",
      campaignUiHostPath,
      true,
    ],
    [
      "import { TableBuilderModal } from '@/features/content/components/table-builder'",
      campaignUiHostPath,
      true,
    ],
    [
      "import { TableBuilderModal } from '@/lib/table-builder/ui'",
      campaignUiHostPath,
      false,
    ],
    [
      "import type { TableBuilderFormValues } from '@/lib/table-builder/domain'",
      campaignUiHostPath,
      false,
    ],
    [
      "import { TableBuilderModal } from '@/lib/table-builder/ui'",
      campaignDomainLibPath,
      true,
    ],
    [
      "import type { TableBuilderHostConfig } from '@/lib/table-builder/domain'",
      campaignDomainLibPath,
      false,
    ],
    [
      "import { TableBuilderModal } from '@/features/content/components/table-builder'",
      contentUiHostPath,
      false,
    ],
    [
      "import { TableBuilderModal } from '@/features/content/components/table-builder/modal/table-builder-modal'",
      contentUiHostPath,
      true,
    ],
    [
      "import { TableBuilderModal } from '@/lib/table-builder/ui'",
      contentUiHostPath,
      true,
    ],
    [
      "import { tableBuilderKindLabel } from '@/features/content/lib/table-builder'",
      contentDomainLibPath,
      false,
    ],
    [
      "import { tableBuilderKindLabel } from '@/features/content/lib/table-builder/table-builder-kind-label'",
      contentDomainLibPath,
      true,
    ],
    [
      "import { TableBuilderModal } from '@/features/content/components/table-builder'",
      contentDomainLibPath,
      true,
    ],
    [
      "export { TableBuilderModal, TableBuilderValuesPane } from './modal/table-builder-modal'",
      tableBuilderIndexPath,
      false,
    ],
    [
      "import { TableBuilderModal, TableBuilderValuesPane } from '@/features/content/components/table-builder'",
      uiBridgePath,
      false,
    ],
    [
      "import { TableBuilderModal } from '@/features/content/components/table-builder/modal/table-builder-modal'",
      uiBridgePath,
      true,
    ],
    [
      "import type { TableBuilderHostConfig } from '@/features/content/lib/table-builder'",
      domainBridgePath,
      false,
    ],
    [
      "import { TableBuilderModal } from '@/features/content/components/table-builder'",
      domainBridgePath,
      true,
    ],
    [
      "import { tableBuilderKindLabel } from '@/features/content/lib/table-builder/table-builder-kind-label'",
      domainBridgePath,
      true,
    ],
    [
      "import { TableBuilder } from '../table-builder'",
      modalEntryPath,
      false,
    ],
    [
      "import { TableBuilderModal } from '@/features/content/components/table-builder'",
      modalEntryPath,
      true,
    ],
    [
      "import { TableBuilderInsetGate } from '../values/internal/values-grid'",
      columnsEntryPath,
      true,
    ],
    [
      "import { TableBuilderValues } from '../values/table-builder-values'",
      columnsEntryPath,
      false,
    ],
    [
      "import { TableBuilderModal } from '@/features/content/components/table-builder'",
      valuesPanePath,
      true,
    ],
    [
      "import { TableBuilderModal } from '@/features/content/components/table-builder'",
      authoringLibPath,
      true,
    ],
    [
      "import * as TB from '@/features/content/components/table-builder'; export const Host = TB.TableBuilderModal",
      campaignUiHostPath,
      true,
    ],
    [
      "export * from '@/features/content/components/table-builder'",
      campaignUiHostPath,
      true,
    ],
  ])('lintText case: %s → restricted=%s', async (source, filePath, expectRestricted) => {
    await expectRestrictedImport(source, filePath, expectRestricted)
  })
})