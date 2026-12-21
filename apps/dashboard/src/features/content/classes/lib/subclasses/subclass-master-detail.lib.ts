import type { CatalogLayer, ResolvedSubclass } from '@rpg/contracts'

import type { MasterDetailEditorIdentity } from '../../../lib/master-detail/metadata/master-detail-editor-identity.types'
import type { MasterDetailItemMeta } from '../../../lib/master-detail/metadata/master-detail-item-meta'
import { resolveNestedResourceAvailabilityCapability } from '../../../lib/master-detail/availability/resolve-master-detail-availability-capability'
import {
  resolveSubclassParentCampaignAccess,
  type SubclassAvailabilityControl,
} from './subclass-campaign-access.lib'
import type { MasterDetailAvailabilityPresentation } from '../../../lib/master-detail/collection-availability/master-detail-availability.types'
import {
  isDraftSubclassId,
  isSubclassDeletable,
  UNNAMED_SUBCLASS_LABEL,
} from './subclass-editor-constants'
import type { SubclassFormValues } from './subclass-form-fields'
import type { SubclassListItem } from './subclass-editor-state'

export function subclassMasterDetailMeta(
  subclassId: string,
  source: CatalogLayer | 'unsaved',
  _modified: boolean,
): MasterDetailItemMeta {
  return {
    provenance: source === 'system' ? 'system' : 'homebrew',
    persistence: source === 'unsaved' || isDraftSubclassId(subclassId) ? 'new' : 'persisted',
  }
}

function resolveSubclassSelectionSource(
  selectedId: string,
  selectedEntity: ResolvedSubclass | undefined,
): CatalogLayer {
  if (selectedEntity?.catalogLayer) return selectedEntity.catalogLayer
  return isDraftSubclassId(selectedId) ? 'homebrew' : 'system'
}

function resolveSubclassDisplayName(
  selectedValues: SubclassFormValues,
  selectedListItem: SubclassListItem,
): string {
  const trimmedName = selectedValues.name?.trim()
  if (trimmedName) return trimmedName
  const listName = selectedListItem.name?.trim()
  if (listName && listName !== UNNAMED_SUBCLASS_LABEL) return listName
  return UNNAMED_SUBCLASS_LABEL
}

export function buildSubclassSelectedIdentity({
  selectedId,
  selectedValues,
  selectedListItem,
  selectedEntity,
  selectedAvailability,
  modifiedIds,
  availabilityControl,
}: {
  selectedId: string | null
  selectedValues: SubclassFormValues | null
  selectedListItem: SubclassListItem | undefined
  selectedEntity: ResolvedSubclass | undefined
  selectedAvailability: MasterDetailAvailabilityPresentation | undefined
  modifiedIds: ReadonlySet<string>
  availabilityControl?: SubclassAvailabilityControl | null
}): MasterDetailEditorIdentity | undefined {
  if (!selectedId || !selectedValues || !selectedAvailability || !selectedListItem) {
    return undefined
  }

  const source = resolveSubclassSelectionSource(selectedId, selectedEntity)

  return {
    title: resolveSubclassDisplayName(selectedValues, selectedListItem),
    meta: subclassMasterDetailMeta(
      selectedId,
      selectedListItem.catalogLayer,
      modifiedIds.has(selectedId),
    ),
    ...(!selectedListItem.overlayResolveFailure && {
      inlineTitle: {
        field: 'name',
        mode: 'authored',
        fallback: UNNAMED_SUBCLASS_LABEL,
        placeholder: 'Enter a subclass name',
        initialEdit: isDraftSubclassId(selectedId) && !selectedValues.name.trim(),
      },
    }),
    deletable: isSubclassDeletable(source, selectedId),
    availabilityCapability: resolveNestedResourceAvailabilityCapability({
      presentation: selectedAvailability,
      openAccessDialog: availabilityControl?.openAccessDialog,
      openAccessDialogForEnable: availabilityControl?.openAccessDialogForEnable,
      parentAccess: availabilityControl ? resolveSubclassParentCampaignAccess() : undefined,
      getRowValues: availabilityControl?.getCampaignAccessRowValues,
      onMakeAvailable: availabilityControl?.makeAvailable,
    }),
  }
}
