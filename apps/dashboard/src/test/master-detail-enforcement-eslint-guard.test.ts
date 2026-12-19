import path from 'node:path'

import { describe, it } from 'vitest'

import { createDashboardEslintGuardHarness, dashboardRoot } from './eslint-guard-harness'

const mdIndexPath = path.join(
  dashboardRoot,
  'src/features/content/components/master-detail/index.ts',
)
const outsideConsumerPath = path.join(
  dashboardRoot,
  'src/features/content/monsters/components/form/actions/action-detail.tsx',
)
const subclassTabPath = path.join(
  dashboardRoot,
  'src/features/content/classes/components/class-subclasses-tab.tsx',
)
const formEmbeddedPath = path.join(
  dashboardRoot,
  'src/features/content/components/master-detail/form-embedded/form-embedded-master-detail-editor.tsx',
)
const detailBodyPath = path.join(
  dashboardRoot,
  'src/features/content/components/master-detail/editor/internal/detail-body.tsx',
)

const actionSectionsPath = path.join(
  dashboardRoot,
  'src/features/content/monsters/components/form/actions/action-sections.tsx',
)

describe('master–detail availability visibility ESLint enforcement', () => {
  const { expectRestrictedImport, expectRestrictedSyntax } = createDashboardEslintGuardHarness()

  it.each([
    [
      "import { AvailabilityCountSupplementActions } from '@/features/content/lib/campaign-access/availability-count-supplement-actions'",
      actionSectionsPath,
      true,
    ],
    [
      "import { AvailabilityVisibilitySupplement } from '@/lib/campaign-availability/availability-visibility-supplement'",
      actionSectionsPath,
      false,
    ],
  ])(
    'availability supplement import: %s → restricted=%s',
    async (source, filePath, expectRestricted) => {
      await expectRestrictedImport(source, filePath, expectRestricted)
    },
  )

  it.each([
    ["const x = resolved.actionLabel === 'Hide'", actionSectionsPath, true],
    ["const x = resolved.nextMode === 'available'", actionSectionsPath, false],
  ])(
    'availability label inference guard: %s → restricted=%s',
    async (source, filePath, expectRestricted) => {
      await expectRestrictedSyntax(
        source,
        filePath,
        expectRestricted,
        'do not compare action labels',
      )
    },
  )
})

describe('master–detail subsystem ESLint enforcement', () => {
  const { expectRestrictedImport } = createDashboardEslintGuardHarness()

  it.each([
    [
      "import { NestedResourceMasterDetailEditor } from '@/features/content/components/master-detail'",
      outsideConsumerPath,
      true,
    ],
    [
      "import type { NestedResourceMasterDetailEditorProps } from '@/features/content/components/master-detail'",
      outsideConsumerPath,
      true,
    ],
    [
      "import * as MD from '@/features/content/components/master-detail'; export const Editor = MD.NestedResourceMasterDetailEditor",
      outsideConsumerPath,
      true,
    ],
    [
      "export { NestedResourceMasterDetailEditor } from '@/features/content/components/master-detail'",
      outsideConsumerPath,
      true,
    ],
    ["export * from '@/features/content/components/master-detail'", outsideConsumerPath, true],
    [
      "import { NestedResourceMasterDetailEditor } from '../../components/master-detail'",
      subclassTabPath,
      false,
    ],
    [
      "import { FormEmbeddedMasterDetailEditor } from '@/features/content/components/master-detail'",
      outsideConsumerPath,
      false,
    ],
    [
      "import { MasterDetailGrid } from '@/features/content/components/master-detail'",
      outsideConsumerPath,
      false,
    ],
    [
      "import { MasterDetailListPanel } from '@/features/content/components/master-detail'",
      outsideConsumerPath,
      false,
    ],
    [
      "import { MasterDetailEditorPanel } from '@/features/content/components/master-detail'",
      outsideConsumerPath,
      false,
    ],
    [
      "import { MasterDetailDeleteDialog } from '@/features/content/components/master-detail'",
      outsideConsumerPath,
      false,
    ],
    [
      "import { MasterDetailEditorShell } from '@/features/content/components/master-detail/editor/master-detail-editor-shell'",
      outsideConsumerPath,
      true,
    ],
    [
      "import { MasterDetailListPanel } from '@/features/content/components/master-detail/list/master-detail-list-panel'",
      outsideConsumerPath,
      true,
    ],
    [
      "import { EmptyState } from '@/features/content/components/master-detail/editor/internal/empty-state'",
      outsideConsumerPath,
      true,
    ],
    [
      "import { MasterDetailDetailBody } from '../editor/internal/detail-body'",
      formEmbeddedPath,
      true,
    ],
    [
      "import { MasterDetailEditorPanel } from '@/features/content/components/master-detail'",
      formEmbeddedPath,
      true,
    ],
    [
      "import { MonsterSpellPickerHost } from '../../../../monsters/components/form/spells/spell-picker-host'",
      detailBodyPath,
      true,
    ],
    [
      "import { StructuredFacingHostPanel } from '../../../../facing/structured-facing-host-panel'",
      detailBodyPath,
      false,
    ],
    [
      "import { StructuredPrimaryFieldsHostPanel } from '../../../../primary-fields-host/structured-primary-fields-host-panel'",
      detailBodyPath,
      false,
    ],
    [
      "export { NestedResourceMasterDetailEditor, type NestedResourceMasterDetailEditorProps } from './nested-resource/nested-resource-master-detail-editor'",
      mdIndexPath,
      false,
    ],
    [
      "import type { NestedResourceMasterDetailEditorProps } from '@/features/content/components/master-detail'",
      path.join(
        dashboardRoot,
        'src/features/content/components/master-detail/nested-resource/nested-resource-master-detail-editor.tsx',
      ),
      false,
    ],
  ])('lintText case: %s → restricted=%s', async (source, filePath, expectRestricted) => {
    await expectRestrictedImport(source, filePath, expectRestricted)
  })
})
