import type { SaveDcContext } from '../creature/save-dc/resolve-save-dc'

export type TraitFacingHost =
  | { host: 'species' }
  | { host: 'monster'; subject: string; lairEnabled: boolean; saveDcContext?: SaveDcContext }
