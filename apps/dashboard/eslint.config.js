import { buildingArchetypeAppQuarantine } from '@rpg/config/eslint/building-archetype-quarantine'
import { clientSafetyGuards } from '@rpg/config/eslint/client-safety-guards'
import { inlineMetadataSeparatorRestrictions } from '@rpg/config/eslint/inline-metadata-separator-restrictions'
import react from '@rpg/config/eslint/react'
import storybook from 'eslint-plugin-storybook'

import {
  buildBarrelReexporterGuard,
  buildLibPrivateDeepImportPatterns,
  buildPreferredPublicAliasBarrelRestriction,
  createSubsystemBoundaryGuards,
  mergeRestrictedImportOptions,
} from './eslint/subsystem-boundaries.js'
import {
  characterBuilderGenericDraftPatchCallbackMessage,
  characterBuilderParallelGraphCallbackMessage,
  characterBuilderShellStepWiringFiles,
  characterBuilderShellStepWiringIgnores,
  characterBuilderStepMutationImportRestrictions,
  characterBuilderStepMutationSurfaceFiles,
  characterBuilderStepMutationSurfaceIgnores,
  characterBuilderStepMutationSyntaxRestrictions,
} from './eslint/character-builder-mutation-boundary.js'

const dashboardDatatableFilterRegionImportGuard = {
  files: [
    'src/lib/data-table/**/*.{ts,tsx}',
    'src/features/**/components/*overview*table*.{ts,tsx}',
    'src/features/admin/components/admin-users-overview-table.tsx',
  ],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/lib/data-table/primary-filter-bar-region.tsx',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/ui',
            importNames: ['DataTableFilterRegion'],
            message:
              'Datatable table adapters compose DataTableFilterChrome only. PrimaryFilterPanel (primary-filter-bar-region.tsx) keeps DataTableFilterRegion for inbox/messages.',
          },
        ],
      },
    ],
  },
}

const dashboardStorybookRouterRule = {
  files: ['**/*.stories.tsx'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'react-router-dom',
            importNames: [
              'MemoryRouter',
              'BrowserRouter',
              'RouterProvider',
              'createBrowserRouter',
              'createMemoryRouter',
            ],
            message:
              'Dashboard Storybook preview already provides MemoryRouter. Do not nest routers in stories.',
          },
        ],
      },
    ],
  },
}

const dashboardEntitySurfaceImportGuard = {
  files: ['src/features/**/*.{ts,tsx}'],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/features/content/lib/entity/surfaces/cards/content/entity-card-static-renderer.tsx',
    'src/features/content/lib/entity/summary/entity-summary.client.tsx',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [],
      },
    ],
  },
}

const dashboardSheetImportGuard = {
  files: ['src/features/**/*.{ts,tsx}', 'src/lib/**/*.{ts,tsx}'],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    // Compact PreviewRail sheet hosts — same chrome contract as TabbedForm preview.
    'src/features/content/lib/forms/preview/content-preview-rail.tsx',
    'src/features/character/components/builder/shell/preview/preview-rail.tsx',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/ui',
            importNames: ['Sheet'],
            message:
              'Use DrawerShell (or CatalogPickerSheet / BuilderOptionDetailsSheet). Raw Sheet chrome is reserved for DrawerShell. See apps/dashboard/docs/drawer-shell.md.',
          },
        ],
        patterns: [
          {
            group: ['**/control-action.variants', '@rpg/ui/**/control-action*'],
            message:
              'Use Button, iconGhostControlVariants, or shared primitives — not internal control-action geometry.',
          },
        ],
      },
    ],
  },
}

/** Semantic style layer guards — see packages/ui/docs/semantic-style-layers.md */
const dashboardSemanticStyleLayerGuards = {
  files: ['src/features/**/*.variants.ts'],
  ignores: [
    '**/*.{test,integration.test,stories}.ts',
    'src/features/character/components/builder/steps/abilities/assignment/score-token.variants.ts',
  ],
  rules: {
    'no-restricted-syntax': [
      'error',
      ...inlineMetadataSeparatorRestrictions,
      {
        selector: 'Literal[value=/hover:bg-row-(hover|selected)/]',
        message:
          'Use interactiveRowVariants from @rpg/ui for row hover/selection fills — see packages/ui/docs/semantic-style-layers.md.',
      },
      {
        selector: 'TemplateElement[value.raw=/hover:bg-row-(hover|selected)/]',
        message:
          'Use interactiveRowVariants from @rpg/ui for row hover/selection fills — see packages/ui/docs/semantic-style-layers.md.',
      },
      {
        selector: 'Literal[value=/border-row-selected-border/]',
        message:
          'Use interactiveRowVariants from @rpg/ui for row selection chrome — see packages/ui/docs/semantic-style-layers.md.',
      },
      {
        selector: 'Literal[value=/focus-visible:ring-2/]',
        message:
          'Compose interactiveFocusVariants from @rpg/ui — features do not assemble focus ring stacks.',
      },
      {
        selector: 'TemplateElement[value.raw=/focus-visible:ring-2/]',
        message:
          'Compose interactiveFocusVariants from @rpg/ui — features do not assemble focus ring stacks.',
      },
      {
        selector: 'VariableDeclarator[id.name=/RemoveButtonClasses$/]',
        message:
          'Use Button or iconGhostControlVariants — do not add feature remove button class constants.',
      },
      {
        selector:
          'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name=/RemoveButtonClasses$/]',
        message:
          'Use Button or iconGhostControlVariants — do not add feature remove button class constants.',
      },
    ],
  },
}

const dashboardPickerActionRowGuard = {
  files: ['src/**/*drawer*.{ts,tsx}', 'src/**/*picker*.{ts,tsx}'],
  ignores: ['**/*.{test,integration.test,stories}.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector:
          "JSXAttribute[name.name='className'][value.type='Literal'][value.value='flex justify-end']",
        message:
          'Ownership guard for copied picker action rows, not a general layout ban. Use dialogPanelActionRowClasses or the sheet/drawer footer slot.',
      },
      {
        selector:
          "JSXAttribute[name.name='className'][value.type='Literal'][value.value='flex justify-end gap-2']",
        message:
          'Ownership guard for copied picker action rows, not a general layout ban. Use dialogPanelActionRowClasses or the sheet/drawer footer slot.',
      },
    ],
  },
}

const dashboardEntityCatalogPickerImportGuard = {
  files: ['src/features/**/*picker*.{ts,tsx}', 'src/features/**/*drawer*.{ts,tsx}'],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/features/content/lib/entity/surfaces/catalog/catalog-entity-picker-sheet.client.tsx',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/ui',
            importNames: ['CatalogPickerSheet'],
            message:
              'Entity-backed catalog pickers must use CatalogEntityPickerSheet from @/features/content. Raw CatalogPickerSheet is for generic/non-entity catalogs only.',
          },
        ],
      },
    ],
  },
}

const dashboardDragHandleGuard = {
  files: ['src/features/**/*.variants.ts'],
  ignores: [
    '**/*.{test,integration.test,stories}.ts',
    'src/features/character/components/builder/steps/abilities/assignment/score-token.variants.ts',
  ],
  rules: {
    'no-restricted-syntax': [
      'error',
      ...inlineMetadataSeparatorRestrictions,
      {
        selector: 'Literal[value=/cursor-grab/]',
        message:
          'Use dragHandleVariants from @rpg/ui for sortable grip chrome — see packages/ui/docs/semantic-style-layers.md.',
      },
    ],
  },
}

/** Form heading hierarchy — ban deprecated label and legend APIs in form field modules. */
const dashboardFormSlotGuards = {
  files: [
    'src/features/**/components/form/slots/**/*.{ts,tsx}',
    'src/features/content/monsters/components/form/actions/**/*.slot.{ts,tsx}',
  ],
  ignores: ['**/*.{test,integration.test,stories}.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: "JSXOpeningElement[name.name='input']",
        message:
          'Form slots must not use raw <input> — use @rpg/ui field primitives (CheckboxOption, SwitchField via config, etc.). Prefer FormItem[] over new slots; see apps/dashboard/docs/form-slot-register.md.',
      },
      {
        selector: "JSXOpeningElement[name.name='select']",
        message:
          'Form slots must not use raw <select> — use schema-driven select/combobox fields or @rpg/ui primitives.',
      },
      {
        selector: "JSXOpeningElement[name.name='textarea']",
        message:
          'Form slots must not use raw <textarea> — use schema-driven textarea fields or @rpg/ui primitives.',
      },
    ],
  },
}

const dashboardFormFieldGuards = {
  files: ['src/**/*-form-fields.ts', 'src/**/lib/**/*-form-fields.ts'],
  ignores: ['**/*.{test,integration.test,stories}.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': [
      'error',
      ...inlineMetadataSeparatorRestrictions,
      {
        selector: 'Property[key.name="legendSize"]',
        message: 'legendSize was removed — nest named groups under a section for subsection scale.',
      },
      {
        selector: 'Property[key.name="hideLabel"]',
        message: 'Use labelVisibility: "srOnly" instead of hideLabel.',
      },
      {
        selector: 'Property[key.name="labelHidden"]',
        message: 'Use labelVisibility: "srOnly" instead of labelHidden.',
      },
      {
        selector:
          "ObjectExpression:has(> Property[key.name='kind'][value.value='group']) > Property[key.name='hint']",
        message: 'Group-level hint is ignored — use heading.hint.',
      },
      {
        selector:
          "ObjectExpression:has(> Property[key.name='kind'][value.value='group']) > Property[key.name='legend']",
        message: 'Use heading.label instead of legend on group configs.',
      },
      {
        selector:
          "ObjectExpression:has(> Property[key.name='kind'][value.value='group']) > Property[key.name='description']",
        message: 'Use heading.hint instead of description on group configs.',
      },
      {
        selector:
          "ObjectExpression:has(> Property[key.name='kind'][value.value='array']) > Property[key.name='label']",
        message: 'Use heading on named array configs instead of top-level label.',
      },
      {
        selector:
          "ObjectExpression:has(> Property[key.name='kind'][value.value='array']) > Property[key.name='hint']",
        message: 'Use heading.hint on named array configs.',
      },
      {
        selector: 'Property[key.name="label"][value.type="Literal"][value.value=""]',
        message:
          'Field labels must be non-whitespace — use labelVisibility: "srOnly" to hide visible copy.',
      },
      {
        selector:
          'Property[key.name="surface"][parent.parent.type="Property"][parent.parent.key.name="dependents"]',
        message: 'Use dependents.chrome: "panel" with panel.surface for dependent panel wash.',
      },
    ],
  },
}

const dashboardContentPickerPolicyGuards = {
  files: [
    'src/features/**/*picker*.{ts,tsx}',
    'src/features/**/*drawer*.{ts,tsx}',
    'src/features/content/locations/lib/hierarchy/location-*-field-options*.ts',
    'src/features/content/locations/lib/building-organizations/building-organizations-create-tab-controller.lib.ts',
    'src/features/content/locations/lib/hierarchy/location-parent-replacement.ts',
    'src/features/content/locations/lib/hierarchy/bulk/build-bulk-change-parent-fields.ts',
    'src/features/content/lib/relationship/location-connection/location-connection-drawer-intent.ts',
    'src/features/content/organizations/lib/members/organization-member-class-discoverable.lib.ts',
    'src/features/content/organizations/lib/members/organization-member-species-discoverable.lib.ts',
  ],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/features/content/lib/form-options/content-form-options.ts',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@/features/content/classes/hooks/use-classes',
            message:
              'Picker eligibility must use ctx.options.classes purpose selectors — not raw useClasses list queries.',
          },
          {
            name: '@/features/content/species/hooks/use-species',
            message:
              'Picker eligibility must use ctx.options.species purpose selectors — not raw useSpecies list queries.',
          },
          {
            name: '@/features/content/spells/hooks/use-spells',
            message:
              'Picker eligibility must use ctx.options.spells purpose selectors — not raw useSpells list queries.',
          },
          {
            name: '@/features/content/feats/hooks/use-feats',
            message:
              'Picker eligibility must use ctx.options.feats purpose selectors — not raw useFeats list queries.',
          },
          {
            name: '@/features/content/equipment/hooks/use-equipment',
            message:
              'Picker eligibility must use ctx.options.equipment purpose selectors — not raw useEquipment list queries.',
          },
          {
            name: '@/features/content/skill-proficiencies/hooks/use-skill-proficiencies',
            message:
              'Picker eligibility must use ctx.options.skills purpose selectors — not raw useSkillProficiencies list queries.',
          },
          {
            name: '@/features/content/locations/hooks/use-locations',
            message:
              'World-graph pickers must use forReference() or filterReferenceableCatalogRows — not raw useLocations as the selectable source.',
          },
          {
            name: '@/features/content/organizations/hooks/use-organizations',
            message:
              'World-graph pickers must use forReference() or filterReferenceableCatalogRows — not raw useOrganizations as the selectable source.',
          },
        ],
      },
    ],
    'no-restricted-syntax': [
      'error',
      ...inlineMetadataSeparatorRestrictions,
      {
        selector:
          "BinaryExpression[operator='==='] > MemberExpression[property.name='status'][object.property.name='status'] + Literal[value='draft']",
        message:
          'Do not filter picker eligibility with status === "draft". Use isContentReferenceable or forReference().',
      },
      {
        selector:
          "BinaryExpression[operator='==='] > MemberExpression[property.name='status'][object.property.name='status'] + Literal[value='published']",
        message:
          'Do not filter picker eligibility with status === "published". Use isContentReferenceable or forReference().',
      },
    ],
  },
}

const dashboardContentCharacterPickerChromeGuard = {
  files: ['src/features/content/**/*.{ts,tsx}'],
  ignores: ['**/*.{test,integration.test,stories}.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: [
              '@/features/character/components/picker/**',
              '**/features/character/components/picker/**',
            ],
            message:
              'Catalog picker selection-action chrome lives in @rpg/ui. Import CatalogPickerSelectionActions, CatalogPickerActionButton, and resolveCatalogPickerRowActionPhase from @rpg/ui.',
          },
        ],
      },
    ],
  },
}

const dashboardCharacterBuilderPlayActorGuard = {
  files: ['src/features/character/**/*.{ts,tsx}'],
  ignores: ['**/*.{test,integration.test,stories}.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': [
      'error',
      ...inlineMetadataSeparatorRestrictions,
      {
        selector: "Property[key.name='playActor'] > Identifier[name='undefined']",
        message:
          'Character builder context must always carry an explicit ContentPlayActor — do not set playActor to undefined.',
      },
    ],
  },
}

const dashboardFastRefreshGuard = {
  files: ['src/**/*.tsx'],
  ignores: ['**/*.stories.tsx', '**/*.{test,integration.test}.tsx', 'src/stories/**'],
  rules: {
    'react-refresh/only-export-components': ['error', { allowConstantExport: true }],
  },
}

const dashboardShellContractsImportGuard = {
  files: ['src/app/**/*.{ts,tsx}', 'src/components/layout/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/contracts',
            message:
              'Import @rpg/contracts/vocab, /shared, /runtime, /content, or another subpath. A root import invalidates this module on every contracts save.',
          },
        ],
      },
    ],
  },
}

const dashboardSourceExcerptImportGuard = {
  files: ['src/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/catalog/source-excerpts',
            message:
              'Dashboard presentation must not import the source excerpt store. Catalog fields stay authoritative.',
          },
        ],
        patterns: [
          {
            group: ['**/source-excerpts/**', '**/source-excerpts'],
            message:
              'Dashboard presentation must not import the source excerpt store. Catalog fields stay authoritative.',
          },
        ],
      },
    ],
  },
}

const structuredFacingMountMessage = 'Mount structured previews through StructuredFacingHostPanel.'
const structuredPrimaryFieldsMountMessage =
  'Mount spell picker providers through StructuredPrimaryFieldsHostPanel.'
const masterDetailDomainNeutralityMessage =
  'Master–detail shell modules mount domain UI through facing/ or primary-fields-host/ adapters — do not import domain feature trees directly.'

const masterDetailNestedResourceBarrelMessage =
  'The subclass route owns independently persisted master–detail editing.'

const masterDetailNestedResourceBarrelImportNames = [
  'NestedResourceMasterDetailEditor',
  'NestedResourceMasterDetailEditorProps',
]

const masterDetailBoundaries = createSubsystemBoundaryGuards({
  id: 'master–detail',
  root: 'src/features/content/components/master-detail',
  barrelAlias: '@/features/content/components/master-detail',
  families: ['editor', 'list', 'form-embedded', 'nested-resource'],
  rootPublicModules: ['master-detail-grid'],
  externalDeepImportMessage:
    'Import master–detail components through the subsystem index (components/master-detail), not family or internal modules.',
  internalBarrelMessage:
    'Master–detail family modules import siblings through relative paths — do not import the subsystem barrel from inside the subsystem.',
  familyInternalMessage:
    "Master–detail families do not import another family's internal modules — use public family entrypoints.",
})

const characterBuilderBarrelMessage =
  'Import character builder hosts through @/features/character — not deep builder paths or the builder subsystem barrel.'

const characterBuilderBoundaries = createSubsystemBoundaryGuards({
  id: 'character builder',
  root: 'src/features/character/components/builder',
  barrelAlias: '@/features/character/components/builder',
  families: ['shell', 'fields', 'steps'],
  rootSubsystemInternalModules: ['builder-form-continue-registration'],
  externalDeepImportMessage: characterBuilderBarrelMessage,
  internalBarrelMessage:
    'Builder family modules import siblings through relative paths — do not import the builder subsystem barrel from inside the builder.',
  familyInternalMessage:
    "Builder families do not import another family's internal modules — use public family entrypoints or subsystem-internal roots.",
})

const characterFeatureIndexPath = 'src/features/character/index.ts'
const characterBuilderCardRecipesGlob = 'src/stories/card-recipes/**'

const tableBuilderUiBridgeAlias = '@/lib/table-builder/ui'
const tableBuilderDomainBridgeAlias = '@/lib/table-builder/domain'
const tableBuilderLibPublicAlias = '@/features/content/lib/table-builder'
const tablesLibPublicAlias = '@/features/content/lib/tables'
const tableBuilderLibRoot = 'src/features/content/lib/table-builder'
const tablesLibRoot = 'src/features/content/lib/tables'
const tableBuilderUiBridgePath = 'src/lib/table-builder/ui.ts'
const tableBuilderDomainBridgePath = 'src/lib/table-builder/domain.ts'

const tableBuilderOutsideDeepImportMessage =
  'Import table-builder UI through the subsystem index or @/lib/table-builder/ui — not family or internal modules.'

const tableBuilderPreferredUiBridgeMessage =
  'Cross-feature table-builder UI must use @/lib/table-builder/ui, not the content subsystem barrel.'

const tableBuilderDomainNoUiMessage =
  'Domain modules must use @/lib/table-builder/domain or content/lib/table-builder — not table-builder UI entrypoints.'

const tableBuilderContentUiBridgeMessage =
  'Content UI hosts use @/features/content/components/table-builder, not the dashboard UI bridge.'

const tableBuilderContentDomainBridgeMessage = `Content domain uses ${tableBuilderLibPublicAlias}, not the dashboard domain bridge.`

const tableBuilderLibPrivateDeepMessage = `Import table-builder domain symbols through ${tableBuilderLibPublicAlias} only — not private lib modules.`

const tablesLibPrivateDeepMessage = `Import shared table presentation through ${tablesLibPublicAlias} only — not private lib modules.`

const tableBuilderLibNoUiMessage =
  'Table-builder and tables lib pipelines must not import the UI subsystem or React authoring modules.'

const tableBuilderBoundaries = createSubsystemBoundaryGuards({
  id: 'table-builder',
  root: 'src/features/content/components/table-builder',
  barrelAlias: '@/features/content/components/table-builder',
  families: ['modal', 'columns', 'values', 'preview'],
  rootPublicModules: [],
  rootSubsystemInternalModules: [
    'table-builder',
    'table-builder-kind-field',
    'table-builder-inset-gate',
  ],
  externalDeepImportMessage: tableBuilderOutsideDeepImportMessage,
  internalBarrelMessage:
    'Table-builder family modules import siblings through relative paths — do not import the subsystem barrel from inside the subsystem.',
  familyInternalMessage:
    "Table-builder families do not import another family's internal modules — use public family entrypoints.",
})

const dashboardFacingPresentationImportGuard = {
  files: ['src/**/*.{ts,tsx}'],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/features/content/facing/structured-facing-host-panel.tsx',
    'src/features/content/primary-fields-host/structured-primary-fields-host-panel.tsx',
  ],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/ui',
            importNames: ['FacingHostPanel'],
            message: structuredFacingMountMessage,
          },
        ],
        patterns: [
          {
            group: [
              '@rpg/ui/**/facing-host-panel',
              '@rpg/ui/**/facing-host-panel.*',
              '**/packages/ui/src/**/facing-host-panel',
              '**/packages/ui/src/**/facing-host-panel.*',
            ],
            message: structuredFacingMountMessage,
          },
          {
            group: [
              '**/packages/ui/src',
              '**/packages/ui/src/index',
              '**/packages/ui/src/index.ts',
            ],
            importNames: ['FacingHostPanel'],
            message: structuredFacingMountMessage,
          },
          {
            group: [
              '**/spell-picker-host',
              '**/spell-picker-host.*',
              '**/monsters/components/form/spells/spell-picker-host',
              '**/monsters/components/form/spells/spell-picker-host.*',
            ],
            message: structuredPrimaryFieldsMountMessage,
          },
        ],
      },
    ],
  },
}

const facingImportOptions =
  dashboardFacingPresentationImportGuard.rules['@typescript-eslint/no-restricted-imports'][1]

const dashboardMasterDetailShellImportGuard = {
  files: dashboardFacingPresentationImportGuard.files,
  ignores: [
    ...dashboardFacingPresentationImportGuard.ignores,
    'src/features/content/components/master-detail/editor/master-detail-editor-panel.tsx',
    'src/features/content/components/master-detail/nested-resource/nested-resource-master-detail-editor.tsx',
  ],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      {
        paths: facingImportOptions.paths,
        patterns: [
          ...facingImportOptions.patterns,
          {
            group: ['**/master-detail-editor-shell', '**/master-detail-editor-shell.*'],
            allowTypeImports: true,
            message:
              'Use the structured editor panel or the independently persisted resource adapter.',
          },
        ],
      },
    ],
  },
}

const masterDetailShellImportOptions =
  dashboardMasterDetailShellImportGuard.rules['@typescript-eslint/no-restricted-imports'][1]

const dashboardMasterDetailDomainImportGuard = masterDetailBoundaries.buildInsiderImportGuard({
  ignores: [
    'src/features/content/components/master-detail/editor/master-detail-editor-panel.tsx',
    'src/features/content/components/master-detail/nested-resource/nested-resource-master-detail-editor.tsx',
    'src/features/content/primary-fields-host/structured-primary-fields-host-panel.tsx',
  ],
  mergeRuleOptions: masterDetailShellImportOptions,
  extraRuleOptions: {
    patterns: [
      {
        group: [
          '**/monsters/**',
          '**/classes/**',
          '**/equipment/**',
          '**/feats/**',
          '**/locations/**',
          '**/organizations/**',
          '**/skill-proficiencies/**',
          '**/species/**',
          '**/spells/**',
        ],
        message: masterDetailDomainNeutralityMessage,
      },
    ],
  },
})

const masterDetailAvailabilityVisibilityOwnerMessage =
  'Availability Show/Hide supplements are owned under src/lib/campaign-availability — reuse resolveAvailabilityVisibilitySummary and AvailabilityVisibilitySupplement.'

const masterDetailAvailabilityVisibilityRestrictedImportOptions = {
  paths: [
    {
      name: '@/features/content/lib/campaign-access/availability-count-supplement-actions',
      message: masterDetailAvailabilityVisibilityOwnerMessage,
    },
  ],
  patterns: [
    {
      group: [
        '**/availability-count-supplement-actions',
        '**/availability-count-supplement-actions.*',
      ],
      message: masterDetailAvailabilityVisibilityOwnerMessage,
    },
  ],
}

const masterDetailAvailabilityDialogHostFactoryMessage =
  'createMasterDetailAvailabilityDialogHost is sealed — construct dialog hosts only in use-embedded-master-detail-rows.ts'

const masterDetailAvailabilityDialogHostRestrictedImportOptions = {
  paths: [
    {
      name: '@/features/content/lib/master-detail/availability/master-detail-availability-dialog-host.types',
      importNames: ['createMasterDetailAvailabilityDialogHost'],
      message: masterDetailAvailabilityDialogHostFactoryMessage,
    },
  ],
  patterns: [
    {
      group: [
        '**/master-detail/availability/master-detail-availability-dialog-host.types',
        '**/master-detail-availability-dialog-host.types',
      ],
      importNames: ['createMasterDetailAvailabilityDialogHost'],
      message: masterDetailAvailabilityDialogHostFactoryMessage,
    },
  ],
}

const masterDetailAvailabilityVisibilityInferenceMessage =
  'Derive availability Show/Hide next mode from resolveAvailabilityVisibilitySummary — do not compare action labels.'

const dashboardMasterDetailAvailabilityVisibilitySyntaxGuard = {
  files: [
    'src/features/content/**/*.{ts,tsx}',
    'src/lib/overview/**/*.{ts,tsx}',
    'src/lib/data-table/**/*.{ts,tsx}',
  ],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/lib/campaign-availability/**',
    'src/features/**/components/form/slots/**/*.{ts,tsx}',
    'src/features/content/monsters/components/form/actions/**/*.slot.{ts,tsx}',
  ],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: "BinaryExpression[left.property.name='actionLabel'][operator='===']",
        message: masterDetailAvailabilityVisibilityInferenceMessage,
      },
      {
        selector: "CallExpression[callee.name='resolvedDisplayName']",
        message:
          'Construct display identity through content-row-identity adapters or contracts naming helpers — not resolvedDisplayName() in feature code.',
      },
    ],
  },
}

const characterBuilderBarrelPatternGroup = [
  ...characterBuilderBoundaries.barrelAliasPatterns,
  characterBuilderBoundaries.subsystemGlob,
  `${characterBuilderBoundaries.subsystemGlob}/index`,
  `${characterBuilderBoundaries.subsystemGlob}/index.ts`,
]

const characterBuilderContractsAssemblyImportMessage =
  'Import character builder assembly through @rpg/contracts — use resolveCharacterBuild and buildCharacterPreviewFromResolution.'

const characterBuilderContractsAssemblyImportRuleOptions = {
  paths: [
    {
      name: '@rpg/contracts/rpg/runtime/character-builder/assembly/assemble-proficiencies',
      message: characterBuilderContractsAssemblyImportMessage,
    },
    {
      name: '@rpg/contracts/rpg/runtime/character-builder/preview/preview-adapter',
      message: characterBuilderContractsAssemblyImportMessage,
    },
  ],
  patterns: [
    {
      group: [
        '@rpg/contracts/**/character-builder/assembly/**',
        '@rpg/contracts/rpg/runtime/character-builder/assembly/**',
        '**/packages/contracts/**/character-builder/assembly/**',
        '**/packages/contracts/src/rpg/runtime/character-builder/assembly/**',
        '@rpg/contracts/**/character-builder/preview/preview-adapter',
        '@rpg/contracts/rpg/runtime/character-builder/preview/preview-adapter*',
        '**/packages/contracts/**/character-builder/preview/preview-adapter*',
      ],
      message: characterBuilderContractsAssemblyImportMessage,
    },
  ],
}

const tableBuilderPreferredPublicAliasRestriction = buildPreferredPublicAliasBarrelRestriction({
  barrelAlias: tableBuilderBoundaries.barrelAlias,
  barrelAliasPatterns: tableBuilderBoundaries.barrelAliasPatterns,
  preferredAlias: tableBuilderUiBridgeAlias,
  message: tableBuilderPreferredUiBridgeMessage,
})

const tableBuilderLibPrivateDeepPatterns = [
  ...buildLibPrivateDeepImportPatterns(tableBuilderLibRoot, tableBuilderLibPrivateDeepMessage),
  ...buildLibPrivateDeepImportPatterns(tablesLibRoot, tablesLibPrivateDeepMessage),
  {
    group: [`${tableBuilderLibPublicAlias}/*`, `${tableBuilderLibPublicAlias}/*/**`],
    message: tableBuilderLibPrivateDeepMessage,
  },
  {
    group: [`${tablesLibPublicAlias}/*`, `${tablesLibPublicAlias}/*/**`],
    message: tablesLibPrivateDeepMessage,
  },
]

const dashboardSubsystemOutsideImportGuard = masterDetailBoundaries.buildConsumerImportGuard({
  files: dashboardMasterDetailShellImportGuard.files,
  ignores: [
    ...dashboardMasterDetailShellImportGuard.ignores,
    'src/features/content/classes/components/class-subclasses-tab.tsx',
    `${masterDetailBoundaries.root}/**`,
    `${characterBuilderBoundaries.root}/**`,
    `${tableBuilderBoundaries.root}/**`,
    characterFeatureIndexPath,
    characterBuilderCardRecipesGlob,
    tableBuilderUiBridgePath,
    tableBuilderDomainBridgePath,
    'src/features/character/**/*.{ts,tsx}',
    'src/features/campaign/**/*.{ts,tsx}',
    'src/features/content/**/*.{ts,tsx}',
    'src/**/*.lib.ts',
    `${tableBuilderLibRoot}/**`,
    `${tablesLibRoot}/**`,
  ],
  mergeRuleOptions: masterDetailShellImportOptions,
  externalDeepPatterns: [
    ...masterDetailBoundaries.externalDeepImportPatterns,
    ...characterBuilderBoundaries.externalDeepImportPatterns,
    ...tableBuilderBoundaries.externalDeepImportPatterns,
    ...tableBuilderLibPrivateDeepPatterns,
  ],
  extraRuleOptions: {
    paths: [
      {
        name: masterDetailBoundaries.barrelAlias,
        importNames: masterDetailNestedResourceBarrelImportNames,
        message: masterDetailNestedResourceBarrelMessage,
      },
      {
        name: characterBuilderBoundaries.barrelAlias,
        message: characterBuilderBarrelMessage,
      },
      ...characterBuilderContractsAssemblyImportRuleOptions.paths,
    ],
    patterns: [
      {
        group: [
          '**/nested-resource-master-detail-editor',
          '**/nested-resource-master-detail-editor.*',
        ],
        message: masterDetailNestedResourceBarrelMessage,
      },
      {
        group: [
          ...masterDetailBoundaries.barrelAliasPatterns,
          masterDetailBoundaries.subsystemGlob,
          `${masterDetailBoundaries.subsystemGlob}/index`,
          `${masterDetailBoundaries.subsystemGlob}/index.ts`,
        ],
        importNames: masterDetailNestedResourceBarrelImportNames,
        message: masterDetailNestedResourceBarrelMessage,
      },
      {
        group: characterBuilderBarrelPatternGroup,
        message: characterBuilderBarrelMessage,
      },
      ...characterBuilderContractsAssemblyImportRuleOptions.patterns,
    ],
  },
})

const subsystemOutsideRestrictedImportOptions =
  dashboardSubsystemOutsideImportGuard.rules['@typescript-eslint/no-restricted-imports'][1]

const contentTableBuilderBridgeRestrictedImportOptions = {
  paths: [
    {
      name: tableBuilderUiBridgeAlias,
      message: tableBuilderContentUiBridgeMessage,
    },
    {
      name: tableBuilderDomainBridgeAlias,
      message: tableBuilderContentDomainBridgeMessage,
    },
  ],
  patterns: [],
}

const tableBuilderDomainNoUiRestrictedImportOptions = {
  paths: [
    {
      name: tableBuilderUiBridgeAlias,
      message: tableBuilderDomainNoUiMessage,
    },
    {
      name: tableBuilderBoundaries.barrelAlias,
      message: tableBuilderDomainNoUiMessage,
    },
  ],
  patterns: tableBuilderBoundaries.barrelAliasPatterns.map((aliasPattern) => ({
    group: [aliasPattern],
    message: tableBuilderDomainNoUiMessage,
  })),
}

const dashboardCampaignSubsystemImportGuard = {
  files: ['src/features/campaign/**/*.{ts,tsx}'],
  ignores: ['**/*.{test,integration.test,stories}.{ts,tsx}'],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      mergeRestrictedImportOptions(
        subsystemOutsideRestrictedImportOptions,
        tableBuilderPreferredPublicAliasRestriction,
      ),
    ],
  },
}

const dashboardContentSubsystemImportGuard = {
  files: ['src/features/content/**/*.{ts,tsx}'],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/features/content/classes/components/class-subclasses-tab.tsx',
    'src/features/content/facing/structured-facing-host-panel.tsx',
    'src/features/content/primary-fields-host/structured-primary-fields-host-panel.tsx',
    `${tableBuilderBoundaries.root}/**`,
    `${tableBuilderLibRoot}/**`,
    `${tablesLibRoot}/**`,
    tableBuilderUiBridgePath,
    tableBuilderDomainBridgePath,
    `${masterDetailBoundaries.root}/**`,
  ],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      mergeRestrictedImportOptions(
        subsystemOutsideRestrictedImportOptions,
        contentTableBuilderBridgeRestrictedImportOptions,
        masterDetailAvailabilityVisibilityRestrictedImportOptions,
      ),
    ],
  },
}

const dashboardContentConsumerRestrictedImportOptions = mergeRestrictedImportOptions(
  mergeRestrictedImportOptions(
    subsystemOutsideRestrictedImportOptions,
    contentTableBuilderBridgeRestrictedImportOptions,
    masterDetailAvailabilityVisibilityRestrictedImportOptions,
  ),
  masterDetailAvailabilityDialogHostRestrictedImportOptions,
)

const dashboardMasterDetailAvailabilityDialogHostImportGuard = {
  files: dashboardContentSubsystemImportGuard.files,
  ignores: [
    ...dashboardContentSubsystemImportGuard.ignores,
    'src/features/content/lib/master-detail/embedded/use-embedded-master-detail-rows.ts',
    'src/features/content/lib/master-detail/availability/master-detail-availability-dialog-host.types.ts',
  ],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      dashboardContentConsumerRestrictedImportOptions,
    ],
  },
}

const masterDetailDomainImportRuleOptions =
  dashboardMasterDetailDomainImportGuard.rules['@typescript-eslint/no-restricted-imports'][1]

const dashboardMasterDetailInsiderAvailabilityDialogHostImportGuard = {
  files: [`${masterDetailBoundaries.root}/**/*.{ts,tsx}`],
  ignores: [
    ...dashboardMasterDetailDomainImportGuard.ignores,
    'src/features/content/lib/master-detail/embedded/use-embedded-master-detail-rows.ts',
    'src/features/content/lib/master-detail/availability/master-detail-availability-dialog-host.types.ts',
  ],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      mergeRestrictedImportOptions(
        masterDetailDomainImportRuleOptions,
        masterDetailAvailabilityDialogHostRestrictedImportOptions,
      ),
    ],
  },
}

const dashboardDomainLibSubsystemImportGuard = {
  files: ['src/**/*.lib.ts'],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    `${tableBuilderBoundaries.root}/**`,
    tableBuilderUiBridgePath,
    tableBuilderDomainBridgePath,
    `${tableBuilderLibRoot}/**`,
    `${tablesLibRoot}/**`,
  ],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      mergeRestrictedImportOptions(
        subsystemOutsideRestrictedImportOptions,
        tableBuilderDomainNoUiRestrictedImportOptions,
      ),
    ],
  },
}

const dashboardCharacterBuilderShellStepWiringGuard = {
  files: characterBuilderShellStepWiringFiles,
  ignores: characterBuilderShellStepWiringIgnores,
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: "JSXAttribute[name.name='onDraftChange']",
        message: characterBuilderGenericDraftPatchCallbackMessage,
      },
      {
        selector: "JSXAttribute[name.name='commitDraftEdit']",
        message: characterBuilderGenericDraftPatchCallbackMessage,
      },
      {
        selector: "JSXAttribute[name.name='onGraphChange']",
        message: characterBuilderParallelGraphCallbackMessage,
      },
      {
        selector: "TSPropertySignature[key.name='onDraftChange']",
        message: characterBuilderGenericDraftPatchCallbackMessage,
      },
      {
        selector: "TSPropertySignature[key.name='commitDraftEdit']",
        message: characterBuilderGenericDraftPatchCallbackMessage,
      },
      {
        selector: "TSPropertySignature[key.name='onGraphChange']",
        message: characterBuilderParallelGraphCallbackMessage,
      },
    ],
  },
}

const dashboardCharacterBuilderFeatureInternalImportGuard =
  characterBuilderBoundaries.buildConsumerImportGuard({
    files: ['src/features/character/**/*.{ts,tsx}'],
    ignores: [
      `${characterBuilderBoundaries.root}/**`,
      characterFeatureIndexPath,
      characterBuilderCardRecipesGlob,
    ],
    extraRuleOptions: {
      paths: [
        {
          name: characterBuilderBoundaries.barrelAlias,
          message: characterBuilderBarrelMessage,
        },
        ...characterBuilderContractsAssemblyImportRuleOptions.paths,
      ],
      patterns: [
        {
          group: characterBuilderBarrelPatternGroup,
          message: characterBuilderBarrelMessage,
        },
        ...characterBuilderContractsAssemblyImportRuleOptions.patterns,
      ],
    },
  })

const dashboardCharacterBuilderCardRecipesImportGuard =
  characterBuilderBoundaries.buildConsumerImportGuard({
    files: ['src/stories/card-recipes/**/*.{ts,tsx}'],
    externalDeepPatterns: characterBuilderBoundaries.externalDeepImportPatternsExcludingFamilies([
      'steps',
    ]),
  })

const dashboardCharacterBuilderInsiderImportGuard =
  characterBuilderBoundaries.buildInsiderImportGuard()

const characterBuilderFeatureInternalRestrictedImportOptions =
  dashboardCharacterBuilderFeatureInternalImportGuard.rules[
    '@typescript-eslint/no-restricted-imports'
  ][1]

const characterBuilderInsiderRestrictedImportOptions =
  dashboardCharacterBuilderInsiderImportGuard.rules['@typescript-eslint/no-restricted-imports'][1]

const dashboardCharacterBuilderStepMutationBypassGuard = {
  files: characterBuilderStepMutationSurfaceFiles,
  ignores: characterBuilderStepMutationSurfaceIgnores,
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      mergeRestrictedImportOptions(
        characterBuilderFeatureInternalRestrictedImportOptions,
        characterBuilderInsiderRestrictedImportOptions,
        characterBuilderStepMutationImportRestrictions[1],
      ),
    ],
    'no-restricted-syntax': characterBuilderStepMutationSyntaxRestrictions,
  },
}

const dashboardCharacterBuilderFeatureIndexReexporterGuard = buildBarrelReexporterGuard({
  files: [characterFeatureIndexPath],
  deepBanPatterns: characterBuilderBoundaries.externalDeepImportPatterns,
})

const dashboardTableBuilderLibInsiderImportGuard = {
  files: [`${tableBuilderLibRoot}/**/*.{ts,tsx}`, `${tablesLibRoot}/**/*.{ts,tsx}`],
  ignores: ['**/*.{test,integration.test,stories}.{ts,tsx}'],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: tableBuilderBoundaries.barrelAlias,
            message: tableBuilderLibNoUiMessage,
          },
        ],
        patterns: [
          ...tableBuilderBoundaries.externalDeepImportPatterns,
          {
            group: [
              ...tableBuilderBoundaries.barrelAliasPatterns,
              tableBuilderBoundaries.subsystemGlob,
              `${tableBuilderBoundaries.subsystemGlob}/index`,
              `${tableBuilderBoundaries.subsystemGlob}/index.ts`,
            ],
            message: tableBuilderLibNoUiMessage,
          },
        ],
      },
    ],
  },
}

const dashboardTableBuilderUiBridgeReexporterGuard = buildBarrelReexporterGuard({
  files: [tableBuilderUiBridgePath],
  deepBanPatterns: tableBuilderBoundaries.externalDeepImportPatterns,
})

const dashboardTableBuilderDomainBridgeReexporterGuard = buildBarrelReexporterGuard({
  files: [tableBuilderDomainBridgePath],
  deepBanPatterns: [
    ...tableBuilderBoundaries.externalDeepImportPatterns,
    ...tableBuilderLibPrivateDeepPatterns,
  ],
  extraRuleOptions: {
    paths: [
      {
        name: tableBuilderUiBridgeAlias,
        message: tableBuilderDomainNoUiMessage,
      },
      {
        name: tableBuilderBoundaries.barrelAlias,
        message: tableBuilderDomainNoUiMessage,
      },
    ],
    patterns: [
      {
        group: [
          ...tableBuilderBoundaries.barrelAliasPatterns,
          tableBuilderBoundaries.subsystemGlob,
          `${tableBuilderBoundaries.subsystemGlob}/index`,
          `${tableBuilderBoundaries.subsystemGlob}/index.ts`,
        ],
        message: tableBuilderDomainNoUiMessage,
      },
    ],
  },
})

const dashboardTableBuilderInsiderImportGuard = tableBuilderBoundaries.buildInsiderImportGuard()

const dashboardTraitPipelineImportGuard = {
  files: ['src/**/*.{ts,tsx}'],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/features/content/facing/domains/trait/**',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/contracts',
            importNames: ['formatLegendaryResistanceStatBlockTitle'],
            message:
              'Legendary Resistance headings are composed in trait facing adapters — do not call the heading helper directly.',
          },
        ],
        patterns: [
          {
            group: ['**/format-legendary-resistance*'],
            message:
              'Do not deep-import formatLegendaryResistanceStatBlockTitle in dashboard feature code.',
          },
        ],
      },
    ],
  },
}

const dashboardTraitComposerFormFieldImportGuard = {
  files: [
    'src/**/*-form-fields.ts',
    'src/**/lib/**/*-form-fields.ts',
    'src/features/content/lib/creature-traits/**/*.{ts,tsx}',
  ],
  ignores: ['**/*.{test,integration.test,stories}.{ts,tsx}', 'src/features/content/facing/**'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/contracts',
            importNames: [
              'formatLegendaryResistanceStatBlockTitle',
              'resolveTraitDisplayName',
              'resolveTraitFacing',
              'renderTraitFacingBlocksHtml',
            ],
            message:
              'Trait form modules use the field assembler and facing host — not the composer or heading helper.',
          },
        ],
        patterns: [
          {
            group: ['**/format-legendary-resistance*', '**/trait-facing*'],
            message:
              'Trait form modules must not deep-import trait facing composers or heading helpers.',
          },
        ],
      },
    ],
  },
}

const dashboardContentFeatureIndexFacingProducerGuard = {
  files: ['src/features/content/index.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/contracts',
            importNames: [
              'resolveTraitFacing',
              'resolveActionStatBlockRulesFacing',
              'resolveGrantRulesProse',
            ],
            message:
              'Runtime facing producers stay on domain adapters — do not re-export them from the content feature barrel.',
          },
        ],
        patterns: [
          {
            group: [
              '@rpg/contracts/runtime',
              '@rpg/contracts/rpg/runtime',
              '**/resolve-trait-facing',
              '**/resolve-action-stat-block-rules-facing',
              '**/resolve-grant-rules-prose',
            ],
            message:
              'Runtime facing producers stay on domain adapters — do not re-export them from the content feature barrel.',
          },
        ],
      },
    ],
  },
}

const dashboardMonsterAcquisitionSectionKindsGuard = {
  files: ['src/features/content/monsters/lib/actions/acquisition/**/*.{ts,tsx}'],
  ignores: ['**/*.{test,integration.test,stories}.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/contracts',
            importNames: ['MONSTER_SECTION_KINDS'],
            message:
              'Use monsterSectionAllowsKind for menu and placement eligibility. MONSTER_SECTION_KINDS is schema-derived tuple metadata.',
          },
        ],
        patterns: [
          {
            group: ['@rpg/contracts/src/rpg/content/monster/**'],
            message:
              'Acquisition modules must import monster contracts through @rpg/contracts, not deep package paths.',
          },
          {
            group: ['**/section-tuples', '**/section-tuples.ts', '**/action/section-tuples*'],
            message:
              'Acquisition modules must use monsterSectionAllowsKind and eligibility helpers, not section schema tuples.',
          },
        ],
      },
    ],
  },
}

// Flat config replaces rule options. Preserve earlier restrictions in the
// acquisition directories, including any form-field modules nested there.
const monsterAcquisitionImportOptions =
  dashboardMonsterAcquisitionSectionKindsGuard.rules['no-restricted-imports'][1]
const traitPipelineImportOptions =
  dashboardTraitPipelineImportGuard.rules['no-restricted-imports'][1]
const traitFormFieldImportOptions =
  dashboardTraitComposerFormFieldImportGuard.rules['no-restricted-imports'][1]

const domainAcquisitionPresentationRestrictedImportOptions = {
  paths: [
    {
      name: '@rpg/ui',
      importNames: ['ButtonDropdownItem', 'ButtonDropdownGroup'],
      message:
        'Domain acquisition builders return AcquisitionMenuOption contracts; map to dropdown rows only at the master-detail list adapter or non-MD slot chrome.',
    },
    {
      name: '@/features/content/components/master-detail',
      importNames: ['MasterDetailAcquisition'],
      message:
        'Domain acquisition modules use AcquisitionMenuDescriptor from lib/acquisition, not list-panel presentation types.',
    },
  ],
  patterns: [
    {
      group: ['**/master-detail-acquisition-config.types'],
      message:
        'MasterDetailAcquisitionConfig was removed; use AcquisitionMenuDescriptor plus adaptMasterDetailAcquisition at the list boundary.',
    },
  ],
}

// Flat config replaces `no-restricted-imports` per matching block — exclude form-field
// modules so trait composer bans win; merge trait pipeline bans for other lib paths.
const dashboardDomainAcquisitionPresentationImportGuard = {
  files: [
    'src/features/content/classes/lib/**/*.{ts,tsx}',
    'src/features/content/species/lib/**/*.{ts,tsx}',
    'src/features/content/monsters/lib/**/*.{ts,tsx}',
  ],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    '**/*-form-fields.ts',
    'src/features/content/monsters/lib/actions/acquisition/**/*.{ts,tsx}',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      mergeRestrictedImportOptions(
        traitPipelineImportOptions,
        domainAcquisitionPresentationRestrictedImportOptions,
      ),
    ],
  },
}

const dashboardMonsterAcquisitionImportGuards = [
  {
    ...dashboardMonsterAcquisitionSectionKindsGuard,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...traitPipelineImportOptions.paths,
            ...monsterAcquisitionImportOptions.paths,
            {
              name: '@rpg/ui',
              importNames: ['ButtonDropdownItem', 'ButtonDropdownGroup'],
              message:
                'Domain acquisition builders return AcquisitionMenuOption contracts; map to dropdown rows only at the master-detail list adapter or non-MD slot chrome.',
            },
          ],
          patterns: [
            ...traitPipelineImportOptions.patterns,
            ...monsterAcquisitionImportOptions.patterns,
            {
              group: ['**/master-detail-acquisition-config.types'],
              message:
                'MasterDetailAcquisitionConfig was removed; use AcquisitionMenuDescriptor plus adaptMasterDetailAcquisition at the list boundary.',
            },
          ],
        },
      ],
    },
  },
  {
    ...dashboardMonsterAcquisitionSectionKindsGuard,
    files: dashboardMonsterAcquisitionSectionKindsGuard.files.flatMap((acquisitionGlob) =>
      dashboardTraitComposerFormFieldImportGuard.files.map((formFieldGlob) => [
        acquisitionGlob,
        formFieldGlob,
      ]),
    ),
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...traitFormFieldImportOptions.paths, ...monsterAcquisitionImportOptions.paths],
          patterns: [
            ...traitFormFieldImportOptions.patterns,
            ...monsterAcquisitionImportOptions.patterns,
          ],
        },
      ],
    },
  },
]

const dashboardResolvedDisplayNameConstructorGuard = {
  files: ['src/features/**/*.{ts,tsx}'],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/features/content/facing/content-row-identity.types.ts',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/contracts',
            importNames: ['resolvedDisplayName'],
            message:
              'Construct display identity through content-row-identity adapters or contracts naming helpers — not resolvedDisplayName() in feature code.',
          },
        ],
      },
    ],
    'no-restricted-syntax': [
      'error',
      {
        selector: "CallExpression[callee.name='resolvedDisplayName']",
        message:
          'Construct display identity through content-row-identity adapters or contracts naming helpers — not resolvedDisplayName() in feature code.',
      },
    ],
  },
}

const dashboardSystemRulesetLiteralGuard = {
  files: ['src/**/*.{ts,tsx}'],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    '**/fixtures/**',
    '**/*.fixtures.ts',
    '**/*.fixtures.tsx',
  ],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: "Literal[value='srd-cc-5.2.1']",
        message:
          'Import DEFAULT_SYSTEM_RULESET_ID from @rpg/contracts for the system default identity — do not inline the ruleset literal in production code.',
      },
    ],
  },
}

const dashboardAbilityPreviewImportGuard = {
  files: [
    'src/lib/forms/project-ability-preview.ts',
    'src/features/content/lib/forms/mechanics/save-authoring/ability-reference/ability-reference-select-field.tsx',
    'src/features/content/lib/forms/mechanics/save-authoring/ability-reference/ability-reference-select-options.ts',
    'src/features/content/lib/forms/mechanics/save-authoring/ability-reference/use-ability-preview-context.ts',
    'src/features/content/lib/forms/mechanics/save-authoring/ability-reference/ability-preview-incomplete-hint.ts',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['**/features/content/monsters/**'],
            message: 'Shared ability preview modules must not import the monsters feature.',
          },
        ],
      },
    ],
  },
}

const dashboardMonsterAbilityPreviewDeprecationImportGuard = {
  files: ['src/features/**/*.{ts,tsx}', 'src/lib/**/*.{ts,tsx}'],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/features/content/lib/forms/mechanics/save-authoring/ability-reference/ability-reference-select-options.ts',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['**/monster-casting-ability-options'],
            importNames: [
              'monsterAttackAbilitySelectOptions',
              'abilityAttackTrailingForAbility',
              'spellAttackTrailingForAbility',
              'spellSaveDcTrailingForAbility',
            ],
            message:
              'Use projectAbilityPreviewOptions and projectAbilityPreviewTrailing from @/lib/forms/project-ability-preview.',
          },
        ],
      },
    ],
  },
}

const dashboardAbilityPreviewTrailingSyntaxGuard = {
  files: [
    'src/features/content/monsters/lib/actions/spell/**/*.{ts,tsx}',
    'src/features/content/lib/forms/mechanics/save-authoring/save-ability-field.ts',
    'src/features/content/lib/forms/mechanics/save-authoring/ability-reference/ability-reference-select-field.tsx',
    'src/features/content/lib/forms/mechanics/save-authoring/ability-reference/ability-reference-select-options.ts',
  ],
  ignores: [
    '**/*.{test,integration.test,stories}.{ts,tsx}',
    'src/lib/forms/project-ability-preview.ts',
  ],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: 'TemplateElement[value.raw=/ to hit$/]',
        message:
          'Build attack preview trailing via projectAbilityPreviewTrailing in project-ability-preview.ts.',
      },
      {
        selector: 'TemplateElement[value.raw=/^DC /]',
        message:
          'Build save DC preview trailing via projectAbilityPreviewTrailing in project-ability-preview.ts.',
      },
    ],
  },
}

const dashboardResolutionEffectLibraryIdMintGuard = {
  files: ['src/features/content/spells/resolution/lib/effects/**/*.{ts,tsx}'],
  ignores: ['**/*.{test,integration.test,stories}.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector:
          "CallExpression[callee.type='MemberExpression'][callee.object.name='crypto'][callee.property.name='randomUUID']",
        message:
          'Use nextResolutionEffectId from @rpg/contracts for resolution effect library ids.',
      },
    ],
  },
}

const dashboardAuthApiContractsImportGuard = {
  files: ['src/features/auth/api/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@rpg/contracts',
            message:
              'Import @rpg/contracts/vocab, /shared, /runtime, /content, or another subpath. A root import invalidates this module on every contracts save.',
          },
          {
            name: '@rpg/ui',
            importNames: ['Sheet'],
            message:
              'Use DrawerShell (or CatalogPickerSheet / BuilderOptionDetailsSheet). Raw Sheet chrome is reserved for DrawerShell. See apps/dashboard/docs/drawer-shell.md.',
          },
        ],
        patterns: [
          {
            group: ['**/control-action.variants', '@rpg/ui/**/control-action*'],
            message:
              'Use Button, iconGhostControlVariants, or shared primitives — not internal control-action geometry.',
          },
        ],
      },
    ],
  },
}

// RTL integration harnesses capture submit/form handles during render; React Compiler
// immutability/globals rules conflict with that established pattern in tests only.
const dashboardReactCompilerTestHarnessGuard = {
  files: ['**/*.{test,integration.test}.{ts,tsx}'],
  rules: {
    'react-hooks/immutability': 'off',
    'react-hooks/globals': 'off',
    'react-hooks/refs': 'off',
    'react-hooks/static-components': 'off',
  },
}

export default [
  ...react,
  dashboardReactCompilerTestHarnessGuard,
  ...storybook.configs['flat/recommended'],
  buildingArchetypeAppQuarantine,
  dashboardSourceExcerptImportGuard,
  dashboardDatatableFilterRegionImportGuard,
  dashboardStorybookRouterRule,
  dashboardEntitySurfaceImportGuard,
  dashboardSheetImportGuard,
  dashboardEntityCatalogPickerImportGuard,
  dashboardPickerActionRowGuard,
  dashboardSemanticStyleLayerGuards,
  dashboardDragHandleGuard,
  dashboardFormFieldGuards,
  dashboardContentPickerPolicyGuards,
  dashboardContentCharacterPickerChromeGuard,
  dashboardCharacterBuilderPlayActorGuard,
  dashboardFastRefreshGuard,
  dashboardShellContractsImportGuard,
  dashboardAbilityPreviewImportGuard,
  dashboardMonsterAbilityPreviewDeprecationImportGuard,
  dashboardAbilityPreviewTrailingSyntaxGuard,
  dashboardAuthApiContractsImportGuard,
  dashboardSystemRulesetLiteralGuard,
  dashboardResolutionEffectLibraryIdMintGuard,
  dashboardResolvedDisplayNameConstructorGuard,
  {
    ...dashboardFormSlotGuards,
    rules: {
      'no-restricted-syntax': [
        ...dashboardSystemRulesetLiteralGuard.rules['no-restricted-syntax'],
        ...dashboardFormSlotGuards.rules['no-restricted-syntax'].slice(1),
      ],
    },
  },
  dashboardFacingPresentationImportGuard,
  dashboardMasterDetailShellImportGuard,
  dashboardSubsystemOutsideImportGuard,
  dashboardCampaignSubsystemImportGuard,
  dashboardContentSubsystemImportGuard,
  dashboardMasterDetailDomainImportGuard,
  dashboardMasterDetailAvailabilityDialogHostImportGuard,
  dashboardMasterDetailInsiderAvailabilityDialogHostImportGuard,
  dashboardMasterDetailAvailabilityVisibilitySyntaxGuard,
  dashboardCharacterBuilderShellStepWiringGuard,
  dashboardCharacterBuilderFeatureInternalImportGuard,
  dashboardCharacterBuilderCardRecipesImportGuard,
  dashboardCharacterBuilderInsiderImportGuard,
  dashboardCharacterBuilderStepMutationBypassGuard,
  dashboardCharacterBuilderFeatureIndexReexporterGuard,
  dashboardTableBuilderLibInsiderImportGuard,
  dashboardTableBuilderUiBridgeReexporterGuard,
  dashboardTableBuilderDomainBridgeReexporterGuard,
  dashboardTableBuilderInsiderImportGuard,
  dashboardTraitPipelineImportGuard,
  dashboardTraitComposerFormFieldImportGuard,
  dashboardContentFeatureIndexFacingProducerGuard,
  ...dashboardMonsterAcquisitionImportGuards,
  dashboardDomainAcquisitionPresentationImportGuard,
  dashboardDomainLibSubsystemImportGuard,
  ...clientSafetyGuards,
  dashboardFormSlotGuards,
]
