import type { SpellCatalogContext } from '../../content/spell/spell-catalog-context'
import type { SaveDcContext } from '../creature/save-dc/resolve-save-dc'

export type TraitFacingHost =
  | { host: 'species'; spellCatalog?: SpellCatalogContext }
  | { host: 'monster'; subject: string; lairEnabled: boolean; saveDcContext?: SaveDcContext }
