import type { SaveDcContext } from '../creature/resolve-save-dc'

export type TraitFacingHost =
  | { host: 'species' }
  | { host: 'monster'; subject: string; lairEnabled: boolean; saveDcContext?: SaveDcContext }
