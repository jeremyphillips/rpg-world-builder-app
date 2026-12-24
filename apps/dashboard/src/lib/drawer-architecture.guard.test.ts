import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const REPO_ROOT = join(__dirname, '../../../..')
const DASHBOARD_ROOT = join(REPO_ROOT, 'apps/dashboard')
const DOCS_ROOT = join(DASHBOARD_ROOT, 'docs')
const CONTENT_ROOT = join(DASHBOARD_ROOT, 'src/features/content')

const DRAWER_ARCHITECTURE_DOC = join(DOCS_ROOT, 'drawer-architecture.md')

const PRODUCTION_DRAWER_SURFACES: readonly { label: string; path: string }[] = [
  {
    label: 'EquipmentPickerDrawer',
    path: 'apps/dashboard/src/features/character/components/equipment/picker/drawer/equipment-picker-drawer.tsx',
  },
  {
    label: 'EquipmentInstanceEditorDrawer',
    path: 'apps/dashboard/src/features/content/equipment/components/instance-editor/equipment-instance-editor-drawer.tsx',
  },
  {
    label: 'SpellPickerDrawer',
    path: 'apps/dashboard/src/features/character/components/spells/picker/spell-picker-drawer.tsx',
  },
  {
    label: 'FeatPickerDrawer',
    path: 'apps/dashboard/src/features/character/components/builder/steps/feats/feat-picker-drawer.tsx',
  },
  {
    label: 'MonsterSpellPickerDrawer',
    path: 'apps/dashboard/src/features/content/monsters/components/form/spells/spell-picker-drawer.tsx',
  },
  {
    label: 'ProficiencyPickerDrawer',
    path: 'apps/dashboard/src/features/character/components/proficiencies/picker/proficiency-picker-drawer.tsx',
  },
  {
    label: 'OrganizationPickerDrawer',
    path: 'apps/dashboard/src/features/character/components/connections/picker/organization-picker-drawer.tsx',
  },
  {
    label: 'CharacterPickerDrawer',
    path: 'apps/dashboard/src/features/character/components/connections/picker/character-picker-drawer.tsx',
  },
  {
    label: 'PersonRelationshipAddDrawer',
    path: 'apps/dashboard/src/features/character/components/connections/picker/person-relationship-add-drawer.tsx',
  },
  {
    label: 'LocationRelationshipAddDrawer',
    path: 'apps/dashboard/src/features/character/components/connections/picker/location-relationship-add-drawer.tsx',
  },
  {
    label: 'ConnectionsStepDrawers',
    path: 'apps/dashboard/src/features/character/components/builder/steps/connections/connections-step-drawers.tsx',
  },
  {
    label: 'OrganizationMemberPickerDrawer',
    path: 'apps/dashboard/src/features/content/organizations/components/members/organization-member-picker-drawer.tsx',
  },
  {
    label: 'OrgLocationConnectionLinkDrawer',
    path: 'apps/dashboard/src/features/content/organizations/components/location-connections/organization-location-connection-link-drawer.tsx',
  },
  {
    label: 'LocationInversePeopleConnLinkDrawer',
    path: 'apps/dashboard/src/features/content/locations/components/connected-parties/location-inverse-people-connection-link-drawer.tsx',
  },
  {
    label: 'LocationInverseOrgConnLinkDrawer',
    path: 'apps/dashboard/src/features/content/locations/components/connected-parties/location-inverse-organization-connection-link-drawer.tsx',
  },
  {
    label: 'LocationInverseCharacterConnLinkDrawer',
    path: 'apps/dashboard/src/features/content/locations/components/connected-parties/location-inverse-character-connection-link-drawer.tsx',
  },
  {
    label: 'LocationParentReplacementDrawer',
    path: 'apps/dashboard/src/features/content/locations/components/hierarchy/location-parent-replacement-drawer.tsx',
  },
  {
    label: 'VocabularyEntrySheet',
    path: 'apps/dashboard/src/features/game-terms/components/vocabulary-entry-sheet.tsx',
  },
  {
    label: 'EditOrganizationMembershipDrawer',
    path: 'apps/dashboard/src/features/character/components/connections/edit-organization-membership-drawer.tsx',
  },
  {
    label: 'OrganizationMembersDetailDrawers',
    path: 'apps/dashboard/src/features/content/organizations/components/members/organization-members-detail-drawers.tsx',
  },
  {
    label: 'LocationConnectedPartiesDrawers',
    path: 'apps/dashboard/src/features/content/locations/components/connected-parties/location-connected-parties-drawers.tsx',
  },
  {
    label: 'CharacterOrganizationMembershipDrawers',
    path: 'apps/dashboard/src/features/character/components/detail/memberships/character-organization-membership-drawers.tsx',
  },
  {
    label: 'DrawerShell',
    path: 'apps/dashboard/src/components/drawer/drawer-shell.tsx',
  },
  {
    label: 'CatalogEntityPickerSheet',
    path: 'apps/dashboard/src/features/content/lib/entity/surfaces/catalog/catalog-entity-picker-sheet.tsx',
  },
  {
    label: 'ContentFormDrawer',
    path: 'apps/dashboard/src/features/content/lib/forms/shells/host/content-form-drawer.tsx',
  },
  {
    label: 'CampaignChangesDrawer',
    path: 'apps/dashboard/src/features/content/lib/customization/components/campaign-changes-drawer.tsx',
  },
  {
    label: 'BuilderOptionDetailsSheet',
    path: 'packages/ui/src/components/dialog/sheet/builder-option-details-sheet.client.tsx',
  },
]

/** Internal fragments that match the drawer filename walk but are not product surfaces. */
const DRAWER_INVENTORY_ALLOWLIST: readonly { path: string; reason: string }[] = [
  {
    path: 'apps/dashboard/src/features/content/lib/relationship/drawer/relationship-drawer-subject-field.tsx',
    reason: 'Labeled subject fragment rendered inside a drawer, not a surface.',
  },
  {
    path: 'apps/dashboard/src/features/content/lib/entity/surfaces/drawer/drawer-entity-block.tsx',
    reason: 'Entity block rendered inside drawer bodies, not a surface.',
  },
  {
    path: 'apps/dashboard/src/features/content/lib/entity/surfaces/drawer/drawer-entity-context.tsx',
    reason: 'Drawer entity identity context provider, not a surface.',
  },
  {
    path: 'apps/dashboard/src/features/content/lib/relationship/drawer/drawer-context.tsx',
    reason: 'Drawer context provider, not a surface.',
  },
  {
    path: 'apps/dashboard/src/features/content/lib/relationship/drawer/drawer-decision-summary.tsx',
    reason: 'Decision summary fragment inside relationship drawers, not a surface.',
  },
  {
    path: 'apps/dashboard/src/features/content/lib/customization/components/campaign-changes-drawer-section.tsx',
    reason: 'Collapsible section body inside campaign changes drawers, not a surface.',
  },
  {
    path: 'apps/dashboard/src/features/content/lib/customization/content-customization-drawer-host.tsx',
    reason: 'Mounts CampaignChangesDrawer from form shell context, not a standalone surface.',
  },
]

const CHARACTER_PICKER_CHROME_IMPORT_FORBIDDEN = [
  /from ['"]@\/features\/character\/components\/picker\//,
  /from ['"][^'"]*features\/character\/components\/picker\//,
  /import\(['"]@\/features\/character\/components\/picker\//,
] as const

function walkSourceFiles(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    const stat = statSync(path)
    if (stat.isDirectory()) {
      if (entry === 'node_modules' || entry === 'dist') continue
      walkSourceFiles(path, files)
      continue
    }
    if (/\.(ts|tsx)$/.test(entry) && !/\.(test|stories|integration\.test)\.tsx?$/.test(entry)) {
      files.push(path)
    }
  }
  return files
}

function resolveDocLink(linkTarget: string): string {
  return join(DOCS_ROOT, linkTarget)
}

describe('drawer architecture guard', () => {
  it('keeps drawer-architecture.md canonical links resolvable', () => {
    const source = readFileSync(DRAWER_ARCHITECTURE_DOC, 'utf8')
    const links = [...source.matchAll(/\]\((\.\.?\/[^)]+)\)/g)].map((match) => match[1]!)

    expect(links.length).toBeGreaterThan(0)

    for (const link of links) {
      const resolved = resolveDocLink(link)
      expect(statSync(resolved).isFile(), `${link} must resolve to a file`).toBe(true)
    }
  })

  it('lists every production drawer surface in the inventory appendix', () => {
    const source = readFileSync(DRAWER_ARCHITECTURE_DOC, 'utf8')

    for (const surface of PRODUCTION_DRAWER_SURFACES) {
      expect(source, `${surface.label} must appear in drawer-architecture.md`).toContain(
        surface.label,
      )
      expect(statSync(join(REPO_ROOT, surface.path)).isFile(), surface.path).toBe(true)
    }
  })

  it('forbids content imports of character picker chrome (promoted to @rpg/ui)', () => {
    for (const path of walkSourceFiles(CONTENT_ROOT)) {
      const source = readFileSync(path, 'utf8')
      const relativePath = relative(REPO_ROOT, path)

      for (const pattern of CHARACTER_PICKER_CHROME_IMPORT_FORBIDDEN) {
        expect(source, `${relativePath} must not import character/components/picker`).not.toMatch(
          pattern,
        )
      }
    }
  })

  it('classifies every production drawer file', () => {
    const dashboardSrc = join(DASHBOARD_ROOT, 'src')
    const registered = new Set(PRODUCTION_DRAWER_SURFACES.map((surface) => surface.path))
    const allowed = new Set(DRAWER_INVENTORY_ALLOWLIST.map((entry) => entry.path))

    for (const path of walkSourceFiles(dashboardSrc)) {
      const fileName = path.split('/').pop() ?? ''
      if (!fileName.endsWith('.tsx') || !fileName.includes('drawer')) continue

      const relativePath = relative(REPO_ROOT, path)
      if (registered.has(relativePath) || allowed.has(relativePath)) continue

      expect.fail(
        `Unclassified production drawer:\n${relativePath}\n\nAdd it to PRODUCTION_DRAWER_SURFACES or the documented internal/exception allowlist.`,
      )
    }
  })

  it('does not introduce a second wrapper over CatalogEntityPickerSheet', () => {
    const catalogEntityPickerSheetPath = join(
      REPO_ROOT,
      'apps/dashboard/src/features/content/lib/entity/surfaces/catalog/catalog-entity-picker-sheet.tsx',
    )
    const source = readFileSync(catalogEntityPickerSheetPath, 'utf8')

    expect(source).toMatch(/export function CatalogEntityPickerSheet/)
    expect(source).not.toMatch(/CatalogEntityPickerSheetWrapper|EntityPickerDrawerShell/)
  })
})
