import {
  createEquipmentCatalogContext,
  createSpellCatalogContext,
  type GrantRulesProseContext,
} from '@rpg/contracts'

import { equipmentReferenceScopeFromContentFormCtx } from '@/lib/content-form-equipment-reference-scope.lib'

import type { ContentFormCtx } from '../lib/forms/registry/content-form-registry'

export function grantRulesProseContextFromForm(ctx: ContentFormCtx): GrantRulesProseContext {
  const scope = equipmentReferenceScopeFromContentFormCtx(ctx)
  return {
    resolveSkillName: (id) => ctx.skillCatalogBySlug?.get(id)?.name,
    spellCatalog: createSpellCatalogContext({
      status: ctx.spellCatalogStatus ?? 'pending',
      spellsById: ctx.spellCatalogById,
    }),
    equipmentReferences: scope
      ? {
          scope,
          catalog: createEquipmentCatalogContext({
            status: ctx.equipmentCatalogStatus ?? 'pending',
            scope,
            equipmentById: ctx.equipmentCatalogById,
          }),
        }
      : undefined,
  }
}
